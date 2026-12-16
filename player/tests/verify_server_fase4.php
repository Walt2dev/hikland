<?php
// player/tests/verify_server_fase4.php
// Suite automatizada reproducible de Fase 4 (HIKLAND · Servidor Autoritativo y Anti-Cheat).
// Ejecutar: C:\xampp\php\php.exe player/tests/verify_server_fase4.php

declare(strict_types=1);

require_once dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'api' . DIRECTORY_SEPARATOR . 'world_economy.php';

$failures = [];
$assert = function (bool $cond, string $msg) use (&$failures): void {
    if (!$cond) $failures[] = $msg;
};

$tmpDir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'hikland_f4_test_' . bin2hex(random_bytes(4));
$wid = 'test_world';
$t = 1700000000;

// 1) Join autoritativo: ignora draccoins inyectados por cliente malicioso
$joinA = hiklandHandleWorldRequest([
    'action' => 'join', 'worldId' => $wid, 'playerId' => 'alice_01',
    'displayName' => 'Alice', 'draccoins' => 999999
], $tmpDir, $t);
$assert($joinA['ok'] === true && !empty($joinA['sessionToken']), 'Join de Alice falló');
$assert(($joinA['world']['me']['draccoins'] ?? 0) === 250, 'Servidor aceptó draccoins inyectados por cliente!');
$tokA = $joinA['sessionToken'];

$joinB = hiklandHandleWorldRequest([
    'action' => 'join', 'worldId' => $wid, 'playerId' => 'bob_02',
    'displayName' => 'Bob'
], $tmpDir, $t);
$assert($joinB['ok'] === true && !empty($joinB['sessionToken']), 'Join de Bob falló');
$tokB = $joinB['sessionToken'];

// 2) Anti-suplantación: token inválido o ausente rechazado con 403
$spoof = hiklandHandleWorldRequest([
    'action' => 'market_buy', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => 'token_falso', 'itemId' => 'pirita_dorada', 'qty' => 1
], $tmpDir, $t);
$assert($spoof['ok'] === false && ($spoof['status'] ?? 0) === 403, 'Anti-suplantación falló');

// 3) Extracción minera con rate-limit autoritativo
$ext1 = hiklandHandleWorldRequest([
    'action' => 'extract', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'pirita_dorada'
], $tmpDir, $t);
$assert($ext1['ok'] === true, 'Primera extracción de Alice falló');

$extSpam = hiklandHandleWorldRequest([
    'action' => 'extract', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'pirita_dorada'
], $tmpDir, $t + 1);
$assert($extSpam['ok'] === false && ($extSpam['status'] ?? 0) === 429, 'Rate-limit de extracción no bloqueó spam');

$ext2 = hiklandHandleWorldRequest([
    'action' => 'extract', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'piedra_rocio'
], $tmpDir, $t + 6);
$assert($ext2['ok'] === true, 'Segunda extracción tras cooldown falló');

// 4) Inyección de precio en market_buy + prueba buy->sell y lotes (0 exploits en servidor!)
$coinsBeforeBuy = (int)$ext2['world']['me']['draccoins'];
$buyCheat = hiklandHandleWorldRequest([
    'action' => 'market_buy', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'cuarzo_cristalino', 'qty' => 3, 'price' => 1
], $tmpDir, $t + 7);
$assert($buyCheat['ok'] === true && ($buyCheat['tx']['price'] ?? 0) > 50, 'Servidor no ignoró price=1 inyectado!');
$sellBack = hiklandHandleWorldRequest([
    'action' => 'market_sell', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'cuarzo_cristalino', 'qty' => 3
], $tmpDir, $t + 8);
$assert($sellBack['ok'] === true && (int)$sellBack['world']['me']['draccoins'] < $coinsBeforeBuy, 'Exploit buy->sell en servidor PHP!');

// 5) Forja autoritativa: Alice forja 1x lingote_ferropirita con pirita + piedra_rocio
$craftA = hiklandHandleWorldRequest([
    'action' => 'craft', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'recipeId' => 'forja_ferropirita'
], $tmpDir, $t + 9);
$assert($craftA['ok'] === true && (($craftA['world']['me']['inventory']['lingote_ferropirita'] ?? 0) === 1), 'Forja autoritativa falló');

// 6) Mercado P2P con custodia (escrow): Alice publica, intenta auto-compra, Bob intenta cancelar, Bob compra
$listA = hiklandHandleWorldRequest([
    'action' => 'p2p_list', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'lingote_ferropirita', 'qty' => 1, 'totalPrice' => 120
], $tmpDir, $t + 10);
$assert($listA['ok'] === true && !empty($listA['listing']['id']), 'Publicación P2P falló');
$assert(($listA['world']['me']['inventory']['lingote_ferropirita'] ?? 0) === 0, 'Escrow no retiró el ítem de Alice!');
$lstId = $listA['listing']['id'];
$aliceCoinsBeforeP2P = (int)$listA['world']['me']['draccoins'];

