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
