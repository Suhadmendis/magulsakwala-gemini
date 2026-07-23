<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_lagna_video_table($pdo);

    if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $reference = trim($input['reference'] ?? '');

        if ($reference === '') {
            http_response_code(400);
            echo json_encode(['error' => 'reference is required']);
            exit;
        }

        $fields = ['description', 'script', 'hashtags', 'thumbnail', 'audio_file_name', 'video_file_name', 'status'];
        $sets = [];
        $params = ['reference' => $reference];
        foreach ($fields as $field) {
            if (array_key_exists($field, $input)) {
                $sets[] = "{$field} = :{$field}";
                $params[$field] = $input[$field];
            }
        }

        if (empty($sets)) {
            http_response_code(400);
            echo json_encode(['error' => 'No fields to update']);
            exit;
        }

        $stmt = $pdo->prepare('UPDATE yt_lagna_video SET ' . implode(', ', $sets) . ' WHERE reference = :reference');
        $stmt->execute($params);

        if ($stmt->rowCount() === 0) {
            $exists = $pdo->prepare('SELECT 1 FROM yt_lagna_video WHERE reference = :reference');
            $exists->execute(['reference' => $reference]);
            if (!$exists->fetchColumn()) {
                http_response_code(404);
                echo json_encode(['error' => 'Video not found']);
                exit;
            }
        }

        $updatedAt = $pdo->prepare('SELECT updated_at FROM yt_lagna_video WHERE reference = :reference');
        $updatedAt->execute(['reference' => $reference]);

        echo json_encode(['reference' => $reference, 'updated_at' => $updatedAt->fetchColumn()]);
        exit;
    }

    $lagna = trim($_GET['lagna'] ?? '');

    if ($lagna !== '') {
        $stmt = $pdo->prepare('
            SELECT id, reference, topic_ref, title, lagna, description, script, hashtags, status, thumbnail,
                   audio_file_name, video_file_name, posted, created_at, updated_at
            FROM yt_lagna_video
            WHERE lagna = :lagna AND status != \'completed\'
            ORDER BY topic_ref ASC, created_at ASC
            LIMIT 1
        ');
        $stmt->execute(['lagna' => $lagna]);
    } else {
        $stmt = $pdo->query('
            SELECT id, reference, topic_ref, title, lagna, description, script, hashtags, status, thumbnail,
                   audio_file_name, video_file_name, posted, created_at, updated_at
            FROM yt_lagna_video
            WHERE status != \'completed\'
            ORDER BY topic_ref ASC, created_at ASC
        ');
    }

    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('lagna_videos request failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to process request']);
}