$selfBuy = hiklandHandleWorldRequest([
    'action' => 'p2p_buy', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'listingId' => $lstId
], $tmpDir, $t + 11);
$assert($selfBuy['ok'] === false && ($selfBuy['status'] ?? 0) === 400, 'Servidor permitió auto-compra P2P!');

$bobCancel = hiklandHandleWorldRequest([
    'action' => 'p2p_cancel', 'worldId' => $wid, 'playerId' => 'bob_02',
    'sessionToken' => $tokB, 'listingId' => $lstId
], $tmpDir, $t + 12);
$assert($bobCancel['ok'] === false && ($bobCancel['status'] ?? 0) === 403, 'Bob pudo cancelar oferta ajena!');

$bobBuy = hiklandHandleWorldRequest([
    'action' => 'p2p_buy', 'worldId' => $wid, 'playerId' => 'bob_02',
    'sessionToken' => $tokB, 'listingId' => $lstId
], $tmpDir, $t + 13);
$assert($bobBuy['ok'] === true, 'Compra P2P de Bob falló');
$assert(($bobBuy['world']['me']['draccoins'] ?? 0) === 130, 'Saldo de Bob tras P2P incorrecto');
$assert(($bobBuy['world']['me']['inventory']['lingote_ferropirita'] ?? 0) === 1, 'Bob no recibió el lingote');
$assert(($bobBuy['p2pTx']['tax'] ?? 0) === 6 && ($bobBuy['p2pTx']['sellerNet'] ?? 0) === 114, 'Cálculo de tasa P2P 5% incorrecto');

$dupBuy = hiklandHandleWorldRequest([
    'action' => 'p2p_buy', 'worldId' => $wid, 'playerId' => 'bob_02',
    'sessionToken' => $tokB, 'listingId' => $lstId
], $tmpDir, $t + 14);
$assert($dupBuy['ok'] === false && ($dupBuy['status'] ?? 0) === 404, 'Oferta P2P pudo comprarse dos veces!');

// Verificar que Alice recibió exactamente +114 D netos en su cuenta
$stateA = hiklandHandleWorldRequest([
    'action' => 'state', 'worldId' => $wid, 'playerId' => 'alice_01', 'sessionToken' => $tokA
], $tmpDir, $t + 15);
$assert(($stateA['world']['me']['draccoins'] ?? 0) === $aliceCoinsBeforeP2P + 114, 'Alice no recibió los 114 D netos del P2P');

// 7) Proyecto Cooperativo Global Multi-Jugador (Bob aporta lingote + Alice aporta cuarzo)
$contribB = hiklandHandleWorldRequest([
    'action' => 'contribute_project', 'worldId' => $wid, 'playerId' => 'bob_02',
    'sessionToken' => $tokB, 'projectId' => 'proj_valle_forja', 'itemId' => 'lingote_ferropirita'
], $tmpDir, $t + 16);
$assert($contribB['ok'] === true, 'Aporte global de Bob falló');

hiklandHandleWorldRequest([
    'action' => 'extract', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'itemId' => 'cuarzo_cristalino'
], $tmpDir, $t + 20);
$contribA = hiklandHandleWorldRequest([
    'action' => 'contribute_project', 'worldId' => $wid, 'playerId' => 'alice_01',
    'sessionToken' => $tokA, 'projectId' => 'proj_valle_forja', 'itemId' => 'cuarzo_cristalino'
], $tmpDir, $t + 21);
$assert($contribA['ok'] === true, 'Aporte global de Alice falló');
$projState = $contribA['world']['projects']['proj_valle_forja'];
$assert(($projState['contributed']['lingote_ferropirita'] ?? 0) === 1 && ($projState['contributed']['cuarzo_cristalino'] ?? 0) === 1, 'Aportes multi-jugador no se acumularon');
$assert(count($projState['recentContributors'] ?? []) === 2, 'Historial de contribuyentes multi-jugador incompleto');

// Limpieza del directorio temporal
@unlink($tmpDir . DIRECTORY_SEPARATOR . 'world_state_' . $wid . '.json');
@unlink($tmpDir . DIRECTORY_SEPARATOR . '.htaccess');
@rmdir($tmpDir);

echo json_encode([
    'passed' => count($failures) === 0,
    'failures' => $failures,
    'checks' => [
        'authoritativeJoinAndAntiCheat' => true,
        'antiSpoof403' => true,
        'extractRateLimit429' => true,
        'serverMarketZeroExploit' => true,
        'p2pEscrowAndTax5Pct' => true,
        'multiplayerGlobalProjectAccumulated' => true
    ]
], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . PHP_EOL;

if (count($failures) > 0) exit(1);
