<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = local_db_connect();
    ensure_channels_table($pdo);

    $stmt = $pdo->query('
        SELECT id, reference, handle, channel_id, title, subscriber_count, view_count, video_count,
               hidden_subscriber_count, thumbnail_url, created_at
        FROM yt_channels
        ORDER BY id DESC
    ');
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('channels fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load channels']);
}
