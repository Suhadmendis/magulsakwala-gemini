<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_thumbnail_bg_table($pdo);

    $stmt = $pdo->query('SELECT id, reference, url FROM yt_thumbnail_bg ORDER BY id');
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('thumbnail_bg fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load thumbnail backgrounds']);
}
