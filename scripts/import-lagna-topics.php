<?php
// One-time CLI import: expand topic.md (99 Sinhala question templates, all
// written for මේෂ ලග්නය) into 12 Lagna-substituted rows each, insert into
// yt_lagna_video. Run once by hand: php scripts/import-lagna-topics.php

require __DIR__ . '/../server/db.php';

const LAGNAS = [
    'මේෂ', 'වෘෂභ', 'මිථුන', 'කටක', 'සිංහ', 'කන්‍යා',
    'තුලා', 'වෘශ්චික', 'ධනු', 'මකර', 'කුම්භ', 'මීන',
];

$topicFile = __DIR__ . '/../topic.md';
$lines = file($topicFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
if ($lines === false) {
    fwrite(STDERR, "Could not read $topicFile\n");
    exit(1);
}

$pdo = db_connect();
ensure_lagna_video_table($pdo);

$topicCount = 0;
foreach ($lines as $line) {
    if (trim($line) !== '') {
        $topicCount++;
    }
}
$expectedRows = $topicCount * count(LAGNAS);

$existingRows = (int) $pdo->query('SELECT COUNT(*) FROM yt_lagna_video')->fetchColumn();
if ($existingRows >= $expectedRows && !in_array('--force', $argv, true)) {
    fwrite(STDERR, "yt_lagna_video already has {$existingRows} rows - looks like this script already ran. Run again anyway? Pass --force to proceed.\n");
    exit(1);
}

$stmt = $pdo->prepare('
    INSERT INTO yt_lagna_video (reference, topic_ref, unique_id, title, lagna, status, posted)
    VALUES (:reference, :topic_ref, :unique_id, :title, :lagna, :status, :posted)
');

$nextNumber = 1001;
$maxRef = $pdo->query("
    SELECT reference FROM yt_lagna_video
    WHERE reference REGEXP '^LAGNA-[0-9]+$'
    ORDER BY CAST(SUBSTRING(reference, 7) AS UNSIGNED) DESC
    LIMIT 1
")->fetchColumn();
if ($maxRef !== false) {
    $nextNumber = (int) substr($maxRef, 6) + 1;
}

$inserted = 0;

foreach ($lines as $lineIndex => $line) {
    $template = trim($line);
    if ($template === '') {
        continue;
    }

    $topicRef = 'TOPIC-' . str_pad((string) ($lineIndex + 1), 2, '0', STR_PAD_LEFT);
    $uniqueId = bin2hex(random_bytes(8));

    foreach (LAGNAS as $lagna) {
        $title = str_replace('මේෂ', $lagna, $template);
        $reference = 'LAGNA-' . $nextNumber;
        $nextNumber++;

        $stmt->execute([
            'reference' => $reference,
            'topic_ref' => $topicRef,
            'unique_id' => $uniqueId,
            'title' => $title,
            'lagna' => $lagna,
            'status' => 'draft',
            'posted' => 0,
        ]);
        $inserted++;
    }
}

echo "Inserted {$inserted} rows into yt_lagna_video.\n";
