<?php
// api/world_economy.php - Fase 4 (HIKLAND · Multijugador Persistente · Servidor Autoritativo).
// Fuente única de verdad para perfiles compartidos, Mercado Global AMM (0 exploits),
// forja autoritativa, proyectos cooperativos multi-jugador y mercado P2P con escrow.
// Todas las transacciones se ejecutan bajo bloqueo exclusivo flock(LOCK_EX).

declare(strict_types=1);

const HK_BUY_SPREAD = 1.20;
const HK_SELL_SPREAD = 0.85;
const HK_P2P_TAX_RATE = 0.05; // 5% tasa de mercado P2P (anti-lavado)
const HK_EXTRACT_COOLDOWN_SEC = 4; // Rate-limit autoritativo entre extracciones

function hkItemsCatalog(): array {
    return [
        'cuarzo_cristalino'  => ['id' => 'cuarzo_cristalino',  'name' => 'Cuarzo Cristalino',         'basePrice' => 26,  'targetStock' => 12, 'role' => 'minero',   'rarity' => 'Poco común'],
        'aguamarina'         => ['id' => 'aguamarina',         'name' => 'Agua-marina',               'basePrice' => 42,  'targetStock' => 10, 'role' => 'minero',   'rarity' => 'Raro'],
        'piedra_rocio'       => ['id' => 'piedra_rocio',       'name' => 'Piedra de Rocío',           'basePrice' => 28,  'targetStock' => 12, 'role' => 'minero',   'rarity' => 'Poco común'],
        'obsidiana_volcanica'=> ['id' => 'obsidiana_volcanica','name' => 'Obsidiana Volcánica',       'basePrice' => 34,  'targetStock' => 12, 'role' => 'minero',   'rarity' => 'Poco común'],
        'ambar_solar'        => ['id' => 'ambar_solar',        'name' => 'Ámbar Solar',               'basePrice' => 48,  'targetStock' => 10, 'role' => 'minero',   'rarity' => 'Raro'],
        'pirita_dorada'      => ['id' => 'pirita_dorada',      'name' => 'Pirita Dorada',             'basePrice' => 30,  'targetStock' => 12, 'role' => 'minero',   'rarity' => 'Poco común'],
        'amatista_bio'       => ['id' => 'amatista_bio',       'name' => 'Amatista Bioluminiscente',  'basePrice' => 68,  'targetStock' => 8,  'role' => 'minero',   'rarity' => 'Muy raro'],
        'geoda_hikland'      => ['id' => 'geoda_hikland',      'name' => 'Geoda de Hikland',          'basePrice' => 75,  'targetStock' => 8,  'role' => 'minero',   'rarity' => 'Muy raro'],
        'cristal_aureo'      => ['id' => 'cristal_aureo',      'name' => 'Cristal Áureo',             'basePrice' => 95,  'targetStock' => 6,  'role' => 'minero',   'rarity' => 'Muy raro'],
        'lingote_ferropirita'=> ['id' => 'lingote_ferropirita','name' => 'Lingote de Ferropirita',    'basePrice' => 72,  'targetStock' => 10, 'role' => 'herrero',  'rarity' => 'Forja'],
        'placa_obsidiana'    => ['id' => 'placa_obsidiana',    'name' => 'Placa Templada de Obsidiana','basePrice' => 78, 'targetStock' => 10, 'role' => 'herrero',  'rarity' => 'Forja'],
        'nucleo_solar'       => ['id' => 'nucleo_solar',       'name' => 'Núcleo Térmico de Ámbar',   'basePrice' => 112, 'targetStock' => 8,  'role' => 'herrero',  'rarity' => 'Forja'],
        'aleacion_hikland'   => ['id' => 'aleacion_hikland',   'name' => 'Aleación Resonante',        'basePrice' => 180, 'targetStock' => 6,  'role' => 'herrero',  'rarity' => 'Forja'],
        'suspension_4x4'     => ['id' => 'suspension_4x4',     'name' => 'Suspensión 4×4 de Dunas',   'basePrice' => 184, 'targetStock' => 6,  'role' => 'mecanico', 'rarity' => 'Taller'],
        'eje_carga'          => ['id' => 'eje_carga',          'name' => 'Eje Reforzado de Carga',    'basePrice' => 285, 'targetStock' => 6,  'role' => 'mecanico', 'rarity' => 'Taller'],
        'turbina_altura'     => ['id' => 'turbina_altura',     'name' => 'Turbina Ligera de Altura',  'basePrice' => 350, 'targetStock' => 4,  'role' => 'mecanico', 'rarity' => 'Taller'],
        'kit_eficiencia'     => ['id' => 'kit_eficiencia',     'name' => 'Kit de Eficiencia y Turbo', 'basePrice' => 138, 'targetStock' => 8,  'role' => 'mecanico', 'rarity' => 'Taller'],
    ];
}

