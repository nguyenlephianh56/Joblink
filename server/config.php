<?php

declare(strict_types=1);

function db(): PDO
{
    static $connection;
    if ($connection === null) {
        $host = getenv('JOBLINK_DB_HOST') ?: '127.0.0.1';
        $name = getenv('JOBLINK_DB_NAME') ?: 'joblink';
        $user = getenv('JOBLINK_DB_USER') ?: 'root';
        $password = getenv('JOBLINK_DB_PASSWORD');
        $connection = new PDO(
            "mysql:host=$host;dbname=$name;charset=utf8mb4",
            $user,
            $password === false ? '' : $password,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
        );
    }

    return $connection;
}

function socket_secret(): ?string
{
    $secret = getenv('JOBLINK_SOCKET_SECRET');
    return is_string($secret) && strlen($secret) >= 32 ? $secret : null;
}

function gemini_settings(): array
{
    $port = filter_var(getenv('JOBLINK_GEMINI_LOCAL_PORT'), FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 1, 'max_range' => 65535],
    ]);

    return [
        'key' => getenv('JOBLINK_GEMINI_KEY') ?: getenv('GEMINI_API_KEY') ?: getenv('GEMINI_KEY'),
        'model' => getenv('JOBLINK_GEMINI_MODEL') ?: 'gemini-3.8-flash',
        'url' => $port === false
            ? 'https://generativelanguage.googleapis.com/v1beta/interactions'
            : "http://127.0.0.1:$port/v1beta/interactions",
    ];
}
