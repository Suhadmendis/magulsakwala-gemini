<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

try {
    $pdo = db_connect();

    $date = trim($_GET['date'] ?? '');
    if ($date === '') {
        http_response_code(422);
        echo json_encode(['error' => 'date is required']);
        exit;
    }

    $stmt = $pdo->prepare('
        SELECT id, date, time, planet, longitude, rashi, degree_in_sign, nakshatra, pada
        FROM transit
        WHERE date = :date
        ORDER BY FIELD(planet, \'Sun\',\'Moon\',\'Mercury\',\'Venus\',\'Mars\',\'Jupiter\',\'Saturn\',\'Rahu\',\'Ketu\'), id
    ');
    $stmt->execute(['date' => $date]);
    echo json_encode($stmt->fetchAll());
} catch (Throwable $e) {
    error_log('transit fetch failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load transit']);
}