function hkRecipesCatalog(): array {
    return [
        'forja_ferropirita'     => ['profession' => 'herrero',  'outputId' => 'lingote_ferropirita', 'outputQty' => 1, 'xp' => 16, 'inputs' => [['id' => 'pirita_dorada', 'qty' => 1], ['id' => 'piedra_rocio', 'qty' => 1]], 'altInputs' => [['id' => 'pirita_dorada', 'qty' => 2]]],
        'forja_obsidiana'       => ['profession' => 'herrero',  'outputId' => 'placa_obsidiana',     'outputQty' => 1, 'xp' => 18, 'inputs' => [['id' => 'obsidiana_volcanica', 'qty' => 1], ['id' => 'cuarzo_cristalino', 'qty' => 1]]],
        'forja_nucleo_solar'    => ['profession' => 'herrero',  'outputId' => 'nucleo_solar',        'outputQty' => 1, 'xp' => 22, 'inputs' => [['id' => 'ambar_solar', 'qty' => 1], ['id' => 'aguamarina', 'qty' => 1]]],
        'forja_aleacion_hikland'=> ['profession' => 'herrero',  'outputId' => 'aleacion_hikland',    'outputQty' => 1, 'xp' => 26, 'inputs' => [['id' => 'geoda_hikland', 'qty' => 1], ['id' => 'lingote_ferropirita', 'qty' => 1]], 'altInputs' => [['id' => 'amatista_bio', 'qty' => 1], ['id' => 'lingote_ferropirita', 'qty' => 1]]],
        'mec_suspension_4x4'    => ['profession' => 'mecanico', 'outputId' => 'suspension_4x4',      'outputQty' => 1, 'xp' => 18, 'inputs' => [['id' => 'lingote_ferropirita', 'qty' => 1], ['id' => 'placa_obsidiana', 'qty' => 1]]],
        'mec_eje_carga'         => ['profession' => 'mecanico', 'outputId' => 'eje_carga',           'outputQty' => 1, 'xp' => 22, 'inputs' => [['id' => 'lingote_ferropirita', 'qty' => 2], ['id' => 'nucleo_solar', 'qty' => 1]]],
        'mec_turbina_altura'    => ['profession' => 'mecanico', 'outputId' => 'turbina_altura',      'outputQty' => 1, 'xp' => 26, 'inputs' => [['id' => 'nucleo_solar', 'qty' => 1], ['id' => 'aleacion_hikland', 'qty' => 1]], 'altInputs' => [['id' => 'cristal_aureo', 'qty' => 1], ['id' => 'nucleo_solar', 'qty' => 1]]],
        'mec_kit_eficiencia'    => ['profession' => 'mecanico', 'outputId' => 'kit_eficiencia',      'outputQty' => 1, 'xp' => 16, 'inputs' => [['id' => 'placa_obsidiana', 'qty' => 1], ['id' => 'cuarzo_cristalino', 'qty' => 1]]],
    ];
}

function hkGlobalProjectsCatalog(): array {
    return [
        'proj_valle_forja'     => ['id' => 'proj_valle_forja',     'territoryId' => 'valle_central', 'name' => 'Forja Comunitaria y Plaza Iluminada',    'requirements' => ['lingote_ferropirita' => 12, 'cuarzo_cristalino' => 10]],
        'proj_ensenarua_grua'  => ['id' => 'proj_ensenarua_grua',  'territoryId' => 'ensenarua',     'name' => 'Grúa Portuaria del Muelle de Ensenarua', 'requirements' => ['lingote_ferropirita' => 10, 'eje_carga' => 4]],
        'proj_sierra_refugio'  => ['id' => 'proj_sierra_refugio',  'territoryId' => 'sierra_rocio',  'name' => 'Refugio de Cartógrafos de la Sierra',    'requirements' => ['placa_obsidiana' => 10, 'piedra_rocio' => 10]],
        'proj_cerros_estacion' => ['id' => 'proj_cerros_estacion', 'territoryId' => 'cerros_aridos', 'name' => 'Estación de Dunas de Don Tomás',         'requirements' => ['suspension_4x4' => 5, 'aguamarina' => 10]],
    ];
}

