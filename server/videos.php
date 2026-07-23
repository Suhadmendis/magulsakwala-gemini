<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_videos_table($pdo);
    ensure_persons_table($pdo);
    ensure_voice_settings_table($pdo);

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $reference = trim($input['reference'] ?? '');

        if ($reference === '') {
            $nextNumber = 1001;
            $maxRef = $pdo->query("
                SELECT reference FROM yt_videos
                WHERE reference REGEXP '^REF-[0-9]+$'
                ORDER BY CAST(SUBSTRING(reference, 5) AS UNSIGNED) DESC
                LIMIT 1
            ")->fetchColumn();
            if ($maxRef !== false) {
                $nextNumber = (int) substr($maxRef, 4) + 1;
            }
            $reference = 'REF-' . $nextNumber;
        }

        $stmt = $pdo->prepare('
            INSERT INTO yt_videos
                (reference, topic_ref, title, description, script, hook, intro, ending, comment_cta,
                 person_ref, youtube_account_ref, status, posted)
            VALUES
                (:reference, :topic_ref, :title, :description, :script, :hook, :intro, :ending, :comment_cta,
                 :person_ref, :youtube_account_ref, :status, :posted)
        ');
        $stmt->execute([
            'reference' => $reference,
            'topic_ref' => $input['topic_ref'] ?? null,
            'title' => $input['title'] ?? null,
            'description' => $input['description'] ?? null,
            'script' => $input['script'] ?? null,
            'hook' => $input['hook'] ?? null,
            'intro' => $input['intro'] ?? null,
            'ending' => $input['ending'] ?? null,
            'comment_cta' => $input['comment_cta'] ?? null,
            'person_ref' => $input['person_ref'] ?? null,
            'youtube_account_ref' => $input['youtube_account_ref'] ?? null,
            'status' => $input['status'] ?? 'pending',
            'posted' => !empty($input['posted']) ? 1 : 0,
        ]);

        http_response_code(201);
        echo json_encode(['id' => (int) $pdo->lastInsertId(), 'reference' => $reference]);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $reference = trim($input['reference'] ?? '');

        if ($reference === '') {
            http_response_code(400);
            echo json_encode(['error' => 'reference is required']);
            exit;
        }

        $stmt = $pdo->prepare('
            UPDATE yt_videos SET
                topic_ref = :topic_ref,
                title = :title,
                description = :description,
                script = :script,
                hook = :hook,
                intro = :intro,
                ending = :ending,
                comment_cta = :comment_cta,
                person_ref = :person_ref,
                youtube_account_ref = :youtube_account_ref,
                status = :status,
                posted = :posted
            WHERE reference = :reference
        ');
        $stmt->execute([
            'reference' => $reference,
            'topic_ref' => $input['topic_ref'] ?? null,
            'title' => $input['title'] ?? null,
            'description' => $input['description'] ?? null,
            'script' => $input['script'] ?? null,
            'hook' => $input['hook'] ?? null,
            'intro' => $input['intro'] ?? null,
            'ending' => $input['ending'] ?? null,
            'comment_cta' => $input['comment_cta'] ?? null,
            'person_ref' => $input['person_ref'] ?? null,
            'youtube_account_ref' => $input['youtube_account_ref'] ?? null,
            'status' => $input['status'] ?? 'pending',
            'posted' => !empty($input['posted']) ? 1 : 0,
        ]);

        if ($stmt->rowCount() === 0) {
            $exists = $pdo->prepare('SELECT 1 FROM yt_videos WHERE reference = :reference');
            $exists->execute(['reference' => $reference]);
            if (!$exists->fetchColumn()) {
                http_response_code(404);
                echo json_encode(['error' => 'Video not found']);
                exit;
            }
        }

        echo json_encode(['reference' => $reference]);
        exit;
    }

    $stmt = $pdo->query('
        SELECT v.id, v.reference, v.topic_ref, v.title, v.description, v.status, v.script,
               v.hook, v.intro, v.ending, v.comment_cta, v.person_ref, v.youtube_account_ref,
               v.thumbnail, v.audio_file_name, v.video_file_name, v.posted, v.created_at,
               p.name AS person_name, vs.voice, vs.style, vs.pace, vs.accent
        FROM yt_videos v
        LEFT JOIN yt_persons p ON p.reference = v.person_ref
        LEFT JOIN yt_voice_settings vs ON vs.reference = p.voice_settings
        ORDER BY v.created_at DESC
    ');
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('videos request failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to process request']);
}
