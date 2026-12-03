<?php

declare(strict_types=1);

require_once __DIR__ . '/session.php';
require_once __DIR__ . '/accounts.php';
require_once __DIR__ . '/avatar.php';

return [
    'register' => 'register_account',
    'login' => static fn () => authenticate('password'),
    'face_login' => static fn () => authenticate('face'),
    'me' => 'current_account',
    'update_profile' => 'update_account_profile',
    'avatar' => 'account_avatar',
    'enroll_face' => 'enroll_account_face',
    'logout' => 'logout_account',
    'set_key' => 'set_chat_public_key',
];
