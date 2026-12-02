<?php

declare(strict_types=1);

function open_auth_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }

    session_name('JOBLINK_SESSION');
    if (!session_start([
        'use_strict_mode' => 1,
        'use_only_cookies' => 1,
        'cookie_httponly' => true,
        'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'cookie_samesite' => 'Lax',
    ])) {
        throw new RuntimeException('Could not open JobLink session.');
    }
}

function start_account_session(int $user_id): void
{
    open_auth_session();
    $cookie_id = $_COOKIE[session_name()] ?? null;
    // Phiên mới đã có ID riêng, đổi ID lần nữa sẽ gửi hai cookie trùng tên.
    if ($cookie_id === session_id() && !session_regenerate_id(true)) {
        throw new RuntimeException('Could not renew JobLink session.');
    }
    $_SESSION = ['user_id' => $user_id];
}

function clear_auth_session(): void
{
    $_SESSION = [];
    $cookie = session_get_cookie_params();
    setcookie(session_name(), '', [
        'expires' => 1,
        'path' => $cookie['path'],
        'domain' => $cookie['domain'],
        'secure' => $cookie['secure'],
        'httponly' => $cookie['httponly'],
        'samesite' => $cookie['samesite'],
    ]);
    session_destroy();
}

function account_profile(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'username' => $row['username'],
        'role' => $row['role'],
        'lang' => $row['lang'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'face_registered' => (bool) ($row['face_registered'] ?? isset($row['face'])),
    ];
}

function need(string ...$roles): ?array
{
    open_auth_session();
    if (!isset($_SESSION['user_id'])) {
        respond(401, ['error' => 'Bạn cần đăng nhập.']);
        return null;
    }

    $query = db()->prepare(
        'SELECT id, username, role, lang, email, phone, face IS NOT NULL AS face_registered, locked
         FROM users WHERE id = ?'
    );
    $query->execute([$_SESSION['user_id']]);
    $user = $query->fetch(PDO::FETCH_ASSOC);
    if (!$user || (int) $user['locked'] === 1) {
        clear_auth_session();
        respond(401, ['error' => 'Phiên đăng nhập không còn hiệu lực.']);
        return null;
    }

    if ($roles !== [] && !in_array($user['role'], $roles, true)) {
        respond(403, ['error' => 'Bạn không có quyền thực hiện thao tác này.']);
        return null;
    }

    return account_profile($user);
}
