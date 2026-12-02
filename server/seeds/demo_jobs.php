<?php

declare(strict_types=1);

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once dirname(__DIR__) . '/config.php';

function demo_recruiter(PDO $db): array
{
    $username = 'joblink_demo_recruiter';
    $email = 'joblink-demo@example.invalid';
    $query = $db->prepare('SELECT id, email, role FROM users WHERE username = ? FOR UPDATE');
    $query->execute([$username]);
    $user = $query->fetch(PDO::FETCH_ASSOC);
    if ($user) {
        if ($user['email'] !== $email || $user['role'] !== 'recruiter') {
            throw new RuntimeException('Tên đăng nhập dành cho dữ liệu mẫu đang được tài khoản khác sử dụng.');
        }
        return [(int) $user['id'], $username, null];
    }

    $password = bin2hex(random_bytes(12));
    $insert = $db->prepare("INSERT INTO users (username, email, pass, role) VALUES (?, ?, ?, 'recruiter')");
    $insert->execute([$username, $email, password_hash($password, PASSWORD_BCRYPT)]);
    return [(int) $db->lastInsertId(), $username, $password];
}

function demo_description(array $job): string
{
    return implode("\n", [
        "Ngành nghề: {$job['sector']}",
        "Địa điểm: {$job['location']}",
        "Hình thức: {$job['schedule']}",
        "Mức lương minh họa: {$job['salary']}",
        '',
        'Công việc',
        $job['duties'],
        '',
        'Yêu cầu',
        $job['requirements'],
    ]);
}

function insert_demo_jobs(PDO $db, int $recruiter_id, array $jobs): int
{
    $find = $db->prepare('SELECT 1 FROM jobs WHERE recruiter_id = ? AND is_demo = 1 AND title = ? AND company = ?');
    $insert = $db->prepare(
        "INSERT INTO jobs (recruiter_id, title, company, description, cover_image, is_demo, status)
         VALUES (?, ?, ?, ?, ?, 1, 'approved')"
    );
    $added = 0;
    foreach ($jobs as $job) {
        $find->execute([$recruiter_id, $job['title'], $job['company']]);
        if ($find->fetchColumn() !== false) {
            continue;
        }
        $insert->execute([$recruiter_id, $job['title'], $job['company'], demo_description($job), $job['cover_image']]);
        $added++;
    }
    return $added;
}

$db = db();
try {
    $jobs = json_decode(file_get_contents(__DIR__ . '/demo_jobs.json'), true, 512, JSON_THROW_ON_ERROR);
    $covers = dirname(__DIR__, 2) . '/client/public/job-covers/';
    foreach ($jobs as $job) {
        if (!is_file($covers . $job['cover_image'])) {
            throw new RuntimeException('Thiếu ảnh minh họa cho tin ' . $job['title']);
        }
    }

    $db->beginTransaction();
    [$recruiter_id, $username, $password] = demo_recruiter($db);
    $added = insert_demo_jobs($db, $recruiter_id, $jobs);
    $db->commit();

    echo "Đã thêm $added tin mẫu.\n";
    if ($password !== null) {
        echo "Nhà tuyển dụng mẫu: $username\nMật khẩu: $password\n";
    }
} catch (Throwable $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    fwrite(STDERR, $error->getMessage() . PHP_EOL);
    exit(1);
}
