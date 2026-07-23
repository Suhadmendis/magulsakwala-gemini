<?php
// CLI helper, not a web endpoint. Usage: php get_video.php <reference>
require __DIR__ . '/../../server/db.php';

$reference = $argv[1] ?? '';
if ($reference === '') {
    fwrite(STDERR, "Usage: php get_video.php <reference>\n");
    exit(1);
}

$pdo = db_connect();
$stmt = $pdo->prepare('SELECT reference, title, description, status, video_file_name, posted FROM yt_videos WHERE reference = :reference');
$stmt->execute(['reference' => $reference]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$row) {
    fwrite(STDERR, "No row for reference {$reference}\n");
    exit(1);
}

echo json_encode($row, JSON_UNESCAPED_UNICODE);
