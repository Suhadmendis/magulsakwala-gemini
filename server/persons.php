<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();
    ensure_persons_table($pdo);
    ensure_voice_settings_table($pdo);

    $stmt = $pdo->query('
        SELECT p.id, p.reference, p.name, v.voice, v.style, v.pace, v.accent
        FROM yt_persons p
        JOIN yt_voice_settings v ON v.reference = p.voice_settings
        ORDER BY p.id
    ');
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('persons fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load persons']);
}
