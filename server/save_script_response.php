<?php
require __DIR__ . '/db.php';

send_cors_headers();
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];
$reference = trim($input['reference'] ?? '');
$model = trim($input['model'] ?? '');
$response = $input['response'] ?? null;

if ($reference === '' || $model === '' || $response === null) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing reference, model, or response']);
    exit;
}

$safeReference = preg_replace('/[^A-Za-z0-9_-]/', '_', $reference);
$safeModel = preg_replace('/[^A-Za-z0-9_.-]/', '_', $model);
$filename = "{$safeReference}__{$safeModel}__script_response.json";

$outputDir = __DIR__ . '/../src/features/generate-script/output';
if (!is_dir($outputDir)) {
    mkdir($outputDir, 0755, true);
}

try {
    file_put_contents(
        $outputDir . '/' . $filename,
        json_encode($response, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
    );

    echo json_encode(['filename' => $filename]);
} catch (Throwable $e) {
    error_log('save_script_response failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save script response']);
}
