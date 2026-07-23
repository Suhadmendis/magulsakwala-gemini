<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_video_jobs_table($pdo);

    $stmt = $pdo->query('SELECT id, topic, script, status, created_at FROM video_jobs ORDER BY created_at DESC');
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('scripts fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load scripts']);
}
