<?php
// CLI helper, not a web endpoint. Usage: php mark_posted.php <reference> <youtube_video_id>
require __DIR__ . '/../../server/db.php';

$reference = $argv[1] ?? '';
$videoId = $argv[2] ?? '';
if ($reference === '' || $videoId === '') {
    fwrite(STDERR, "Usage: php mark_posted.php <reference> <youtube_video_id>\n");
    exit(1);
}

$pdo = db_connect();
$stmt = $pdo->prepare("
    UPDATE yt_videos
    SET status = 'posted', posted = 1, posted_at = NOW()
    WHERE reference = :reference
");
$stmt->execute(['reference' => $reference]);

echo "rows updated: " . $stmt->rowCount() . " (youtube video id: {$videoId})\n";
