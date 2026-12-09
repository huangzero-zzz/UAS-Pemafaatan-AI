<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$dataDir = __DIR__ . DIRECTORY_SEPARATOR . 'data';
$storeFile = $dataDir . DIRECTORY_SEPARATOR . 'store.json';

if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0775, true);
}

$action = $_GET['action'] ?? 'state';

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'state') {
    if (!file_exists($storeFile)) {
        echo json_encode([
            'ok' => true,
            'initialized' => false,
            'version' => 0,
            'updatedAt' => null,
            'data' => null,
        ]);
        exit;
    }

    $fp = @fopen($storeFile, 'rb');
    if (!$fp) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Gagal membaca penyimpanan server.']);
        exit;
    }

    flock($fp, LOCK_SH);
    $raw = stream_get_contents($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    $decoded = json_decode($raw ?: '{}', true);
    if (!is_array($decoded) || !isset($decoded['data'])) {
        echo json_encode([
            'ok' => true,
            'initialized' => false,
            'version' => 0,
            'updatedAt' => null,
            'data' => null,
        ]);
        exit;
    }

    echo json_encode([
        'ok' => true,
        'initialized' => true,
        'version' => (int)($decoded['version'] ?? 1),
        'updatedAt' => $decoded['updatedAt'] ?? null,
        'data' => $decoded['data'],
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'save') {
    $input = file_get_contents('php://input');
    $payload = json_decode($input ?: '', true);

    if (!is_array($payload) || !isset($payload['data']) || !is_array($payload['data'])) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Payload data tidak valid.']);
        exit;
    }

    $fp = @fopen($storeFile, 'c+b');
    if (!$fp) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Gagal membuka file penyimpanan.']);
        exit;
    }

    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $existing = json_decode($raw ?: '{}', true);
    $currentVersion = is_array($existing) ? (int)($existing['version'] ?? 0) : 0;

    $newVersion = $currentVersion + 1;
    $now = gmdate('c');
    $record = [
        'version' => $newVersion,
        'updatedAt' => $now,
        'data' => $payload['data'],
    ];

    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($record, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);

    echo json_encode([
        'ok' => true,
        'version' => $newVersion,
        'updatedAt' => $now,
    ]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'reset') {
    if (file_exists($storeFile)) {
        @unlink($storeFile);
    }
    echo json_encode(['ok' => true, 'reset' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Metode atau aksi tidak didukung.']);