// Curva unitaria simétrica idéntica a Economía 1.1 (garantía matemática: sell < buy en todo tramo)
function hkMarketFactorAt(array $item, int $stockLevel): float {
    $stock = max(0, $stockLevel);
    $target = max(1, (int)$item['targetStock']);
    $ratio = ($target - $stock) / $target;
    return max(0.58, min(1.65, 1.0 + $ratio * 0.45));
}

function hkUnitBuyPriceAt(array $item, int $stockBefore): int {
    return max(8, (int)ceil($item['basePrice'] * hkMarketFactorAt($item, max(1, $stockBefore)) * HK_BUY_SPREAD));
}

function hkUnitSellPriceAt(array $item, int $stockBefore): int {
    $stockAfter = max(1, $stockBefore + 1);
    $rawSell = max(4, (int)floor($item['basePrice'] * hkMarketFactorAt($item, $stockAfter) * HK_SELL_SPREAD));
    $buySame = hkUnitBuyPriceAt($item, $stockAfter);
    return min($rawSell, max(1, $buySame - 1));
}

function hkBatchBuyPrice(array $item, int $currentStock, int $qty): int {
    $total = 0;
    $st = $currentStock;
    for ($i = 0; $i < $qty; $i++) {
        $total += hkUnitBuyPriceAt($item, max(1, $st));
        $st = max(0, $st - 1);
    }
    return $total;
}

function hkBatchSellPrice(array $item, int $currentStock, int $qty): int {
    $total = 0;
    $st = $currentStock;
    for ($i = 0; $i < $qty; $i++) {
        $total += hkUnitSellPriceAt($item, $st);
        $st += 1;
    }
    return $total;
}

function hkDefaultWorldState(string $worldId): array {
    $items = hkItemsCatalog();
    $marketStock = [];
    foreach ($items as $id => $it) {
        $marketStock[$id] = (int)$it['targetStock'];
    }
    $projects = [];
    foreach (hkGlobalProjectsCatalog() as $pid => $p) {
        $contrib = [];
        foreach ($p['requirements'] as $iid => $_) $contrib[$iid] = 0;
        $projects[$pid] = [
            'id' => $pid,
            'contributed' => $contrib,
            'completed' => false,
            'completedAt' => null,
            'recentContributors' => []
        ];
    }
    return [
        'version' => 1,
        'worldId' => $worldId,
        'createdAt' => time(),
        'updatedAt' => time(),
        'lastRebalanceDate' => gmdate('Y-m-d'),
        'marketStock' => $marketStock,
        'players' => [],       // playerId -> profile
        'p2pListings' => [],   // listingId -> { id, sellerId, sellerName, itemId, qty, totalPrice, createdAt }
        'projects' => $projects,
        'ledger' => []         // últimas 80 transacciones auditables
    ];
}

function hkAddXp(array &$player, string $profId, int $amount): void {
    if (!isset($player['professions'][$profId]) || $amount <= 0) return;
    $specBonus = (($player['specialization'] ?? '') === $profId) ? 1.15 : 1.0;
    $p = &$player['professions'][$profId];
    $p['xp'] = (int)$p['xp'] + (int)round($amount * $specBonus);
    $p['crafted'] = (int)($p['crafted'] ?? 0) + 1;
    while ($p['xp'] >= $p['level'] * 100 && $p['level'] < 10) {
        $p['xp'] -= $p['level'] * 100;
        $p['level'] += 1;
    }
}

function hkAppendLedger(array &$world, string $type, string $playerId, array $meta): void {
    $world['ledger'][] = [
        't' => time(),
        'type' => $type,
        'playerId' => $playerId,
        'meta' => $meta
    ];
    if (count($world['ledger']) > 80) {
        $world['ledger'] = array_slice($world['ledger'], -80);
    }
}

