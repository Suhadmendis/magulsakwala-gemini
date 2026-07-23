<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_topics_table($pdo);

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        $rows = array_is_list($input ?? []) ? $input : [$input];

        $allowedKeys = [
            'topic', 'period', 'planet', 'rashi', 'house', 'placement_type',
            'nakshatra', 'ascendant', 'duration_minutes', 'target_audience',
            'notes', 'search_keyword', 'status',
            // accepted but ignored: reference is auto-generated, language no longer stored
            'reference', 'language',
        ];

        $optionalStringFields = ['period', 'planet', 'rashi', 'placement_type', 'nakshatra', 'ascendant', 'target_audience', 'notes', 'search_keyword'];

        foreach ($rows as $index => $row) {
            $unknown = array_diff(array_keys($row), $allowedKeys);
            if (!empty($unknown)) {
                http_response_code(422);
                echo json_encode(['error' => "row $index has unknown key(s): " . implode(', ', $unknown)]);
                exit;
            }

            $topic = trim($row['topic'] ?? '');
            if ($topic === '') {
                http_response_code(422);
                echo json_encode(['error' => "row $index: topic is required"]);
                exit;
            }

            if (!isset($row['duration_minutes']) || trim((string) $row['duration_minutes']) === '') {
                http_response_code(422);
                echo json_encode(['error' => "row $index: duration_minutes is required"]);
                exit;
            }
            if (!ctype_digit((string) $row['duration_minutes']) || (int) $row['duration_minutes'] <= 0) {
                http_response_code(422);
                echo json_encode(['error' => "row $index: duration_minutes must be a positive integer"]);
                exit;
            }

            if (isset($row['house']) && $row['house'] !== '' && $row['house'] !== null) {
                if (!ctype_digit((string) $row['house'])) {
                    http_response_code(422);
                    echo json_encode(['error' => "row $index: house must be an integer"]);
                    exit;
                }
            }

            foreach ($optionalStringFields as $field) {
                if (isset($row[$field]) && !is_string($row[$field]) && !is_numeric($row[$field])) {
                    http_response_code(422);
                    echo json_encode(['error' => "row $index: $field must be text"]);
                    exit;
                }
            }
        }

        $nextNumber = 1001;
        $maxRef = $pdo->query("
            SELECT reference FROM yt_topics
            WHERE reference REGEXP '^TOPIC-[0-9]+$'
            ORDER BY CAST(SUBSTRING(reference, 7) AS UNSIGNED) DESC
            LIMIT 1
        ")->fetchColumn();
        if ($maxRef !== false) {
            $nextNumber = (int) substr($maxRef, 6) + 1;
        }

        $stmt = $pdo->prepare('
            INSERT INTO yt_topics
                (reference, topic, period, planet, rashi, status, house, placement_type,
                 nakshatra, ascendant, duration_minutes, target_audience, notes, search_keyword)
            VALUES
                (:reference, :topic, :period, :planet, :rashi, :status, :house, :placement_type,
                 :nakshatra, :ascendant, :duration_minutes, :target_audience, :notes, :search_keyword)
        ');

        $inserted = [];
        foreach ($rows as $row) {
            $reference = 'TOPIC-' . $nextNumber;
            $nextNumber++;

            $stmt->execute([
                'reference' => $reference,
                'topic' => trim($row['topic']),
                'period' => $row['period'] ?? null,
                'planet' => $row['planet'] ?? null,
                'rashi' => $row['rashi'] ?? null,
                'status' => $row['status'] ?? 'pending',
                'house' => $row['house'] ?? null,
                'placement_type' => $row['placement_type'] ?? null,
                'nakshatra' => $row['nakshatra'] ?? null,
                'ascendant' => $row['ascendant'] ?? null,
                'duration_minutes' => $row['duration_minutes'],
                'target_audience' => $row['target_audience'] ?? null,
                'notes' => $row['notes'] ?? null,
                'search_keyword' => $row['search_keyword'] ?? null,
            ]);
            $inserted[] = $reference;
        }

        http_response_code(201);
        echo json_encode(['inserted' => $inserted]);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $reference = trim($input['reference'] ?? '');
        $status = trim($input['status'] ?? '');

        if ($reference === '' || $status === '') {
            http_response_code(422);
            echo json_encode(['error' => 'reference and status are required']);
            exit;
        }

        $stmt = $pdo->prepare('UPDATE yt_topics SET status = :status WHERE reference = :reference');
        $stmt->execute(['status' => $status, 'reference' => $reference]);

        echo json_encode(['reference' => $reference, 'status' => $status]);
        exit;
    }

    $status = trim($_GET['status'] ?? '');

    if ($status !== '') {
        $stmt = $pdo->prepare('SELECT * FROM yt_topics WHERE status = :status ORDER BY created_at DESC');
        $stmt->execute(['status' => $status]);
    } else {
        $stmt = $pdo->query('SELECT * FROM yt_topics ORDER BY created_at DESC');
    }

    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('topics request failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to process request']);
}
