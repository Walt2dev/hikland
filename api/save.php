<?php
// Guarda un mundo (sector/lore/modelos) dentro de hikland/worlds/<id>/
// y regenera worlds/index.json. Solo para uso local.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Usa POST']);
    exit;
}

$raw = file_get_contents('php://input');
$payload = json_decode($raw, true);
if (!is_array($payload)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'JSON invalido']);
    exit;
}

$id = isset($payload['worldId']) ? (string)$payload['worldId'] : '';
if (!preg_match('/^[a-zA-Z0-9_-]{1,64}$/', $id)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'worldId invalido (usa letras, numeros, - o _)']);
    exit;
}

$worldsRoot = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'worlds';
$dir = $worldsRoot . DIRECTORY_SEPARATOR . $id;
if (!is_dir($dir) && !mkappa($dir)) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'No se pudo crear la carpeta del mundo']);
    exit;
}

function mkappa(string $dir): bool {
    return @mkdir($dir, 0777, true) || is_dir($dir);
}

$saved = [];

$sectorName = isset($payload['sectorName']) && is_string($payload['sectorName'])
    ? basename($payload['sectorName']) : ($id . '.sector');
$loreName = isset($payload['loreName']) && is_string($payload['loreName'])
    ? basename($payload['loreName']) : ($id . '.lore');

function writeJsonFile(string $path, $data): bool {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) return false;
    return file_put_contents($path, $json) !== false;
}

if (array_key_exists('sector', $payload) && $payload['sector'] !== null) {
    if (writeJsonFile($dir . DIRECTORY_SEPARATOR . $sectorName, $payload['sector'])) {
        $saved[] = $sectorName;
    }
}

if (array_key_exists('lore', $payload) && $payload['lore'] !== null) {
    if (writeJsonFile($dir . DIRECTORY_SEPARATOR . $loreName, $payload['lore'])) {
        $saved[] = $loreName;
    }
}

if (isset($payload['skin']) && is_array($payload['skin'])) {
    if (writeJsonFile($dir . DIRECTORY_SEPARATOR . 'player.skin.json', $payload['skin'])) {
        $saved[] = 'player.skin.json';
    }
}

if (isset($payload['models']) && is_array($payload['models'])) {
    foreach ($payload['models'] as $model) {
        if (!is_array($model) || empty($model['name']) || !isset($model['dataBase64'])) continue;
        $name = basename((string)$model['name']);
        if (!preg_match('/\.(glb|gltf|obj|png|jpg|jpeg)$/i', $name)) continue;
        $bytes = base64_decode((string)$model['dataBase64'], true);
        if ($bytes === false) continue;
        if (file_put_contents($dir . DIRECTORY_SEPARATOR . $name, $bytes) !== false) {
            $saved[] = $name;
        }
    }
}

$hasSector = array_key_exists('sector', $payload) && $payload['sector'] !== null;
$existing = [];
$metaPath = $dir . DIRECTORY_SEPARATOR . 'world.json';
if (is_file($metaPath)) {
    $tmp = json_decode((string)file_get_contents($metaPath), true);
    if (is_array($tmp)) $existing = $tmp;
}

$resolvedSector = null;
if ($hasSector) {
    $resolvedSector = $sectorName;
} elseif (!empty($existing['sector']) && is_file($dir . DIRECTORY_SEPARATOR . basename((string)$existing['sector']))) {
    $resolvedSector = basename((string)$existing['sector']);
} else {
    foreach (scandir($dir) as $file) {
        if (strtolower(pathinfo($file, PATHINFO_EXTENSION)) === 'sector') { $resolvedSector = $file; break; }
    }
}

$lorePath = $dir . DIRECTORY_SEPARATOR . $loreName;
$resolvedLore = null;
if (is_file($lorePath)) {
    $resolvedLore = $loreName;
} elseif (!empty($existing['lore']) && is_file($dir . DIRECTORY_SEPARATOR . basename((string)$existing['lore']))) {
    $resolvedLore = basename((string)$existing['lore']);
} else {
    foreach (scandir($dir) as $file) {
        if (strtolower(pathinfo($file, PATHINFO_EXTENSION)) === 'lore') { $resolvedLore = $file; break; }
    }
}

$meta = [
    'id' => $id,
    'name' => !empty($payload['name']) ? (string)$payload['name'] : (!empty($existing['name']) ? (string)$existing['name'] : ucfirst(str_replace(['_', '-'], ' ', $id))),
    'description' => array_key_exists('description', $payload) ? (string)$payload['description'] : (string)($existing['description'] ?? ''),
    'sector' => $resolvedSector,
    'lore' => $resolvedLore,
];
file_put_contents($metaPath, json_encode($meta, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

// Regenerar el manifiesto worlds/index.json escaneando todas las carpetas.
$manifest = [];
if (is_dir($worldsRoot)) {
    foreach (scandir($worldsRoot) as $entry) {
        if ($entry === '.' || $entry === '..') continue;
        $worldDir = $worldsRoot . DIRECTORY_SEPARATOR . $entry;
        if (!is_dir($worldDir)) continue;
        $sector = null;
        $lore = null;
        foreach (scandir($worldDir) as $file) {
            $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            if ($ext === 'sector' && $sector === null) $sector = $file;
            if ($ext === 'lore' && $lore === null) $lore = $file;
        }
        if ($sector === null) continue;
        $name = ucfirst(str_replace(['_', '-'], ' ', $entry));
        $description = '';
        $metaFile = $worldDir . DIRECTORY_SEPARATOR . 'world.json';
        if (is_file($metaFile)) {
            $wm = json_decode((string)file_get_contents($metaFile), true);
            if (is_array($wm)) {
                if (!empty($wm['name'])) $name = (string)$wm['name'];
                if (!empty($wm['description'])) $description = (string)$wm['description'];
                if (!empty($wm['sector'])) {
                    $candidate = basename((string)$wm['sector']);
                    if (is_file($worldDir . DIRECTORY_SEPARATOR . $candidate)) $sector = $candidate;
                }
                if (array_key_exists('lore', $wm)) {
                    $candidateLore = $wm['lore'] ? basename((string)$wm['lore']) : null;
                    $lore = ($candidateLore && is_file($worldDir . DIRECTORY_SEPARATOR . $candidateLore)) ? $candidateLore : null;
                }
            }
        }
        $skin = is_file($worldDir . DIRECTORY_SEPARATOR . 'player.skin.json') ? 'player.skin.json' : null;
        $manifest[] = [
            'id' => $entry,
            'name' => $name,
            'description' => $description,
            'sector' => $sector,
            'lore' => $lore,
            'skin' => $skin,
        ];
    }
}
usort($manifest, fn($a, $b) => strcmp($a['name'], $b['name']));
file_put_contents($worldsRoot . DIRECTORY_SEPARATOR . 'index.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

echo json_encode(['ok' => true, 'worldId' => $id, 'saved' => $saved, 'worlds' => $manifest], JSON_UNESCAPED_UNICODE);