function hkPublicWorldView(array $world, ?string $playerId): array {
    $items = hkItemsCatalog();
    $market = [];
    foreach ($items as $id => $it) {
        $st = (int)($world['marketStock'][$id] ?? $it['targetStock']);
        $market[$id] = [
            'id' => $id,
            'name' => $it['name'],
            'stock' => $st,
            'targetStock' => $it['targetStock'],
            'buyPrice' => hkUnitBuyPriceAt($it, max(1, $st)),
            'sellPrice' => hkUnitSellPriceAt($it, $st)
        ];
    }

    $community = [];
    foreach ($world['players'] as $pid => $pl) {
        $community[] = [
            'playerId' => $pid,
            'displayName' => $pl['displayName'],
            'specialization' => $pl['specialization'],
            'contributions' => (int)($pl['contributions'] ?? 0),
            'professions' => $pl['professions'],
            'lastSeenAt' => (int)($pl['lastSeenAt'] ?? 0)
        ];
    }
    usort($community, fn($a, $b) => ($b['contributions'] <=> $a['contributions']) ?: ($b['lastSeenAt'] <=> $a['lastSeenAt']));

    $me = null;
    if ($playerId !== null && isset($world['players'][$playerId])) {
        $me = $world['players'][$playerId];
        unset($me['sessionToken']); // Nunca reenviar secretos en vistas públicas
    }

    return [
        'worldId' => $world['worldId'],
        'serverTime' => time(),
        'market' => $market,
        'projects' => $world['projects'],
        'p2pListings' => array_values($world['p2pListings']),
        'community' => array_slice($community, 0, 20),
        'playerCount' => count($world['players']),
        'me' => $me
    ];
}

