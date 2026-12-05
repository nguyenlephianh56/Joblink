<?php

declare(strict_types=1);

function list_chat_users(): void
{
    if (!require_method('GET') || ($user = need('candidate', 'recruiter', 'admin')) === null) {
        return;
    }
    $secret = socket_secret();
    if ($secret === null) {
        respond(503, ['error' => 'Máy chủ chat chưa được cấu hình.']);
        return;
    }

    $query = db()->prepare('SELECT id, username, role, lang, pubkey FROM users WHERE role <> ? AND locked = 0 ORDER BY username');
    $query->execute([$user['role']]);
    $expires = time() + 300;
    $claim = $user['id'] . '.' . $expires;
    respond(200, [
        'users' => $query->fetchAll(PDO::FETCH_ASSOC),
        'socket_token' => $claim . '.' . hash_hmac('sha256', $claim, $secret),
        'socket_expires' => $expires,
    ]);
}

function chat_peer_available(int $id, string $role): bool
{
    $query = db()->prepare('SELECT 1 FROM users WHERE id = ? AND role <> ? AND locked = 0');
    $query->execute([$id, $role]);
    return $query->fetchColumn() !== false;
}

function list_chat_history(): void
{
    if (!require_method('GET') || ($user = need('candidate', 'recruiter', 'admin')) === null) {
        return;
    }
    $peer_id = request_id($_GET['user_id'] ?? null, 'user_id');
    if ($peer_id === null) {
        return;
    }
    if (!chat_peer_available($peer_id, $user['role'])) {
        respond(404, ['error' => 'Không tìm thấy người có thể chat.']);
        return;
    }

    $query = db()->prepare(
        'SELECT CAST(id AS CHAR) AS id, from_id, to_id, ts, recalled,
                (violation_number IS NOT NULL) AS masked,
                IF(from_id = ?, violation_number, NULL) AS violation_number,
                CASE WHEN recalled = 1 THEN NULL WHEN violation_number IS NOT NULL THEN \'****\' ELSE text END AS text,
                IF(recalled = 1 OR violation_number IS NOT NULL, NULL, sig) AS sig FROM messages
         WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY id'
    );
    $query->execute([$user['id'], $user['id'], $peer_id, $peer_id, $user['id']]);
    respond(200, ['messages' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

return [
    'users' => 'list_chat_users',
    'history' => 'list_chat_history',
];
