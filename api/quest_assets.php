<?php
declare(strict_types=1);
require __DIR__ . '/quest_lib.php';

header('Cache-Control: no-store');
$action = $_GET['action'] ?? '';
$payload = [];
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $decoded = json_decode((string)file_get_contents('php://input'), true);
    if (is_array($decoded)) $payload = $decoded;
    if ($action === '') $action = $payload['action'] ?? '';
}
if ($action === '') $action = 'list';

function classify_asset(string $name, string $path): ?string {
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    if ($ext === 'sector') return 'maps';
    if ($ext === 'lore') return 'lores';
    if ($ext === 'glb' || $ext === 'gltf') return 'characters';
    if (in_array($ext, ['png', 'jpg', 'jpeg'], true)) return 'skins';
    if ($ext === 'json') {
        $lower = strtolower($name);
        $normalized = str_replace('\\', '/', strtolower($path));
        if ($lower === 'player.skin.json' || strpos($normalized, '/skins/') !== false) return 'skins';
        if ($lower === 'story.json' || strpos($normalized, '/story/') !== false) return 'stories';
    }
    return null;
}

function rel_from_jjw(string $real): string {
    $base = realpath(jjw_root());
    $rel = str_replace('\\', '/', substr($real, strlen($base)));
    return ltrim($rel, '/');
}

function asset_entry(string $real, string $source, string $type): array {
    $rel = rel_from_jjw($real);
    return [
        'id' => md5($rel),
        'name' => basename($real),
        'path' => $rel,
        'url' => '../../' . $rel,
        'source' => $source,
        'type' => $type,
        'size' => @filesize($real) ?: 0
    ];
}

function scan_assets(): array {
    $roots = [
        [hikland_root() . '/worlds', 'Mundos Hikland', true, ['sector', 'lore', 'glb', 'gltf', 'json', 'png', 'jpg', 'jpeg']],
        [jjw_root() . '/lorecraft', 'Lorecraft', false, ['sector', 'lore', 'glb', 'gltf', 'json', 'png', 'jpg', 'jpeg']],
        [jjw_root() . '/lorecraft/surf', 'Lorecraft Surf', false, ['sector', 'lore', 'glb', 'gltf', 'json', 'png', 'jpg', 'jpeg']],
        [hikland_root() . '/player/assets/characters', 'Personajes base', false, ['glb', 'gltf']],
        [hikland_root() . '/player/avatars', 'Avatares de jugador', true, ['png', 'jpg', 'jpeg']],
        [hikland_root() . '/player/content', 'Contenido base', false, ['json']],
        [quests_dir(), 'Quests', true, ['sector', 'lore', 'glb', 'gltf', 'json', 'png', 'jpg', 'jpeg']]
    ];

    $assets = ['maps' => [], 'lores' => [], 'characters' => [], 'skins' => [], 'stories' => []];
    $seen = [];

    foreach ($roots as [$dir, $source, $recursive, $exts]) {
        if (!is_dir($dir)) continue;
        $iterator = $recursive
            ? new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS))
            : new IteratorIterator(new DirectoryIterator($dir));
        foreach ($iterator as $file) {
            if (!$file->isFile()) continue;
            $name = $file->getFilename();
            $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
            if (!in_array($ext, $exts, true)) continue;
            $real = $file->getRealPath();
            if ($real === false || isset($seen[$real])) continue;
            $type = classify_asset($name, $real);
            if ($type === null) continue;
            if (count($assets[$type]) >= 600) continue;
            $seen[$real] = true;
            $assets[$type][] = asset_entry($real, $source, $type);
        }
    }

    foreach ($assets as $type => &$items) {
        usort($items, fn($a, $b) => strcmp($a['name'], $b['name']));
    }
    unset($items);
    return $assets;
}

