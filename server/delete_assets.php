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

if ($reference === '') {
    http_response_code(422);
    echo json_encode(['error' => 'reference is required']);
    exit;
}

try {
    $pdo = db_connect();
    ensure_videos_table($pdo);

    $stmt = $pdo->prepare('SELECT thumbnail, audio_file_name, video_file_name FROM yt_videos WHERE reference = :reference');
    $stmt->execute(['reference' => $reference]);
    $row = $stmt->fetch();

    $dirs = [
        'thumbnail' => __DIR__ . '/../src/features/create-thumbnail/output/',
        'audio_file_name' => __DIR__ . '/../src/features/generate-audio/output/',
        'video_file_name' => __DIR__ . '/../src/features/create-video/output/',
    ];

    $deleted = [];
    if ($row) {
        foreach ($dirs as $column => $dir) {
            $filename = $row[$column] ?? null;
            if (!$filename) {
                continue;
            }
            $path = $dir . basename($filename);
            if (is_file($path) && unlink($path)) {
                $deleted[] = $filename;
            }
        }
    }

    // Per-section TTS audio files (hook/intro/script/ending/comment_cta) aren't
    // tracked individually in the DB, only the merged audio_file_name is -
    // clean them up by filename pattern instead.
    $safeReference = preg_replace('/[^A-Za-z0-9_-]/', '_', $reference);
    $audioDir = $dirs['audio_file_name'];
    foreach (glob($audioDir . $safeReference . '__audio_*.wav') ?: [] as $segmentPath) {
        if (unlink($segmentPath)) {
            $deleted[] = basename($segmentPath);
        }
    }

    $stmt = $pdo->prepare("
        UPDATE yt_videos
        SET thumbnail = NULL, audio_file_name = NULL, video_file_name = NULL,
            status = 'draft', posted = 0, posted_at = NULL
        WHERE reference = :reference
    ");
    $stmt->execute(['reference' => $reference]);

    echo json_encode(['deleted' => $deleted]);
} catch (Throwable $e) {
    error_log('delete_assets failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to delete assets']);
}
