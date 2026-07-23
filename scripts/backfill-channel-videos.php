<?php
ini_set('memory_limit', '512M');

// Fetches every uploaded video for one or more yt_channels rows and stores them in
// yt_channel_videos. Uses channels.list -> uploads playlist -> playlistItems (paginated)
// -> videos.list (batched, for statistics). Never uses search.list.
//
// Usage:
//   php scripts/backfill-channel-videos.php            # all channels with a channel_id
//   php scripts/backfill-channel-videos.php ch-0000001  # just one channel_ref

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

function api_get(string $url): ?array {
    $response = @file_get_contents($url);
    return $response ? json_decode($response, true) : null;
}

$apiKey = load_env_var('VITE_YOUTUBE_API_KEY');
if (!$apiKey) {
    fwrite(STDERR, "VITE_YOUTUBE_API_KEY not found in .env\n");
    exit(1);
}

$pdo = local_db_connect();
ensure_channels_table($pdo);
ensure_channel_videos_table($pdo);

$onlyRef = $argv[1] ?? null;
if ($onlyRef) {
    $stmt = $pdo->prepare('SELECT reference, channel_id, title FROM yt_channels WHERE reference = :ref');
    $stmt->execute(['ref' => $onlyRef]);
    $channels = $stmt->fetchAll();
} else {
    $channels = $pdo->query("SELECT reference, channel_id, title FROM yt_channels WHERE channel_id IS NOT NULL")->fetchAll();
}

$deleteStmt = $pdo->prepare('DELETE FROM yt_channel_videos WHERE channel_ref = :ref');
$insertStmt = $pdo->prepare('
    INSERT INTO yt_channel_videos (channel_ref, video_id, title, view_count, published_at, thumbnail_url)
    VALUES (:channel_ref, :video_id, :title, :view_count, :published_at, :thumbnail_url)
');

$totalVideos = 0;
$failedChannels = [];

foreach ($channels as $channel) {
    $ref = $channel['reference'];
    $channelId = $channel['channel_id'];

    // Step 1: uploads playlist id
    $channelUrl = 'https://www.googleapis.com/youtube/v3/channels?' . http_build_query([
        'part' => 'contentDetails',
        'id' => $channelId,
        'key' => $apiKey,
    ]);
    $channelData = api_get($channelUrl);
    $uploadsPlaylistId = $channelData['items'][0]['contentDetails']['relatedPlaylists']['uploads'] ?? null;

    if (!$uploadsPlaylistId) {
        $failedChannels[] = $ref;
        continue;
    }

    // Step 2 + 3: paginate playlistItems
    $videos = [];
    $pageToken = null;
    do {
        $params = [
            'part' => 'snippet',
            'playlistId' => $uploadsPlaylistId,
            'maxResults' => 50,
            'key' => $apiKey,
        ];
        if ($pageToken) {
            $params['pageToken'] = $pageToken;
        }
        $playlistUrl = 'https://www.googleapis.com/youtube/v3/playlistItems?' . http_build_query($params);
        $playlistData = api_get($playlistUrl);

        foreach ($playlistData['items'] ?? [] as $item) {
            $videos[] = [
                'videoId' => $item['snippet']['resourceId']['videoId'],
                'title' => $item['snippet']['title'],
                'publishedAt' => $item['snippet']['publishedAt'],
            ];
        }

        $pageToken = $playlistData['nextPageToken'] ?? null;
    } while ($pageToken);

    // Step 4: batch statistics + thumbnails via videos.list (50 ids per call)
    $statsById = [];
    foreach (array_chunk($videos, 50) as $batch) {
        $ids = implode(',', array_column($batch, 'videoId'));
        $videosUrl = 'https://www.googleapis.com/youtube/v3/videos?' . http_build_query([
            'part' => 'statistics,snippet,contentDetails',
            'id' => $ids,
            'key' => $apiKey,
        ]);
        $videosData = api_get($videosUrl);
        foreach ($videosData['items'] ?? [] as $item) {
            $statsById[$item['id']] = $item;
        }
    }

    $deleteStmt->execute(['ref' => $ref]);
    foreach ($videos as $video) {
        $stats = $statsById[$video['videoId']]['statistics'] ?? [];
        $thumbnail = $statsById[$video['videoId']]['snippet']['thumbnails']['high']['url']
            ?? $statsById[$video['videoId']]['snippet']['thumbnails']['default']['url']
            ?? null;

        $insertStmt->execute([
            'channel_ref' => $ref,
            'video_id' => $video['videoId'],
            'title' => $video['title'],
            'view_count' => $stats['viewCount'] ?? null,
            'published_at' => date('Y-m-d H:i:s', strtotime($video['publishedAt'])),
            'thumbnail_url' => $thumbnail,
        ]);
    }

    $totalVideos += count($videos);
    echo "{$ref} ({$channel['title']}): " . count($videos) . " videos\n";

    unset($videos, $statsById);
    gc_collect_cycles();
}

echo "\ntotal videos stored: $totalVideos\n";
echo "failed channels: " . count($failedChannels) . "\n";
foreach ($failedChannels as $ref) {
    echo "  - $ref\n";
}