try {
    if ($action === 'list') {
        json_out(['ok' => true, 'assets' => scan_assets()]);
    }

    if ($action === 'upload') {
        $questId = $_POST['questId'] ?? '';
        $type = $_POST['type'] ?? '';
        $types = ['maps', 'lores', 'characters', 'skins', 'stories', 'covers'];
        if (!valid_id($questId)) json_out(['ok' => false, 'error' => 'questId invalido'], 400);
        if (!in_array($type, $types, true)) json_out(['ok' => false, 'error' => 'Tipo invalido'], 400);
        if (!isset($_FILES['file']) || !is_array($_FILES['file'])) json_out(['ok' => false, 'error' => 'Falta archivo'], 400);
        $f = $_FILES['file'];
        if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) json_out(['ok' => false, 'error' => 'Error de subida'], 400);
        $name = basename((string)$f['name']);
        $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        $allowed = [
            'maps' => ['sector'],
            'lores' => ['lore'],
            'characters' => ['glb', 'gltf'],
            'skins' => ['png', 'jpg', 'jpeg'],
            'stories' => ['json'],
            'covers' => ['png', 'jpg', 'jpeg']
        ];
        if (!in_array($ext, $allowed[$type], true)) json_out(['ok' => false, 'error' => 'Extension no permitida'], 400);
        $safe = preg_replace('/[^A-Za-z0-9._-]/', '_', $name);
        $destDirName = $type === 'stories' ? 'story' : ($type === 'covers' ? 'cover' : $type);
        $destDir = quests_dir() . DIRECTORY_SEPARATOR . $questId . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . $destDirName;
        if (!ensure_dir($destDir)) json_out(['ok' => false, 'error' => 'No se pudo crear assets'], 500);
        $dest = $destDir . DIRECTORY_SEPARATOR . $safe;
        if (!@move_uploaded_file($f['tmp_name'], $dest)) json_out(['ok' => false, 'error' => 'No se pudo guardar'], 500);
        refresh_quest_index();
        json_out(['ok' => true, 'path' => 'assets/' . $destDirName . '/' . $safe, 'name' => $safe, 'type' => $type]);
    }

    if ($action === 'import') {
        $questId = $payload['questId'] ?? '';
        $type = $payload['type'] ?? '';
        $relPath = $payload['path'] ?? '';
        $types = ['maps', 'lores', 'characters', 'skins', 'stories'];
        if (!valid_id($questId)) json_out(['ok' => false, 'error' => 'questId invalido'], 400);
        if (!in_array($type, $types, true)) json_out(['ok' => false, 'error' => 'Tipo invalido'], 400);
        $src = realpath(jjw_root() . DIRECTORY_SEPARATOR . ltrim(str_replace('\\', '/', $relPath), '/'));
        if (!$src || !is_file($src) || !is_under($src, jjw_root())) {
            json_out(['ok' => false, 'error' => 'Archivo no encontrado'], 404);
        }

        $questReal = realpath(quests_dir() . DIRECTORY_SEPARATOR . $questId);
        if ($questReal && is_under($src, $questReal)) {
            $relQuest = str_replace('\\', '/', substr($src, strlen($questReal) + 1));
            json_out(['ok' => true, 'path' => $relQuest, 'name' => basename($src), 'type' => $type, 'sidecars' => []]);
        }

        $destDirName = $type === 'stories' ? 'story' : $type;
        $questDir = quests_dir() . DIRECTORY_SEPARATOR . $questId;
        $destDir = $questDir . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . $destDirName;
        if (!ensure_dir($destDir)) json_out(['ok' => false, 'error' => 'No se pudo crear assets'], 500);

        $baseName = basename($src);
        $dest = $destDir . DIRECTORY_SEPARATOR . $baseName;
        $sidecars = [];
        $relDest = 'assets/' . $destDirName . '/' . $baseName;

        if ($type === 'lores') {
            $lore = read_json_file($src);
            if (!is_array($lore)) json_out(['ok' => false, 'error' => 'Lore invalido'], 400);
            $charDir = $questDir . DIRECTORY_SEPARATOR . 'assets' . DIRECTORY_SEPARATOR . 'characters';
            ensure_dir($charDir);
            $srcDir = dirname($src);
            foreach ($lore as &$entity) {
                if (!is_array($entity) || !isset($entity['model']) || !is_array($entity['model'])) continue;
                $url = $entity['model']['url'] ?? null;
                if (!is_string($url) || $url === '') continue;
                $candidate = realpath($srcDir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $url));
                if (!$candidate) {
                    $alt = preg_replace('/\.gbl$/i', '.glb', $url);
                    $candidate = realpath($srcDir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $alt));
                }
                if (!$candidate) {
                    $candidate = realpath($srcDir . DIRECTORY_SEPARATOR . basename($url));
                }
                if (!$candidate || !is_file($candidate) || !is_under($candidate, jjw_root())) continue;
                $charName = basename($candidate);
                if (preg_match('/\.gbl$/i', $charName)) $charName = preg_replace('/\.gbl$/i', '.glb', $charName);
                $charDest = $charDir . DIRECTORY_SEPARATOR . $charName;
                if (@copy($candidate, $charDest)) {
                    $sidecars[] = 'assets/characters/' . $charName;
                    $entity['model']['url'] = '../characters/' . $charName;
                }
            }
            unset($entity);
            write_json_file($dest, $lore);
        } else {
            if (!@copy($src, $dest)) json_out(['ok' => false, 'error' => 'No se pudo copiar'], 500);
        }

        refresh_quest_index();
        json_out(['ok' => true, 'path' => $relDest, 'name' => $baseName, 'type' => $type, 'sidecars' => array_values(array_unique($sidecars))]);
    }

    json_out(['ok' => false, 'error' => 'Accion desconocida'], 400);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => $e->getMessage()], 500);
}
