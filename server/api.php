<?php

declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/shared/http.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$action = $_GET['a'] ?? '';
if (!is_string($action) || $action === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Tham số a phải là tên action.'], JSON_UNESCAPED_UNICODE);
    return;
}

$features = ['auth', 'jobs', 'favorites', 'applications', 'cv', 'ai', 'chat', 'admin', 'reviews'];
foreach ($features as $feature) {
    $routes = require __DIR__ . "/features/$feature/routes.php";
    if (!array_key_exists($action, $routes)) {
        continue;
    }

    $handler = $routes[$action];
    if ($handler === null) {
        http_response_code(501);
        echo json_encode(['error' => 'Action đang chờ triển khai.'], JSON_UNESCAPED_UNICODE);
        return;
    }

    try {
        $handler();
    } catch (Throwable $error) {
        error_log((string) $error);
        respond(500, ['error' => 'Máy chủ không thể xử lý yêu cầu.']);
    }
    return;
}

http_response_code(404);
echo json_encode(['error' => 'Không tìm thấy action.'], JSON_UNESCAPED_UNICODE);
