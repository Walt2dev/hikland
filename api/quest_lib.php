<?php
declare(strict_types=1);

function hikland_root(): string { return dirname(__DIR__); }
function jjw_root(): string { return dirname(dirname(__DIR__)); }
function quests_dir(): string { return hikland_root() . DIRECTORY_SEPARATOR . 'quests'; }

function ensure_dir(string $dir): bool {
    if (is_dir($dir)) return true;
    return @mkdir($dir, 0777, true) || is_dir($dir);
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function valid_id($id): bool {
    return is_string($id) && preg_match('/^[A-Za-z0-9_-]{1,64}$/', $id) === 1;
}

function read_json_file(string $path) {
    if (!is_file($path)) return null;
    $raw = @file_get_contents($path);
    if ($raw === false) return null;
    $data = json_decode($raw, true);
    return is_array($data) ? $data : null;
}

function write_json_file(string $path, $data): bool {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) return false;
    return @file_put_contents($path, $json) !== false;
}

function safe_join(string $base, string $rel): ?string {
    $rel = str_replace('\\', '/', $rel);
    if ($rel === '' || preg_match('#^/#', $rel) || strpos($rel, "\0") !== false) return null;
    $parts = [];
    foreach (explode('/', $rel) as $part) {
        if ($part === '' || $part === '.') continue;
        if ($part === '..') return null;
        $parts[] = $part;
    }
    if (!$parts) return null;
    return rtrim($base, "/\\") . DIRECTORY_SEPARATOR . implode(DIRECTORY_SEPARATOR, $parts);
}

function is_under(string $path, string $base): bool {
    $p = realpath($path);
    $b = realpath($base);
    if ($p === false || $b === false) return false;
    $p = str_replace('\\', '/', $p);
    $b = str_replace('\\', '/', $b);
    if (DIRECTORY_SEPARATOR === '\\') {
        $p = strtolower($p);
        $b = strtolower($b);
    }
    return $p === $b || strpos($p, $b . '/') === 0;
}

function refresh_quest_index(): array {
    ensure_dir(quests_dir());
    $list = [];
    foreach (scandir(quests_dir()) as $entry) {
        if ($entry === '.' || $entry === '..') continue;
        $dir = quests_dir() . DIRECTORY_SEPARATOR . $entry;
        if (!is_dir($dir)) continue;
        $q = read_json_file($dir . DIRECTORY_SEPARATOR . 'quest.json');
        if (!$q) continue;
        $slides = isset($q['slides']) && is_array($q['slides']) ? count($q['slides']) : 0;
        $list[] = [
            'id' => $entry,
            'name' => isset($q['name']) ? (string)$q['name'] : $entry,
            'description' => isset($q['description']) ? (string)$q['description'] : '',
            'cover' => isset($q['cover']) ? (string)$q['cover'] : '',
            'slides' => $slides,
            'updated' => @filemtime($dir . DIRECTORY_SEPARATOR . 'quest.json') ?: 0
        ];
    }
    usort($list, fn($a, $b) => strcmp($a['name'], $b['name']));
    write_json_file(quests_dir() . DIRECTORY_SEPARATOR . 'index.json', $list);
    return $list;
}

function list_quest_index(): array {
    $idx = read_json_file(quests_dir() . DIRECTORY_SEPARATOR . 'index.json');
    if (is_array($idx)) return $idx;
    return refresh_quest_index();
}

function rrmdir(string $dir): void {
    if (!is_dir($dir)) return;
    $items = scandir($dir);
    if ($items === false) return;
    foreach ($items as $item) {
        if ($item === '.' || $item === '..') continue;
        $path = $dir . DIRECTORY_SEPARATOR . $item;
        if (is_dir($path) && !is_link($path)) rrmdir($path);
        else @unlink($path);
    }
    @rmdir($dir);
}
