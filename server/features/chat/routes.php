<?php

declare(strict_types=1);

function chat_peer_role(string $role): string
{
    return $role === 'candidate' ? 'recruiter' : 'candidate';
}

function list_chat_users(): void
{
    if (!require_method('GET') || ($user = need('candidate', 'recruiter')) === null) {
        return;
    }
    $secret = socket_secret();
    if ($secret === null) {
        respond(503, ['error' => 'Máy chủ chat chưa được cấu hình.']);
        return;
    }

    $query = db()->prepare('SELECT id, username, role, lang, pubkey FROM users WHERE role = ? AND locked = 0 ORDER BY username');
    $query->execute([chat_peer_role($user['role'])]);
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
    $query = db()->prepare('SELECT 1 FROM users WHERE id = ? AND role = ? AND locked = 0');
    $query->execute([$id, chat_peer_role($role)]);
    return $query->fetchColumn() !== false;
}

function list_chat_history(): void
{
    if (!require_method('GET') || ($user = need('candidate', 'recruiter')) === null) {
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
        'SELECT CAST(id AS CHAR) AS id, from_id, to_id, text, ts, sig FROM messages
         WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY id'
    );
    $query->execute([$user['id'], $peer_id, $peer_id, $user['id']]);
    respond(200, ['messages' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

return [
    'users' => 'list_chat_users',
    'history' => 'list_chat_history',
];
