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

try {
    if ($action === 'list') {
        json_out(['ok' => true, 'quests' => list_quest_index()]);
    }

    if ($action === 'load') {
        $id = $_GET['id'] ?? ($payload['id'] ?? '');
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        $quest = read_json_file(quests_dir() . DIRECTORY_SEPARATOR . $id . DIRECTORY_SEPARATOR . 'quest.json');
        if (!$quest) json_out(['ok' => false, 'error' => 'Quest no encontrado'], 404);
        json_out(['ok' => true, 'id' => $id, 'quest' => $quest]);
    }

    if ($action === 'save') {
        $id = $payload['id'] ?? '';
        $quest = $payload['quest'] ?? null;
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        if (!is_array($quest)) json_out(['ok' => false, 'error' => 'quest invalido'], 400);
        $dir = quests_dir() . DIRECTORY_SEPARATOR . $id;
        if (!ensure_dir($dir)) json_out(['ok' => false, 'error' => 'No se pudo crear la carpeta'], 500);
        $quest['id'] = $id;
        if (!write_json_file($dir . DIRECTORY_SEPARATOR . 'quest.json', $quest)) {
            json_out(['ok' => false, 'error' => 'No se pudo guardar quest.json'], 500);
        }
        $list = refresh_quest_index();
        json_out(['ok' => true, 'id' => $id, 'quests' => $list]);
    }

    if ($action === 'delete') {
        $id = $payload['id'] ?? ($_GET['id'] ?? '');
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        $dir = quests_dir() . DIRECTORY_SEPARATOR . $id;
        if (!is_dir($dir)) json_out(['ok' => false, 'error' => 'Quest no encontrado'], 404);
        rrmdir($dir);
        $list = refresh_quest_index();
        json_out(['ok' => true, 'quests' => $list]);
    }

    json_out(['ok' => false, 'error' => 'Accion desconocida'], 400);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => $e->getMessage()], 500);
}
