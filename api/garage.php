<?php
declare(strict_types=1);
require __DIR__ . '/quest_lib.php';

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$payload = [];
if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) $payload = $decoded;
    if ($action === '') $action = $payload['action'] ?? '';
}
if ($action === '') $action = 'list';

function garage_dir(): string {
    return hikland_root() . DIRECTORY_SEPARATOR . 'player' . DIRECTORY_SEPARATOR . 'garage';
}

function garage_design_path(string $id): string {
    return garage_dir() . DIRECTORY_SEPARATOR . $id . DIRECTORY_SEPARATOR . 'vehicle.json';
}

function sanitize_design_params($input): array {
    $p = is_array($input) ? $input : [];
    $styles = ['grandi10', 'bocho', 'sedan', 'moto', 'atv4x4', 'pickup', 'tractor', 'jetski', 'mustang', 'sports', 'truck', 'avioneta', 'nimfuzz'];
    $rims = ['steel', 'sport', 'offroad', 'retro', 'racing', 'gold'];
    $tailShapes = ['classic', 'round', 'bar', 'tribar', 'diamond'];
    $bodyStyle = isset($p['bodyStyle']) && in_array($p['bodyStyle'], $styles, true) ? (string)$p['bodyStyle'] : 'sedan';
    $rimId = isset($p['rimId']) && in_array($p['rimId'], $rims, true) ? (string)$p['rimId'] : 'sport';
    $tailShape = isset($p['taillightShape']) && in_array($p['taillightShape'], $tailShapes, true) ? (string)$p['taillightShape'] : 'classic';
    $color = isset($p['color']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$p['color']) ? strtolower((string)$p['color']) : '#d8d8d8';
    $accent = isset($p['accentColor']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$p['accentColor']) ? strtolower((string)$p['accentColor']) : '#222222';
    $rimColor = isset($p['rimColor']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$p['rimColor']) ? strtolower((string)$p['rimColor']) : '#c8d0d8';
    $tailColor = isset($p['taillightColor']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$p['taillightColor']) ? strtolower((string)$p['taillightColor']) : '#ff2424';
    $num = function (string $key, float $default, float $min, float $max) use ($p): float {
        if (!isset($p[$key]) || !is_numeric($p[$key])) return $default;
        return max($min, min($max, (float)$p[$key]));
    };
    return [
        'bodyStyle' => $bodyStyle,
        'length' => round($num('length', 4.2, 2.0, 7.5), 2),
        'width' => round($num('width', 1.9, 0.55, 5.0), 2),
        'height' => round($num('height', 1.4, 0.7, 3.2), 2),
        'wheelRadius' => round($num('wheelRadius', 0.45, 0.2, 0.95), 2),
        'wheelWidth' => round($num('wheelWidth', 0.35, 0.12, 0.65), 2),
        'color' => $color,
        'accentColor' => $accent,
        'rimId' => $rimId,
        'rimColor' => $rimColor,
        'taillightShape' => $tailShape,
        'taillightColor' => $tailColor,
        'turbo' => !empty($p['turbo']),
        'turboLevel' => 1,
        'condition' => round($num('condition', 1, 0, 1), 2)
    ];
}

function unique_garage_id(string $base, string $ignore = ''): string {
    $id = preg_replace('/[^a-zA-Z0-9_-]+/', '_', strtolower($base));
    $id = trim($id, '_');
    if ($id === '') $id = 'vehiculo';
    $id = substr($id, 0, 40);
    $candidate = $id;
    $n = 2;
    while (is_dir(garage_dir() . DIRECTORY_SEPARATOR . $candidate) && $candidate !== $ignore) {
        $candidate = $id . '_' . $n++;
    }
    return $candidate;
}

