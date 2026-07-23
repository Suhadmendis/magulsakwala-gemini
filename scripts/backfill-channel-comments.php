<?php
ini_set('memory_limit', '512M');

// Fetches top-level comment threads for every row in yt_channel_videos and stores them in
// yt_channel_video_comments. Uses commentThreads.list, paginated (API caps maxResults at 100
// regardless of what's requested). Skips videos with comments disabled.
//
// Usage:
//   php scripts/backfill-channel-comments.php              # all videos in yt_channel_videos
//   php scripts/backfill-channel-comments.php VIDEO_ID      # just one video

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

function api_get(string $url): array {
    $response = @file_get_contents($url);
    $data = $response ? json_decode($response, true) : null;
    return [$data, $data['error'] ?? null];
}

$apiKey = load_env_var('VITE_YOUTUBE_API_KEY');
if (!$apiKey) {
    fwrite(STDERR, "VITE_YOUTUBE_API_KEY not found in .env\n");
    exit(1);
}

$pdo = local_db_connect();
ensure_channel_videos_table($pdo);
ensure_channel_video_comments_table($pdo);

$onlyVideoId = $argv[1] ?? null;
if ($onlyVideoId) {
    $stmt = $pdo->prepare('SELECT video_id, title FROM yt_channel_videos WHERE video_id = :video_id');
    $stmt->execute(['video_id' => $onlyVideoId]);
    $videos = $stmt->fetchAll();
} else {
    $videos = $pdo->query('SELECT video_id, title FROM yt_channel_videos')->fetchAll();
}

$deleteStmt = $pdo->prepare('DELETE FROM yt_channel_video_comments WHERE video_id = :video_id');
$insertStmt = $pdo->prepare('
    INSERT INTO yt_channel_video_comments
        (video_id, comment_id, author_name, text, like_count, reply_count, published_at)
    VALUES
        (:video_id, :comment_id, :author_name, :text, :like_count, :reply_count, :published_at)
');

$totalComments = 0;
$disabledVideos = [];
$failedVideos = [];

foreach ($videos as $video) {
    $videoId = $video['video_id'];
    $comments = [];
    $pageToken = null;
    $page = 0;

    echo "==> {$videoId} ({$video['title']})\n";
    flush();

    do {
        $page++;
        $params = [
            'part' => 'snippet',
            'videoId' => $videoId,
            'maxResults' => 100,
            'key' => $apiKey,
        ];
        if ($pageToken) {
            $params['pageToken'] = $pageToken;
        }
        $url = 'https://www.googleapis.com/youtube/v3/commentThreads?' . http_build_query($params);

        echo "  requesting page {$page}...\n";
        flush();

        [$data, $error] = api_get($url);

        if ($error) {
            if (($error['errors'][0]['reason'] ?? '') === 'commentsDisabled') {
                echo "  comments disabled, skipping\n";
                $disabledVideos[] = $videoId;
            } else {
                echo "  request failed: " . ($error['message'] ?? 'unknown error') . "\n";
                $failedVideos[] = $videoId;
            }
            $comments = null;
            break;
        }

        $received = count($data['items'] ?? []);
        echo "  got response: {$received} comments on this page\n";
        flush();

        foreach ($data['items'] ?? [] as $item) {
            $top = $item['snippet']['topLevelComment']['snippet'];
            $comments[] = [
                'comment_id' => $item['snippet']['topLevelComment']['id'],
                'author_name' => $top['authorDisplayName'] ?? null,
                'text' => $top['textDisplay'] ?? null,
                'like_count' => $top['likeCount'] ?? 0,
                'reply_count' => $item['snippet']['totalReplyCount'] ?? 0,
                'published_at' => date('Y-m-d H:i:s', strtotime($top['publishedAt'])),
            ];
        }

        $pageToken = $data['nextPageToken'] ?? null;
    } while ($pageToken);

    if ($comments === null) {
        continue;
    }

    $deleteStmt->execute(['video_id' => $videoId]);

    $inserted = 0;
    foreach ($comments as $comment) {
        $insertStmt->execute([
            'video_id' => $videoId,
            'comment_id' => $comment['comment_id'],
            'author_name' => $comment['author_name'],
            'text' => $comment['text'],
            'like_count' => $comment['like_count'],
            'reply_count' => $comment['reply_count'],
            'published_at' => $comment['published_at'],
        ]);
        $inserted++;
        echo "  inserting {$inserted}/" . count($comments) . " — {$comment['comment_id']} by " . ($comment['author_name'] ?? 'unknown') . "\n";
        flush();
    }

    $totalComments += count($comments);
    echo "{$videoId}: " . count($comments) . " comments stored\n\n";
    flush();

    unset($comments);
    gc_collect_cycles();
}

echo "\ntotal comments stored: $totalComments\n";
echo "comments disabled: " . count($disabledVideos) . "\n";
echo "failed: " . count($failedVideos) . "\n";
foreach ($failedVideos as $videoId) {
    echo "  - $videoId\n";
}
