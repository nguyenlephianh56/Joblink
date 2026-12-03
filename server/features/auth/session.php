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

function account_birth_details(mixed $value): ?array
{
    if (!is_string($value) || !preg_match('/\A[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}\z/', $value)) {
        return null;
    }

    $timezone = new DateTimeZone('Asia/Ho_Chi_Minh');
    $today = new DateTimeImmutable('today', $timezone);
    $birth = DateTimeImmutable::createFromFormat('!Y-m-d', $value, $timezone);
    if ($birth === false || $birth->format('Y-m-d') !== $value || $birth > $today) {
        return null;
    }

    return ['birth_date' => $value, 'age' => $birth->diff($today)->y];
}

function account_profile(array $row): array
{
    $birth = account_birth_details($row['birth_date'] ?? null);
    return [
        'id' => (int) $row['id'],
        'username' => $row['username'],
        'full_name' => $row['full_name'] ?? null,
        'birth_date' => $birth['birth_date'] ?? null,
        'age' => $birth['age'] ?? null,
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
        'SELECT id, username, full_name, birth_date, role, lang, email, phone, face IS NOT NULL AS face_registered, locked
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
