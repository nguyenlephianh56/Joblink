<?php

declare(strict_types=1);

function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
}

function require_method(string ...$methods): bool
{
    if (in_array($_SERVER['REQUEST_METHOD'] ?? '', $methods, true)) {
        return true;
    }

    $allowed = implode(', ', $methods);
    header("Allow: $allowed");
    respond(405, ['error' => "API yêu cầu phương thức $allowed."]);
    return false;
}

function json_body(): ?array
{
    $content_type = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]));
    if ($content_type !== 'application/json') {
        respond(415, ['error' => 'Gửi dữ liệu với Content-Type application/json.']);
        return null;
    }

    $body = json_decode(file_get_contents('php://input'));
    if (!$body instanceof stdClass) {
        respond(400, ['error' => 'Dữ liệu JSON không hợp lệ.']);
        return null;
    }

    return (array) $body;
}

function request_id(mixed $value, string $field): ?int
{
    $id = false;
    if (is_int($value) || is_string($value)) {
        $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 4294967295]]);
    }

    if ($id === false) {
        respond(400, ['error' => "$field phải là mã số nguyên dương hợp lệ."]);
        return null;
    }

    return $id;
}
