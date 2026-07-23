<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = local_db_connect();
    ensure_channel_videos_table($pdo);

    $channelRef = trim($_GET['channel_ref'] ?? '');
    if ($channelRef === '') {
        http_response_code(400);
        echo json_encode(['error' => 'channel_ref is required']);
        exit;
    }

    $stmt = $pdo->prepare('
        SELECT id, channel_ref, video_id, title, view_count, published_at, thumbnail_url
        FROM yt_channel_videos
        WHERE channel_ref = :channel_ref
        ORDER BY view_count DESC
    ');
    $stmt->execute(['channel_ref' => $channelRef]);
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('channel videos fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load channel videos']);
}