function garage_entry(string $id, array $design): array {
    $params = isset($design['params']) && is_array($design['params']) ? $design['params'] : [];
    return [
        'id' => $id,
        'name' => isset($design['name']) ? (string)$design['name'] : $id,
        'bodyStyle' => isset($params['bodyStyle']) ? (string)$params['bodyStyle'] : 'sedan',
        'color' => isset($params['color']) ? (string)$params['color'] : '#d8d8d8',
        'rimId' => isset($params['rimId']) ? (string)$params['rimId'] : 'sport',
        'turbo' => !empty($params['turbo']),
        'updated' => isset($design['updatedAt']) ? (string)$design['updatedAt'] : ''
    ];
}

function refresh_garage_index(): array {
    ensure_dir(garage_dir());
    $list = [];
    $entries = @scandir(garage_dir());
    if (is_array($entries)) {
        foreach ($entries as $entry) {
            if ($entry === '.' || $entry === '..') continue;
            $dir = garage_dir() . DIRECTORY_SEPARATOR . $entry;
            if (!is_dir($dir)) continue;
            $design = read_json_file($dir . DIRECTORY_SEPARATOR . 'vehicle.json');
            if (!$design) continue;
            $list[] = garage_entry($entry, $design);
        }
    }
    usort($list, fn($a, $b) => strcmp((string)$b['updated'], (string)$a['updated']));
    @write_json_file(garage_dir() . DIRECTORY_SEPARATOR . 'index.json', $list);
    return $list;
}

try {
    if ($action === 'list') {
        json_out(['ok' => true, 'vehicles' => refresh_garage_index()]);
    }

    if ($action === 'load') {
        $id = $_GET['id'] ?? ($payload['id'] ?? '');
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID inválido'], 400);
        $design = read_json_file(garage_design_path($id));
        if (!$design) json_out(['ok' => false, 'error' => 'Vehículo no encontrado'], 404);
        $design['id'] = $id;
        json_out(['ok' => true, 'id' => $id, 'design' => $design]);
    }

    if ($action === 'save') {
        $name = trim((string)($payload['name'] ?? ''));
        if ($name === '') json_out(['ok' => false, 'error' => 'Falta el nombre del vehículo'], 400);
        if (function_exists('mb_strlen') && mb_strlen($name) > 40) $name = mb_substr($name, 0, 40);
        elseif (strlen($name) > 40) $name = substr($name, 0, 40);
        $requested = trim((string)($payload['id'] ?? ''));
        if ($requested !== '' && !valid_id($requested)) json_out(['ok' => false, 'error' => 'ID inválido'], 400);
        $id = $requested !== '' ? $requested : unique_garage_id($name);
        $dir = garage_dir() . DIRECTORY_SEPARATOR . $id;
        if (!ensure_dir($dir)) json_out(['ok' => false, 'error' => 'No se pudo crear la carpeta'], 500);
        $existing = read_json_file($dir . DIRECTORY_SEPARATOR . 'vehicle.json') ?: [];
        $now = date('c');
        $design = [
            'id' => $id,
            'name' => $name,
            'params' => sanitize_design_params($payload['params'] ?? []),
            'createdAt' => isset($existing['createdAt']) && $existing['createdAt'] ? (string)$existing['createdAt'] : $now,
            'updatedAt' => $now
        ];
        if (!write_json_file($dir . DIRECTORY_SEPARATOR . 'vehicle.json', $design)) {
            json_out(['ok' => false, 'error' => 'No se pudo guardar vehicle.json'], 500);
        }
        $list = refresh_garage_index();
        json_out(['ok' => true, 'id' => $id, 'design' => $design, 'vehicles' => $list]);
    }

    if ($action === 'delete') {
        $id = $payload['id'] ?? ($_GET['id'] ?? '');
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID inválido'], 400);
        $dir = garage_dir() . DIRECTORY_SEPARATOR . $id;
        if (!is_dir($dir)) json_out(['ok' => false, 'error' => 'Vehículo no encontrado'], 404);
        rrmdir($dir);
        $list = refresh_garage_index();
        json_out(['ok' => true, 'vehicles' => $list]);
    }

    json_out(['ok' => false, 'error' => 'Accion desconocida'], 400);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => $e->getMessage()], 500);
}