function hiklandHandleWorldRequest(array $payload, string $dataDir, ?int $nowOverride = null): array {
    $now = $nowOverride ?? time();
    $action = isset($payload['action']) ? (string)$payload['action'] : 'state';
    $worldId = isset($payload['worldId']) ? (string)$payload['worldId'] : 'hikland_main';
    if (!preg_match('/^[a-zA-Z0-9_-]{1,48}$/', $worldId)) {
        return ['ok' => false, 'status' => 400, 'error' => 'worldId inválido.'];
    }

    if (!is_dir($dataDir) && !@mkdir($dataDir, 0775, true) && !is_dir($dataDir)) {
        return ['ok' => false, 'status' => 500, 'error' => 'No se pudo inicializar almacenamiento del servidor.'];
    }
    $htPath = $dataDir . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($htPath)) {
        @file_put_contents($htPath, "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n");
    }

    $statePath = $dataDir . DIRECTORY_SEPARATOR . 'world_state_' . $worldId . '.json';
    $fp = @fopen($statePath, 'c+');
    if (!$fp) {
        return ['ok' => false, 'status' => 500, 'error' => 'No se pudo abrir archivo de estado del mundo.'];
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return ['ok' => false, 'status' => 503, 'error' => 'Servidor ocupado, intenta de nuevo.'];
    }

    $raw = stream_get_contents($fp);
    $world = is_string($raw) && strlen($raw) > 2 ? json_decode($raw, true) : null;
    if (!is_array($world) || !isset($world['marketStock'])) {
        $world = hkDefaultWorldState($worldId);
    }

    // Rebalanceo diario autoritativo del mercado global (una vez por fecha UTC)
    $todayUtc = gmdate('Y-m-d', $now);
    if (($world['lastRebalanceDate'] ?? '') !== $todayUtc) {
        $world['lastRebalanceDate'] = $todayUtc;
        foreach (hkItemsCatalog() as $id => $it) {
            $cur = (int)($world['marketStock'][$id] ?? $it['targetStock']);
            if ($cur < $it['targetStock']) $world['marketStock'][$id] = $cur + 1;
            elseif ($cur > $it['targetStock'] + 2) $world['marketStock'][$id] = $cur - 1;
        }
    }

    $items = hkItemsCatalog();
    $recipes = hkRecipesCatalog();
    $projCatalog = hkGlobalProjectsCatalog();

    $playerId = isset($payload['playerId']) ? (string)$payload['playerId'] : '';
    $token = isset($payload['sessionToken']) ? (string)$payload['sessionToken'] : '';
    $dirty = false;
    $response = ['ok' => true, 'status' => 200];

    $requireAuth = function () use (&$world, $playerId, $token): ?array {
        if (!preg_match('/^[a-zA-Z0-9_-]{3,48}$/', $playerId)) {
            return ['ok' => false, 'status' => 400, 'error' => 'playerId inválido.'];
        }
        if (!isset($world['players'][$playerId])) {
            return ['ok' => false, 'status' => 401, 'error' => 'Jugador no registrado. Ejecuta join primero.'];
        }
        $expected = (string)($world['players'][$playerId]['sessionToken'] ?? '');
        if ($expected === '' || !hash_equals($expected, $token)) {
            return ['ok' => false, 'status' => 403, 'error' => 'sessionToken inválido o expirado.'];
        }
        return null;
    };

    if ($action === 'join') {
        if (!preg_match('/^[a-zA-Z0-9_-]{3,48}$/', $playerId)) {
            $playerId = 'plr_' . bin2hex(random_bytes(6));
        }
        $displayName = trim((string)($payload['displayName'] ?? 'Viajero'));
        $displayName = preg_replace('/[^\p{L}\p{N} _.-]/u', '', $displayName);
        if ($displayName === '') $displayName = 'Viajero';
        $displayName = mb_substr($displayName, 0, 28);

        if (!isset($world['players'][$playerId])) {
            $newToken = bin2hex(random_bytes(16));
            $world['players'][$playerId] = [
                'playerId' => $playerId,
                'displayName' => $displayName,
                'sessionToken' => $newToken,
                'draccoins' => 250, // Saldo inicial autoritativo controlado por servidor (ignora cualquier saldo enviado por cliente!)
                'inventory' => [],
                'professions' => [
                    'minero'   => ['xp' => 0, 'level' => 1, 'crafted' => 0],
                    'herrero'  => ['xp' => 0, 'level' => 1, 'crafted' => 0],
                    'mecanico' => ['xp' => 0, 'level' => 1, 'crafted' => 0],
                ],
                'specialization' => 'herrero',
                'lastSpecDate' => '',
                'lastExtractAt' => 0,
                'contributions' => 0,
                'createdAt' => $now,
                'lastSeenAt' => $now
            ];
            $response['sessionToken'] = $newToken;
            hkAppendLedger($world, 'join_new', $playerId, ['name' => $displayName]);
        } else {
            // Si ya existe, exige token coincidente para renovar o actualizar nombre (anti-suplantación!)
            $existingToken = (string)($world['players'][$playerId]['sessionToken'] ?? '');
            if ($token === '' || !hash_equals($existingToken, $token)) {
                flock($fp, LOCK_UN);
                fclose($fp);
                return ['ok' => false, 'status' => 403, 'error' => 'Ese playerId pertenece a otra sesión.'];
            }
            $world['players'][$playerId]['displayName'] = $displayName;
            $world['players'][$playerId]['lastSeenAt'] = $now;
            $response['sessionToken'] = $existingToken;
        }
        $dirty = true;
    } elseif ($action === 'state') {
        if ($playerId !== '' && isset($world['players'][$playerId]) && hash_equals((string)$world['players'][$playerId]['sessionToken'], $token)) {
            $world['players'][$playerId]['lastSeenAt'] = $now;
            $dirty = true;
        } else {
            $playerId = null;
        }
    } elseif ($action === 'extract') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $itemId = (string)($payload['itemId'] ?? '');
        if (!isset($items[$itemId]) || $items[$itemId]['role'] !== 'minero') {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Mineral no válido para extracción.'];
        }
        $pl = &$world['players'][$playerId];
        if (($now - (int)($pl['lastExtractAt'] ?? 0)) < HK_EXTRACT_COOLDOWN_SEC) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 429, 'error' => 'Espera unos segundos antes de extraer otra veta.'];
        }
        $pl['lastExtractAt'] = $now;
        $pl['lastSeenAt'] = $now;
        $pl['inventory'][$itemId] = (int)($pl['inventory'][$itemId] ?? 0) + 1;
        $xp = $items[$itemId]['rarity'] === 'Muy raro' ? 30 : ($items[$itemId]['rarity'] === 'Raro' ? 22 : 15);
        hkAddXp($pl, 'minero', $xp);
        hkAppendLedger($world, 'extract', $playerId, ['itemId' => $itemId, 'qty' => 1]);
        $response['extracted'] = ['itemId' => $itemId, 'qty' => 1];
        $dirty = true;
    } elseif ($action === 'market_buy') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $itemId = (string)($payload['itemId'] ?? '');
        $qty = (int)($payload['qty'] ?? 1);
        if (!isset($items[$itemId]) || $qty < 1 || $qty > 25) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Artículo o cantidad inválida (1..25).'];
        }
        $avail = (int)($world['marketStock'][$itemId] ?? 0);
        if ($avail < $qty) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => "Stock insuficiente en el Mercado Global (disponible: {$avail})."];
        }
        // Precio calculado 100% por servidor ignorando cualquier campo de precio del cliente
        $totalPrice = hkBatchBuyPrice($items[$itemId], $avail, $qty);
        $pl = &$world['players'][$playerId];
        if ((int)$pl['draccoins'] < $totalPrice) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 402, 'error' => "Saldo insuficiente (requiere {$totalPrice} D)."];
        }
        $pl['draccoins'] -= $totalPrice;
        $pl['inventory'][$itemId] = (int)($pl['inventory'][$itemId] ?? 0) + $qty;
        $pl['lastSeenAt'] = $now;
        $world['marketStock'][$itemId] = $avail - $qty;
        hkAppendLedger($world, 'market_buy', $playerId, ['itemId' => $itemId, 'qty' => $qty, 'price' => $totalPrice]);
        $response['tx'] = ['itemId' => $itemId, 'qty' => $qty, 'price' => $totalPrice];
        $dirty = true;
    } elseif ($action === 'market_sell') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $itemId = (string)($payload['itemId'] ?? '');
        $qty = (int)($payload['qty'] ?? 1);
        if (!isset($items[$itemId]) || $qty < 1 || $qty > 25) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Artículo o cantidad inválida (1..25).'];
        }
        $pl = &$world['players'][$playerId];
        $have = (int)($pl['inventory'][$itemId] ?? 0);
        if ($have < $qty) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => "No tienes {$qty}× {$items[$itemId]['name']} en inventario autoritativo."];
        }
        $curStock = (int)($world['marketStock'][$itemId] ?? 0);
        $totalEarn = hkBatchSellPrice($items[$itemId], $curStock, $qty);
        $pl['inventory'][$itemId] = $have - $qty;
        if ($pl['inventory'][$itemId] <= 0) unset($pl['inventory'][$itemId]);
        $pl['draccoins'] += $totalEarn;
        $pl['lastSeenAt'] = $now;
        $world['marketStock'][$itemId] = min($items[$itemId]['targetStock'] * 3, $curStock + $qty);
        hkAppendLedger($world, 'market_sell', $playerId, ['itemId' => $itemId, 'qty' => $qty, 'earn' => $totalEarn]);
        $response['tx'] = ['itemId' => $itemId, 'qty' => $qty, 'earn' => $totalEarn];
        $dirty = true;
    } elseif ($action === 'craft') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $recipeId = (string)($payload['recipeId'] ?? '');
        if (!isset($recipes[$recipeId])) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Receta inválida.'];
        }
        $rec = $recipes[$recipeId];
        $pl = &$world['players'][$playerId];
        $pickInputs = function (array $inv, array $r): ?array {
            $ok1 = true;
            foreach ($r['inputs'] as $inp) {
                if ((int)($inv[$inp['id']] ?? 0) < (int)$inp['qty']) { $ok1 = false; break; }
            }
            if ($ok1) return $r['inputs'];
            if (!empty($r['altInputs'])) {
                $ok2 = true;
                foreach ($r['altInputs'] as $inp) {
                    if ((int)($inv[$inp['id']] ?? 0) < (int)$inp['qty']) { $ok2 = false; break; }
                }
                if ($ok2) return $r['altInputs'];
            }
            return null;
        };
        $chosen = $pickInputs($pl['inventory'], $rec);
        if ($chosen === null) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => 'Insumos insuficientes en tu inventario del servidor.'];
        }
        foreach ($chosen as $inp) {
            $pl['inventory'][$inp['id']] -= (int)$inp['qty'];
            if ($pl['inventory'][$inp['id']] <= 0) unset($pl['inventory'][$inp['id']]);
        }
        $outId = $rec['outputId'];
        $qtyOut = (int)$rec['outputQty'];
        $pl['inventory'][$outId] = (int)($pl['inventory'][$outId] ?? 0) + $qtyOut;
        $pl['lastSeenAt'] = $now;
        hkAddXp($pl, $rec['profession'], (int)$rec['xp']);
        hkAppendLedger($world, 'craft', $playerId, ['recipeId' => $recipeId, 'outputId' => $outId, 'qty' => $qtyOut]);
        $response['crafted'] = ['itemId' => $outId, 'qty' => $qtyOut];
        $dirty = true;
    } elseif ($action === 'contribute_project') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $projId = (string)($payload['projectId'] ?? '');
        $itemId = (string)($payload['itemId'] ?? '');
        if (!isset($projCatalog[$projId]) || !isset($projCatalog[$projId]['requirements'][$itemId])) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Proyecto o material inválido.'];
        }
        $proj = &$world['projects'][$projId];
        if (!empty($proj['completed'])) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => 'Este proyecto comunitario global ya está completado.'];
        }
        $needed = (int)$projCatalog[$projId]['requirements'][$itemId];
        $cur = (int)($proj['contributed'][$itemId] ?? 0);
        if ($cur >= $needed) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => 'La cuota de ese material ya está completa.'];
        }
        $pl = &$world['players'][$playerId];
        $have = (int)($pl['inventory'][$itemId] ?? 0);
        if ($have < 1) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => 'No tienes ese material en tu inventario del servidor.'];
        }
        $pl['inventory'][$itemId] = $have - 1;
        if ($pl['inventory'][$itemId] <= 0) unset($pl['inventory'][$itemId]);
        $pl['contributions'] = (int)($pl['contributions'] ?? 0) + 1;
        $pl['lastSeenAt'] = $now;

        $proj['contributed'][$itemId] = $cur + 1;
        $proj['recentContributors'][] = [
            'playerId' => $playerId,
            'displayName' => $pl['displayName'],
            'itemId' => $itemId,
            'at' => $now
        ];
        if (count($proj['recentContributors']) > 12) {
            $proj['recentContributors'] = array_slice($proj['recentContributors'], -12);
        }

        $allDone = true;
        foreach ($projCatalog[$projId]['requirements'] as $reqId => $reqQty) {
            if ((int)($proj['contributed'][$reqId] ?? 0) < (int)$reqQty) { $allDone = false; break; }
        }
        if ($allDone) {
            $proj['completed'] = true;
            $proj['completedAt'] = $now;
        }
        hkAppendLedger($world, 'contribute_project', $playerId, ['projectId' => $projId, 'itemId' => $itemId, 'completed' => $allDone]);
        $response['contribution'] = ['projectId' => $projId, 'itemId' => $itemId, 'completed' => $allDone];
        $dirty = true;
    } elseif ($action === 'p2p_list') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $itemId = (string)($payload['itemId'] ?? '');
        $qty = (int)($payload['qty'] ?? 1);
        $totalPrice = (int)($payload['totalPrice'] ?? 0);
        if (!isset($items[$itemId]) || $qty < 1 || $qty > 20) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Artículo o cantidad P2P inválida (1..20).'];
        }
        $minAllowed = max(5, (int)floor($items[$itemId]['basePrice'] * 0.4 * $qty));
        $maxAllowed = max(50, (int)ceil($items[$itemId]['basePrice'] * 3.0 * $qty));
        if ($totalPrice < $minAllowed || $totalPrice > $maxAllowed) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => "Precio fuera de rango permitido ({$minAllowed}..{$maxAllowed} D)."];
        }
        $pl = &$world['players'][$playerId];
        $have = (int)($pl['inventory'][$itemId] ?? 0);
        if ($have < $qty) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 409, 'error' => 'Inventario insuficiente para publicar anuncio P2P.'];
        }
        // Escrow: el servidor retiene los ítems al publicar (imposible duplicar o vender 2 veces)
        $pl['inventory'][$itemId] = $have - $qty;
        if ($pl['inventory'][$itemId] <= 0) unset($pl['inventory'][$itemId]);
        $pl['lastSeenAt'] = $now;

        $listingId = 'lst_' . bin2hex(random_bytes(5));
        $world['p2pListings'][$listingId] = [
            'id' => $listingId,
            'sellerId' => $playerId,
            'sellerName' => $pl['displayName'],
            'itemId' => $itemId,
            'itemName' => $items[$itemId]['name'],
            'qty' => $qty,
            'totalPrice' => $totalPrice,
            'createdAt' => $now
        ];
        hkAppendLedger($world, 'p2p_list', $playerId, ['listingId' => $listingId, 'itemId' => $itemId, 'qty' => $qty, 'price' => $totalPrice]);
        $response['listing'] = $world['p2pListings'][$listingId];
        $dirty = true;
    } elseif ($action === 'p2p_buy') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $listingId = (string)($payload['listingId'] ?? '');
        if (!isset($world['p2pListings'][$listingId])) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 404, 'error' => 'La oferta ya fue comprada o cancelada.'];
        }
        $lst = $world['p2pListings'][$listingId];
        if ($lst['sellerId'] === $playerId) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'No puedes comprar tu propia oferta P2P.'];
        }
        $buyer = &$world['players'][$playerId];
        $price = (int)$lst['totalPrice'];
        if ((int)$buyer['draccoins'] < $price) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 402, 'error' => "Saldo insuficiente (requiere {$price} D)."];
        }
        $tax = max(1, (int)floor($price * HK_P2P_TAX_RATE));
        $sellerNet = max(0, $price - $tax);

        $buyer['draccoins'] -= $price;
        $buyer['inventory'][$lst['itemId']] = (int)($buyer['inventory'][$lst['itemId']] ?? 0) + (int)$lst['qty'];
        $buyer['lastSeenAt'] = $now;
        if (isset($world['players'][$lst['sellerId']])) {
            $world['players'][$lst['sellerId']]['draccoins'] += $sellerNet;
        }
        unset($world['p2pListings'][$listingId]);
        hkAppendLedger($world, 'p2p_buy', $playerId, ['listingId' => $listingId, 'sellerId' => $lst['sellerId'], 'price' => $price, 'tax' => $tax]);
        $response['p2pTx'] = ['listingId' => $listingId, 'price' => $price, 'tax' => $tax, 'sellerNet' => $sellerNet];
        $dirty = true;
    } elseif ($action === 'p2p_cancel') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $listingId = (string)($payload['listingId'] ?? '');
        if (!isset($world['p2pListings'][$listingId])) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 404, 'error' => 'Oferta no encontrada.'];
        }
        $lst = $world['p2pListings'][$listingId];
        if ($lst['sellerId'] !== $playerId) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 403, 'error' => 'Solo el vendedor puede cancelar su oferta.'];
        }
        // Devolver ítems retenidos en escrow al vendedor
        $pl = &$world['players'][$playerId];
        $pl['inventory'][$lst['itemId']] = (int)($pl['inventory'][$lst['itemId']] ?? 0) + (int)$lst['qty'];
        $pl['lastSeenAt'] = $now;
        unset($world['p2pListings'][$listingId]);
        hkAppendLedger($world, 'p2p_cancel', $playerId, ['listingId' => $listingId]);
        $dirty = true;
    } elseif ($action === 'set_specialization') {
        if ($err = $requireAuth()) { flock($fp, LOCK_UN); fclose($fp); return $err; }
        $spec = (string)($payload['specialization'] ?? '');
        if (!in_array($spec, ['minero', 'herrero', 'mecanico'], true)) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 400, 'error' => 'Especialización inválida.'];
        }
        $pl = &$world['players'][$playerId];
        if (($pl['lastSpecDate'] ?? '') === $todayUtc && ($pl['specialization'] ?? '') !== $spec) {
            flock($fp, LOCK_UN); fclose($fp);
            return ['ok' => false, 'status' => 429, 'error' => 'Solo puedes cambiar de gremio 1 vez por día en el servidor.'];
        }
        $pl['specialization'] = $spec;
        $pl['lastSpecDate'] = $todayUtc;
        $pl['lastSeenAt'] = $now;
        $dirty = true;
    } else {
        flock($fp, LOCK_UN);
        fclose($fp);
        return ['ok' => false, 'status' => 400, 'error' => 'Acción desconocida.'];
    }

    if ($dirty) {
        $world['updatedAt'] = $now;
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, (string)json_encode($world, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        fflush($fp);
    }

    $response['world'] = hkPublicWorldView($world, $playerId ?: null);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $response;
}

// Punto de entrada HTTP directo (Apache / XAMPP)
if (PHP_SAPI !== 'cli' || (isset($_SERVER['SCRIPT_FILENAME']) && realpath(__FILE__) === realpath((string)$_SERVER['SCRIPT_FILENAME']))) {
    if (PHP_SAPI !== 'cli') {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        if ($method === 'GET') {
            $payload = ['action' => 'state', 'worldId' => $_GET['worldId'] ?? 'hikland_main'];
        } elseif ($method === 'POST') {
            $decoded = json_decode((string)file_get_contents('php://input'), true);
            $payload = is_array($decoded) ? $decoded : [];
        } else {
            http_response_code(405);
            echo json_encode(['ok' => false, 'error' => 'Usa GET o POST']);
            exit;
        }
        $dataDir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
        $result = hiklandHandleWorldRequest($payload, $dataDir);
        http_response_code((int)($result['status'] ?? 200));
        unset($result['status']);
        echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
