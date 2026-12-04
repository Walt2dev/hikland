<?php
declare(strict_types=1);
require __DIR__ . '/quest_lib.php';

$action = $_GET['action'] ?? $_POST['action'] ?? '';

function copy_dir(string $src, string $dst): bool {
    if (!ensure_dir($dst)) return false;
    $items = scandir($src);
    if ($items === false) return false;
    foreach ($items as $item) {
        if ($item === '.' || $item === '..') continue;
        $s = $src . DIRECTORY_SEPARATOR . $item;
        $d = $dst . DIRECTORY_SEPARATOR . $item;
        if (is_dir($s)) {
            if (!copy_dir($s, $d)) return false;
        } else {
            if (!@copy($s, $d)) return false;
        }
    }
    return true;
}

function find_quest_json(string $dir): ?string {
    if (is_file($dir . DIRECTORY_SEPARATOR . 'quest.json')) return $dir . DIRECTORY_SEPARATOR . 'quest.json';
    foreach (scandir($dir) as $item) {
        if ($item === '.' || $item === '..') continue;
        $sub = $dir . DIRECTORY_SEPARATOR . $item;
        if (is_dir($sub)) {
            $found = find_quest_json($sub);
            if ($found) return $found;
        }
    }
    return null;
}

try {
    if ($action === 'export') {
        $id = $_GET['id'] ?? '';
        if (!valid_id($id)) json_out(['ok' => false, 'error' => 'ID invalido'], 400);
        $dir = quests_dir() . DIRECTORY_SEPARATOR . $id;
        $questFile = $dir . DIRECTORY_SEPARATOR . 'quest.json';
        if (!is_file($questFile)) json_out(['ok' => false, 'error' => 'Quest no encontrado'], 404);
        if (!class_exists('ZipArchive')) json_out(['ok' => false, 'error' => 'PHP sin ZipArchive'], 500);

        $tmp = tempnam(sys_get_temp_dir(), 'hikquest_');
        if ($tmp === false) json_out(['ok' => false, 'error' => 'No se pudo crear temporal'], 500);
        @unlink($tmp);
        $zipPath = $tmp . '.quest';
        $zip = new ZipArchive();
        if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            json_out(['ok' => false, 'error' => 'No se pudo crear el .quest'], 500);
        }
        $zip->addFile($questFile, 'quest.json');
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
        foreach ($iterator as $file) {
            if (!$file->isFile()) continue;
            $real = $file->getRealPath();
            if ($real === false) continue;
            $rel = str_replace('\\', '/', substr($real, strlen($dir) + 1));
            if ($rel === 'quest.json') continue;
            $zip->addFile($real, $rel);
        }
        $zip->close();

        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="' . $id . '.quest"');
        header('Content-Length: ' . filesize($zipPath));
        readfile($zipPath);
        @unlink($zipPath);
        exit;
    }

    if ($action === 'import') {
        if (!isset($_FILES['quest']) || !is_array($_FILES['quest'])) {
            json_out(['ok' => false, 'error' => 'Falta el archivo .quest'], 400);
        }
        $f = $_FILES['quest'];
        if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            json_out(['ok' => false, 'error' => 'Error de subida'], 400);
        }
        if (!class_exists('ZipArchive')) json_out(['ok' => false, 'error' => 'PHP sin ZipArchive'], 500);
        $tmpFile = $f['tmp_name'];
        $zip = new ZipArchive();
        if ($zip->open($tmpFile) !== true) json_out(['ok' => false, 'error' => 'ZIP invalido'], 400);

        $tmpDir = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'hikquest_import_' . bin2hex(random_bytes(6));
        if (!ensure_dir($tmpDir)) json_out(['ok' => false, 'error' => 'No se pudo crear temporal'], 500);

        for ($i = 0; $i < $zip->numFiles; $i++) {
            $name = $zip->getNameIndex($i);
            if ($name === false) continue;
            $normalized = str_replace('\\', '/', $name);
            if (preg_match('#(^|/)\.\.(/|$)#', $normalized) || preg_match('#^/#', $normalized)) {
                $zip->close();
                rrmdir($tmpDir);
                json_out(['ok' => false, 'error' => 'Ruta insegura en el paquete'], 400);
            }
        }
        $zip->extractTo($tmpDir);
        $zip->close();

        $questFile = find_quest_json($tmpDir);
        if (!$questFile) {
            rrmdir($tmpDir);
            json_out(['ok' => false, 'error' => 'El paquete no contiene quest.json'], 400);
        }
        $quest = read_json_file($questFile);
        if (!is_array($quest)) {
            rrmdir($tmpDir);
            json_out(['ok' => false, 'error' => 'quest.json invalido'], 400);
        }
        $id = $quest['id'] ?? basename(dirname($questFile));
        if (!valid_id($id)) $id = 'quest_' . date('Ymd_His');
        $baseDir = dirname($questFile);

        $dest = quests_dir() . DIRECTORY_SEPARATOR . $id;
        if (is_dir($dest)) rrmdir($dest);
        if (!copy_dir($baseDir, $dest)) {
            rrmdir($tmpDir);
            json_out(['ok' => false, 'error' => 'No se pudo instalar el quest'], 500);
        }
        rrmdir($tmpDir);
        refresh_quest_index();
        json_out(['ok' => true, 'id' => $id]);
    }

    json_out(['ok' => false, 'error' => 'Accion desconocida'], 400);
} catch (Throwable $e) {
    json_out(['ok' => false, 'error' => $e->getMessage()], 500);
}
