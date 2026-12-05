<?php

declare(strict_types=1);

function auth_username(array $body): string
{
    return is_string($body['username'] ?? null) ? trim($body['username']) : '';
}

function valid_face_vector(mixed $value): bool
{
    if (!is_array($value) || count($value) !== 128) {
        return false;
    }

    foreach ($value as $component) {
        if ((!is_int($component) && !is_float($component)) || !is_finite((float) $component)) {
            return false;
        }
    }

    return true;
}

function valid_bcrypt_password(mixed $password): bool
{
    return is_string($password) && strlen($password) <= 72 && !str_contains($password, "\0");
}

function account_full_name(mixed $value): ?string
{
    $name = is_string($value) ? trim($value) : '';
    return $name !== '' && mb_strlen($name, 'UTF-8') <= 100 ? $name : null;
}

function account_email(mixed $value): ?string
{
    $email = is_string($value) ? trim($value) : '';
    return strlen($email) <= 254 && filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : null;
}

function account_phone(mixed $value): ?string
{
    $phone = is_string($value) ? preg_replace('/[ ().-]/', '', trim($value)) : '';
    return preg_match('/\A\+?[0-9]{8,15}\z/', $phone) ? $phone : null;
}

function editable_profile_fields(array $body): ?array
{
    $validators = [
        'full_name' => 'account_full_name',
        'birth_date' => static fn (mixed $value): ?string => account_birth_details($value)['birth_date'] ?? null,
        'email' => 'account_email',
        'phone' => 'account_phone',
    ];
    $fields = [];
    foreach ($validators as $name => $validate) {
        if (!array_key_exists($name, $body)) {
            continue;
        }
        $value = $validate($body[$name]);
        if ($value === null) {
            return null;
        }
        $fields[$name] = $value;
    }

    return $fields;
}

function registration_details(array $body): ?array
{
    $username = auth_username($body);
    $profile = editable_profile_fields($body);
    $password = $body['password'] ?? null;
    $role = $body['role'] ?? null;
    $lang = $body['lang'] ?? 'vi';
    if ($username === '' || mb_strlen($username, 'UTF-8') > 50 ||
        $profile === null || count($profile) !== 4 ||
        !valid_bcrypt_password($password) || mb_strlen($password, 'UTF-8') < 6 ||
        !in_array($role, ['candidate', 'recruiter'], true) ||
        !in_array($lang, ['vi', 'en', 'ja', 'ko'], true) || array_key_exists('face', $body)) {
        return null;
    }

    return $profile + [
        'username' => $username,
        'password' => $password,
        'role' => $role,
        'lang' => $lang,
    ];
}

function insert_account(array $details): array
{
    $db = db();
    $insert = $db->prepare(
        'INSERT INTO users (username, full_name, birth_date, pass, role, lang, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $insert->execute([
        $details['username'],
        $details['full_name'],
        $details['birth_date'],
        password_hash($details['password'], PASSWORD_BCRYPT),
        $details['role'],
        $details['lang'],
        $details['email'],
        $details['phone'],
    ]);

    return account_profile(['id' => $db->lastInsertId()] + $details);
}

function register_account(): void
{
    if (!require_method('POST') || ($body = json_body()) === null) {
        return;
    }

    $details = registration_details($body);
    if ($details === null) {
        respond(400, ['error' => 'Kiểm tra họ tên, ngày sinh, tên đăng nhập, mật khẩu, email, số điện thoại và vai trò. Đăng ký khuôn mặt trong Hồ sơ sau khi đăng nhập.']);
        return;
    }

    try {
        $user = insert_account($details);
    } catch (PDOException $error) {
        if ((int) ($error->errorInfo[1] ?? 0) !== 1062) {
            throw $error;
        }

        respond(409, ['error' => 'Tên đăng nhập đã được sử dụng.']);
        return;
    }

    respond(201, ['user' => $user]);
}

function matches_face(array $provided, ?string $stored): bool
{
    $enrolled = $stored === null ? null : json_decode($stored);
    if (!valid_face_vector($enrolled)) {
        return false;
    }

    $distance_squared = 0.0;
    foreach ($provided as $index => $component) {
        $difference = (float) $component - (float) $enrolled[$index];
        $distance_squared += $difference * $difference;
    }

    return $distance_squared < 0.25;
}

function log_login(PDO $db, string $username, string $method, bool $success): void
{
    $log = $db->prepare('INSERT INTO login_logs (username, method, ok, ip) VALUES (?, ?, ?, ?)');
    $log->execute([
        mb_substr($username, 0, 255, 'UTF-8'),
        $method,
        (int) $success,
        $_SERVER['REMOTE_ADDR'] ?? '',
    ]);
}

function login_credential(array $body, string $method): string|array|null
{
    $credential = $body[$method] ?? null;
    if ($method === 'face') {
        return valid_face_vector($credential) ? $credential : null;
    }

    return valid_bcrypt_password($credential) ? $credential : null;
}

function record_failed_login(PDO $db, array $user): bool
{
    $fails = $user['locked_until'] === null ? (int) $user['fails'] + 1 : 1;
    $update = $db->prepare(
        'UPDATE users SET fails = ?, locked_until = IF(? >= 5, CURRENT_TIMESTAMP + INTERVAL 5 MINUTE, NULL)
         WHERE id = ?'
    );
    $update->execute([$fails, $fails, $user['id']]);

    return $fails >= 5;
}

