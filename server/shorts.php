<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_shorts_table($pdo);

    if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $id = (int) ($input['id'] ?? 0);

        if ($id <= 0) {
            http_response_code(422);
            echo json_encode(['error' => 'id is required']);
            exit;
        }

        $content = $input['content'] ?? null;
        $status = trim((string) $content) === '' ? 'pending' : 'content added';

        $stmt = $pdo->prepare('UPDATE shorts SET content = :content, status = :status WHERE id = :id');
        $stmt->execute(['content' => $content, 'status' => $status, 'id' => $id]);

        if ($stmt->rowCount() === 0) {
            $exists = $pdo->prepare('SELECT 1 FROM shorts WHERE id = :id');
            $exists->execute(['id' => $id]);
            if (!$exists->fetchColumn()) {
                http_response_code(404);
                echo json_encode(['error' => 'Short not found']);
                exit;
            }
        }

        echo json_encode(['id' => $id, 'content' => $content, 'status' => $status]);
        exit;
    }

    $stmt = $pdo->query('SELECT id, lagna, date, status, content, created_at FROM shorts ORDER BY id');
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('shorts request failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to process request']);
}
