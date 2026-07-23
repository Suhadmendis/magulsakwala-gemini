<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$reference = trim($input['reference'] ?? '');
$filename = trim($input['filename'] ?? '');

if ($reference === '' || $filename === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Missing reference or filename']);
    exit;
}

$path = __DIR__ . '/../src/features/create-thumbnail/output/' . basename($filename);
if (!is_file($path)) {
    http_response_code(404);
    echo json_encode(['error' => 'Thumbnail file not found on disk']);
    exit;
}

try {
    $pdo = db_connect();
    ensure_videos_table($pdo);

    $stmt = $pdo->prepare("
        UPDATE yt_videos
        SET thumbnail = :filename, status = 'thumbnail_generated'
        WHERE reference = :reference
    ");
    $stmt->execute(['filename' => $filename, 'reference' => $reference]);

    echo json_encode(['thumbnail_file_name' => $filename]);
} catch (Throwable $e) {
    error_log('save_thumbnail failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save thumbnail']);
}