function verify_login_attempt(PDO $db, string $username, string $method, string|array $credential): array
{
    $query = $db->prepare(
        'SELECT id, username, full_name, birth_date, pass, role, lang, email, phone, face, fails, locked_until, locked,
                locked_until > CURRENT_TIMESTAMP AS temporarily_locked
         FROM users WHERE username = ? FOR UPDATE'
    );
    $query->execute([$username]);
    $user = $query->fetch(PDO::FETCH_ASSOC);
    $locked = $user && ((int) $user['locked'] === 1 || (int) $user['temporarily_locked'] === 1);

    // Dùng hash giả để giảm chênh lệch thời gian khi tên đăng nhập không tồn tại.
    $fallback_hash = '$2y$10$w5LQepjjn1wlWZ1M0qmDGOwFipj.XiI273yr5b3X4r678iN2b93uK';
    $matches = $method === 'password'
        ? password_verify($credential, $user['pass'] ?? $fallback_hash)
        : matches_face($credential, $user['face'] ?? null);
    if (!$user || $locked) {
        return ['user' => null, 'locked' => $locked];
    }
    if (!$matches) {
        return ['user' => null, 'locked' => record_failed_login($db, $user)];
    }

    $reset = $db->prepare('UPDATE users SET fails = 0, locked_until = NULL WHERE id = ?');
    $reset->execute([$user['id']]);
    return ['user' => account_profile($user), 'locked' => false];
}

function check_login(string $username, string $method, string|array $credential): array
{
    $db = db();
    $db->beginTransaction();
    try {
        $result = verify_login_attempt($db, $username, $method, $credential);
        log_login($db, $username, $method, $result['user'] !== null);
        $db->commit();
        return $result;
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}

function authenticate(string $method): void
{
    if (!require_method('POST') || ($body = json_body()) === null) {
        return;
    }

    $username = auth_username($body);
    $credential = login_credential($body, $method);
    if ($username === '' || mb_strlen($username, 'UTF-8') > 50 || $credential === null) {
        log_login(db(), $username, $method, false);
        respond(400, ['error' => 'Thông tin đăng nhập không hợp lệ.']);
        return;
    }

    $result = check_login($username, $method, $credential);
    $user = $result['user'];
    if ($user === null) {
        $locked = $result['locked'];
        respond($locked ? 423 : 401, [
            'error' => $locked ? 'Tài khoản đang bị khóa.' : 'Thông tin đăng nhập không đúng.',
        ]);
        return;
    }

    start_account_session($user['id']);
    respond(200, ['user' => $user]);
}

function current_account(): void
{
    if (!require_method('GET')) {
        return;
    }

    $user = need();
    if ($user !== null) {
        respond(200, ['user' => $user]);
    }
}

function update_account_profile(): void
{
    if (!require_method('POST') || ($user = need()) === null || ($body = json_body()) === null) {
        return;
    }
    $fields = editable_profile_fields($body);
    if (!$fields) {
        respond(400, ['error' => 'Kiểm tra họ và tên, ngày sinh, email và số điện thoại.']);
        return;
    }
    $update = db()->prepare(
        'UPDATE users SET full_name = COALESCE(?, full_name), birth_date = COALESCE(?, birth_date),
         email = COALESCE(?, email), phone = COALESCE(?, phone) WHERE id = ? AND locked = 0'
    );
    $update->execute([
        $fields['full_name'] ?? null, $fields['birth_date'] ?? null,
        $fields['email'] ?? null, $fields['phone'] ?? null, $user['id'],
    ]);
    $updated = need();
    if ($updated !== null) {
        respond(200, ['user' => $updated]);
    }
}

function enroll_account_face(): void
{
    if (!require_method('POST') || ($user = need()) === null || ($body = json_body()) === null) {
        return;
    }

    $face = $body['face'] ?? null;
    if (!valid_face_vector($face)) {
        respond(400, ['error' => 'Mẫu khuôn mặt phải gồm 128 số hữu hạn.']);
        return;
    }

    $update = db()->prepare('UPDATE users SET face = ? WHERE id = ? AND face IS NULL AND locked = 0');
    $update->execute([json_encode($face, JSON_THROW_ON_ERROR), $user['id']]);
    if ($update->rowCount() === 0) {
        respond(409, ['error' => 'Không thể đăng ký khuôn mặt cho tài khoản này.']);
        return;
    }

    respond(200, ['face_registered' => true]);
}

function logout_account(): void
{
    if (!require_method('POST') || json_body() === null) {
        return;
    }

    open_auth_session();
    clear_auth_session();
    respond(200, ['ok' => true]);
}

function valid_chat_public_key(mixed $pubkey): bool
{
    if (!is_string($pubkey) || !preg_match('/^[A-Za-z0-9_-]{1,256}$/D', $pubkey)) {
        return false;
    }
    $der = base64_decode(strtr($pubkey, '-_', '+/'), true);
    if ($der === false || rtrim(strtr(base64_encode($der), '+/', '-_'), '=') !== $pubkey) {
        return false;
    }

    $pem = "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
    $key = openssl_pkey_get_public($pem);
    $details = $key === false ? false : openssl_pkey_get_details($key);

    return $details !== false && $details['type'] === OPENSSL_KEYTYPE_EC &&
        ($details['ec']['curve_name'] ?? '') === 'prime256v1' && trim($details['key']) === trim($pem);
}

function set_chat_public_key(): void
{
    if (!require_method('POST') || ($user = need('candidate', 'recruiter', 'admin')) === null || ($body = json_body()) === null) {
        return;
    }
    $pubkey = $body['pubkey'] ?? null;
    if (!valid_chat_public_key($pubkey)) {
        respond(400, ['error' => 'Gửi khóa công khai ECDSA P-256 ở định dạng SPKI base64url.']);
        return;
    }

    $update = db()->prepare('UPDATE users SET pubkey = ? WHERE id = ?');
    $update->execute([$pubkey, $user['id']]);
    respond(200, ['ok' => true]);
}
