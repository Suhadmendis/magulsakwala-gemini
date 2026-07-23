<?php
// One-off/rerunnable backfill: fills yt_channels.channel_id/subscriber_count/view_count/
// video_count/hidden_subscriber_count/thumbnail_url from the YouTube Data API v3, using
// each row's handle. Run: php scripts/backfill-channel-stats.php

require __DIR__ . '/../server/db.php';

function load_env_var(string $name): ?string {
    $envFile = __DIR__ . '/../.env';
    foreach (file($envFile) as $line) {
        if (preg_match('/^' . preg_quote($name, '/') . '=(.*)$/', trim($line), $m)) {
            return trim($m[1]);
        }
    }
    return null;
}

$apiKey = load_env_var('VITE_YOUTUBE_API_KEY');
if (!$apiKey) {
    fwrite(STDERR, "VITE_YOUTUBE_API_KEY not found in .env\n");
    exit(1);
}

$pdo = local_db_connect();
ensure_channels_table($pdo);

$refStmt = $pdo->prepare('UPDATE yt_channels SET reference = :reference WHERE id = :id');
foreach ($pdo->query('SELECT id FROM yt_channels WHERE reference IS NULL')->fetchAll() as $row) {
    $refStmt->execute(['reference' => sprintf('ch-%07d', $row['id']), 'id' => $row['id']]);
}

$rows = $pdo->query("SELECT id, handle FROM yt_channels WHERE handle IS NOT NULL AND handle LIKE '@%'")->fetchAll();

$update = $pdo->prepare('
    UPDATE yt_channels
    SET channel_id = :channel_id,
        subscriber_count = :subscriber_count,
        view_count = :view_count,
        video_count = :video_count,
        hidden_subscriber_count = :hidden_subscriber_count,
        thumbnail_url = :thumbnail_url
    WHERE id = :id
');

$updated = 0;
$failed = [];

foreach ($rows as $row) {
    $url = 'https://www.googleapis.com/youtube/v3/channels?' . http_build_query([
        'part' => 'snippet,statistics',
        'forHandle' => $row['handle'],
        'key' => $apiKey,
    ]);

    $response = @file_get_contents($url);
    $data = $response ? json_decode($response, true) : null;

    if (!$data || empty($data['items'])) {
        $failed[] = $row['handle'];
        continue;
    }

    $item = $data['items'][0];
    $stats = $item['statistics'];
    $thumbnail = $item['snippet']['thumbnails']['high']['url']
        ?? $item['snippet']['thumbnails']['default']['url']
        ?? null;

    $update->execute([
        'channel_id' => $item['id'],
        'subscriber_count' => $stats['subscriberCount'] ?? null,
        'view_count' => $stats['viewCount'] ?? null,
        'video_count' => $stats['videoCount'] ?? null,
        'hidden_subscriber_count' => !empty($stats['hiddenSubscriberCount']) ? 1 : 0,
        'thumbnail_url' => $thumbnail,
        'id' => $row['id'],
    ]);
    $updated++;
}

echo "updated: $updated\n";
echo "failed: " . count($failed) . "\n";
foreach ($failed as $handle) {
    echo "  - $handle\n";
}
