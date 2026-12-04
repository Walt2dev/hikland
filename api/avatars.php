<?php
declare(strict_types=1);
require __DIR__ . '/quest_lib.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function avatars_dir(): string {
    return hikland_root() . DIRECTORY_SEPARATOR . 'player' . DIRECTORY_SEPARATOR . 'avatars';
}

function avatar_meta_path(string $id): string {
    return avatars_dir() . DIRECTORY_SEPARATOR . $id . DIRECTORY_SEPARATOR . 'avatar.json';
}

function avatar_entry(string $id, array $meta): array {
    $file = isset($meta['file']) ? (string)$meta['file'] : '';
    return [
        'id' => $id,
        'name' => isset($meta['name']) ? (string)$meta['name'] : $id,
        'file' => $file,
        'path' => 'player/avatars/' . $id . '/' . $file,
        'model' => isset($meta['model']) ? (string)$meta['model'] : 'custom',
        'createdAt' => isset($meta['createdAt']) ? (string)$meta['createdAt'] : ''
    ];
}

function refresh_avatar_index(): array {
    ensure_dir(avatars_dir());
    $list = [];
    foreach (scandir(avatars_dir()) as $entry) {
        if ($entry === '.' || $entry === '..') continue;
        $dir = avatars_dir() . DIRECTORY_SEPARATOR . $entry;
        if (!is_dir($dir)) continue;
        $meta = read_json_file($dir . DIRECTORY_SEPARATOR . 'avatar.json');
        if (!$meta) continue;
        $file = isset($meta['file']) ? (string)$meta['file'] : '';
        if ($file === '' || !is_file($dir . DIRECTORY_SEPARATOR . $file)) continue;
        $list[] = avatar_entry($entry, $meta);
    }
    usort($list, fn($a, $b) => strcmp($a['name'], $b['name']));
    write_json_file(avatars_dir() . DIRECTORY_SEPARATOR . 'index.json', $list);
    return $list;
}

function unique_avatar_id(string $base, string $ignore = ''): string {
    $id = preg_replace('/[^a-zA-Z0-9_-]+/', '_', strtolower($base));
    $id = trim($id, '_');
    if ($id === '') $id = 'avatar';
    $id = substr($id, 0, 40);
    $candidate = $id;
    $n = 2;
    while (is_dir(avatars_dir() . DIRECTORY_SEPARATOR . $candidate) && $candidate !== $ignore) {
        $candidate = $id . '_' . $n++;
    }
    return $candidate;
}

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

try {
    if ($action === 'list') {
        json_out(['ok' => true, 'avatars' => refresh_avatar_index()]);
    }

    if ($action === 'save') {
        $name = trim((string)($_POST['name'] ?? $payload['name'] ?? ''));
        if ($name === '') json_out(['ok' => false, 'error' => 'Falta el nombre'], 400);
        $requested = trim((string)($_POST['id'] ?? $payload['id'] ?? ''));
        if ($requested !== '' && !valid_id($requested)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        $id = $requested !== '' ? $requested : unique_avatar_id($name);
        $dir = avatars_dir() . DIRECTORY_SEPARATOR . $id;
        if (!ensure_dir($dir)) json_out(['ok' => false, 'error' => 'No se pudo crear el avatar'], 500);

        $existing = read_json_file($dir . DIRECTORY_SEPARATOR . 'avatar.json') ?: [];
        $file = isset($existing['file']) ? (string)$existing['file'] : '';
        $createdAt = isset($existing['createdAt']) && $existing['createdAt'] ? (string)$existing['createdAt'] : date('c');

        if (isset($_FILES['file']) && is_array($_FILES['file']) && ($_FILES['file']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $f = $_FILES['file'];
            if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) json_out(['ok' => false, 'error' => 'Error de subida'], 400);
            if (($f['size'] ?? 0) > 8 * 1024 * 1024) json_out(['ok' => false, 'error' => 'Imagen demasiado grande (max 8MB)'], 400);
            $original = basename((string)$f['name']);
            $ext = strtolower(pathinfo($original, PATHINFO_EXTENSION));
            if (!in_array($ext, ['png', 'jpg', 'jpeg'], true)) json_out(['ok' => false, 'error' => 'Usa PNG o JPG'], 400);
            foreach (glob($dir . DIRECTORY_SEPARATOR . 'skin.*') ?: [] as $old) @unlink($old);
            $file = 'skin.' . $ext;
            $dest = $dir . DIRECTORY_SEPARATOR . $file;
            if (!@move_uploaded_file($f['tmp_name'], $dest)) json_out(['ok' => false, 'error' => 'No se pudo guardar la imagen'], 500);
        }

        if ($file === '' || !is_file($dir . DIRECTORY_SEPARATOR . $file)) {
            json_out(['ok' => false, 'error' => 'Falta la imagen PNG'], 400);
        }

        $meta = [
            'id' => $id,
            'name' => $name,
            'file' => $file,
            'model' => 'custom',
            'createdAt' => $createdAt
        ];
        write_json_file($dir . DIRECTORY_SEPARATOR . 'avatar.json', $meta);
        $list = refresh_avatar_index();
        $avatar = null;
        foreach ($list as $a) if ($a['id'] === $id) { $avatar = $a; break; }
        json_out(['ok' => true, 'avatar' => $avatar, 'avatars' => $list]);
    }

    if ($action === 'rename') {
        $id = $payload['id'] ?? '';
        $name = trim((string)($payload['name'] ?? ''));
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        if ($name === '') json_out(['ok' => false, 'error' => 'Falta el nombre'], 400);
        $meta = read_json_file(avatar_meta_path($id));
        if (!$meta) json_out(['ok' => false, 'error' => 'Avatar no encontrado'], 404);
        $meta['name'] = $name;
        write_json_file(avatar_meta_path($id), $meta);
        json_out(['ok' => true, 'avatars' => refresh_avatar_index()]);
    }

    if ($action === 'delete') {
        $id = $payload['id'] ?? ($_GET['id'] ?? '');
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        $dir = avatars_dir() . DIRECTORY_SEPARATOR . $id;
        if (!is_dir($dir)) json_out(['ok' => false, 'error' => 'Avatar no encontrado'], 404);
        rrmdir($dir);
        json_out(['ok' => true, 'avatars' => refresh_avatar_index()]);
    }

    json_out(['ok' => false, 'error' => 'Accion desconocida'], 400);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => $e->getMessage()], 500);
}
