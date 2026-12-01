<?php

declare(strict_types=1);

require_once __DIR__ . '/session.php';
require_once __DIR__ . '/accounts.php';

return [
    'register' => 'register_account',
    'login' => static fn () => authenticate('password'),
    'face_login' => static fn () => authenticate('face'),
    'me' => 'current_account',
    'logout' => 'logout_account',
    'set_key' => 'set_chat_public_key',
];
