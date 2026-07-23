<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();

    $lagna = trim($_GET['lagna'] ?? '');
    if ($lagna === '') {
        http_response_code(422);
        echo json_encode(['error' => 'lagna is required']);
        exit;
    }

    $stmt = $pdo->prepare('SELECT house, sign FROM lagna_mapping WHERE lagna = :lagna ORDER BY house');
    $stmt->execute(['lagna' => $lagna]);
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('lagna_mapping fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load lagna mapping']);
}
