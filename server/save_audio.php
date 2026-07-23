<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$reference = trim($_POST['reference'] ?? '');
$kind = trim($_POST['kind'] ?? '');
$final = !empty($_POST['final']) && $_POST['final'] !== '0';

if ($reference === '' || $kind === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Missing reference or kind']);
    exit;
}

if (!isset($_FILES['audio']) || $_FILES['audio']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing audio file']);
    exit;
}

$safeReference = preg_replace('/[^A-Za-z0-9_-]/', '_', $reference);
$safeKind = preg_replace('/[^A-Za-z0-9_-]/', '_', $kind);
$filename = "{$safeReference}__audio_{$safeKind}.wav";

$uploadDir = __DIR__ . '/../src/features/generate-audio/output';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$destination = $uploadDir . '/' . $filename;

try {
    if (!move_uploaded_file($_FILES['audio']['tmp_name'], $destination)) {
        throw new RuntimeException('Failed to save uploaded file');
    }

    if ($final) {
        $pdo = db_connect();
        ensure_videos_table($pdo);

        $mergedFilename = "{$safeReference}__audio.wav";
        $stmt = $pdo->prepare("
            UPDATE yt_videos
            SET audio_file_name = :filename, status = 'audio_generated'
            WHERE reference = :reference
        ");
        $stmt->execute(['filename' => $mergedFilename, 'reference' => $reference]);
    }

    echo json_encode(['audio_file_name' => $filename]);
} catch (Throwable $e) {
    error_log('save_audio failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save audio']);
}
