<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_short_topics_table($pdo);

    if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $id = (int) ($input['id'] ?? 0);
        $status = trim($input['status'] ?? '');

        if ($id <= 0 || $status === '') {
            http_response_code(422);
            echo json_encode(['error' => 'id and status are required']);
            exit;
        }

        $stmt = $pdo->prepare('UPDATE short_topics SET status = :status WHERE id = :id');
        $stmt->execute(['status' => $status, 'id' => $id]);

        echo json_encode(['id' => $id, 'status' => $status]);
        exit;
    }

    $stmt = $pdo->query("SELECT * FROM short_topics WHERE status = 'pending' ORDER BY id ASC LIMIT 1");
    $row = $stmt->fetch();

    echo json_encode($row ?: null);
} catch (Throwable $e) {
    error_log('short_topics request failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to process request']);
}
