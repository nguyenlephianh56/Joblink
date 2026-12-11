<?php

declare(strict_types=1);

const ADMIN_CHAT_REPORT_THRESHOLD = 3;

function admin_overview(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }

    $query = db()->prepare(
        "SELECT accounts.*, postings.*, submissions.*, reports.*, logins.*
         FROM (SELECT COUNT(*) AS user_count, COUNT(CASE WHEN role = 'candidate' THEN 1 END) AS candidate_count,
                      COUNT(CASE WHEN role = 'recruiter' THEN 1 END) AS recruiter_count,
                      COUNT(CASE WHEN role = 'admin' THEN 1 END) AS admin_count,
                      COUNT(CASE WHEN locked = 1 THEN 1 END) AS locked_count FROM users) accounts
         CROSS JOIN (SELECT COUNT(*) AS job_count, COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending_count,
                            COUNT(CASE WHEN status = 'approved' THEN 1 END) AS approved_count,
                            COUNT(CASE WHEN status = 'rejected' THEN 1 END) AS rejected_count,
                            COUNT(CASE WHEN status = 'hidden' THEN 1 END) AS hidden_count FROM jobs) postings
         CROSS JOIN (SELECT COUNT(*) AS application_count FROM applications) submissions
         CROSS JOIN (SELECT COUNT(DISTINCT from_id) AS report_count FROM messages WHERE violation_number > ?) reports
         CROSS JOIN (SELECT COUNT(CASE WHEN ok = 1 THEN 1 END) AS successful_logins,
                            COUNT(CASE WHEN ok = 0 THEN 1 END) AS failed_logins FROM login_logs
                     WHERE created >= CURRENT_TIMESTAMP - INTERVAL 7 DAY) logins"
    );
    $query->execute([ADMIN_CHAT_REPORT_THRESHOLD]);
    respond(200, ['stats' => array_map('intval', $query->fetch(PDO::FETCH_ASSOC))]);
}

function admin_list_jobs(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }

    $query = db()->prepare(
        "SELECT j.id, j.recruiter_id, u.username AS recruiter_username, j.title, j.company,
                j.description, j.cover_image, j.is_demo, j.status, j.created
         FROM jobs j JOIN users u ON u.id = j.recruiter_id WHERE j.status <> 'hidden' ORDER BY j.id DESC"
    );
    $query->execute();
    respond(200, ['jobs' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function admin_change_job_status(): void
{
    if (!require_method('POST') || need('admin') === null || ($body = json_body()) === null) {
        return;
    }

    $job_id = request_id($body['job_id'] ?? null, 'job_id');
    if ($job_id === null) {
        return;
    }
    $status = $body['status'] ?? null;
    if (!in_array($status, ['approved', 'rejected'], true)) {
        respond(400, ['error' => 'Trạng thái duyệt phải là approved hoặc rejected.']);
        return;
    }

    $update = db()->prepare("UPDATE jobs SET status = ? WHERE id = ? AND status <> 'hidden'");
    $update->execute([$status, $job_id]);
    if ($update->rowCount() === 0) {
        $query = db()->prepare('SELECT status FROM jobs WHERE id = ?');
        $query->execute([$job_id]);
        $current = $query->fetchColumn();
        if ($current !== $status) {
            respond($current === false ? 404 : 409, ['error' => $current === false
                ? 'Không tìm thấy tin tuyển dụng.' : 'Trạng thái tin đã thay đổi. Vui lòng tải lại danh sách.']);
            return;
        }
    }
    respond(200, ['job_id' => $job_id, 'status' => $status]);
}

function admin_list_postings(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }

    $query = db()->prepare(
        "SELECT j.id, j.recruiter_id, u.username AS recruiter_username, j.title, j.company, j.description,
                j.cover_image, j.is_demo, j.status, j.created, notice.reason AS hidden_reason, notice.created AS hidden_at
         FROM jobs j JOIN users u ON u.id = j.recruiter_id
         LEFT JOIN system_messages notice ON j.status = 'hidden' AND notice.id = (
             SELECT id FROM system_messages WHERE job_id = j.id ORDER BY id DESC LIMIT 1
         )
         WHERE j.status IN ('approved', 'hidden') ORDER BY j.id DESC"
    );
    $query->execute();
    respond(200, ['jobs' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function update_posting_visibility(PDO $db, int $job_id, bool $hidden, string $reason): int
{
    $query = $db->prepare('SELECT recruiter_id, title, status FROM jobs WHERE id = ? FOR UPDATE');
    $query->execute([$job_id]);
    $job = $query->fetch(PDO::FETCH_ASSOC);
    if (!$job) return 404;

    $status = $hidden ? 'hidden' : 'approved';
    if ($job['status'] === $status) return 200;
    if (!in_array($job['status'], ['approved', 'hidden'], true)) return 409;

    $update = $db->prepare('UPDATE jobs SET status = ? WHERE id = ?');
    $update->execute([$status, $job_id]);
    if ($hidden) {
        $message = $db->prepare('INSERT INTO system_messages (recipient_id, job_id, job_title, reason) VALUES (?, ?, ?, ?)');
        $message->execute([$job['recruiter_id'], $job_id, $job['title'], $reason]);
    }
    return 200;
}

function admin_change_posting_visibility(): void
{
    if (!require_method('POST') || need('admin') === null || ($body = json_body()) === null ||
        ($job_id = request_id($body['job_id'] ?? null, 'job_id')) === null) {
        return;
    }
    $hidden = $body['hidden'] ?? null;
    $reason = is_string($body['reason'] ?? null) ? trim($body['reason']) : '';
    if (!is_bool($hidden) || ($hidden && (preg_match('/\S/u', $reason) !== 1 || mb_strlen($reason, 'UTF-8') > 1000))) {
        respond(400, ['error' => 'Tin bị ẩn cần lý do từ 1 đến 1.000 ký tự.']);
        return;
    }

    $db = db();
    $db->beginTransaction();
    try {
        $result = update_posting_visibility($db, $job_id, $hidden, $reason);
        $db->commit();
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
    if ($result !== 200) {
        respond($result, ['error' => $result === 404 ? 'Không tìm thấy tin tuyển dụng.' : 'Chỉ quản lý hiển thị cho tin đã duyệt.']);
        return;
    }
    respond(200, ['job_id' => $job_id, 'status' => $hidden ? 'hidden' : 'approved']);
}

function admin_list_users(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }

    $query = db()->prepare('SELECT id, username, full_name, role, lang, fails, locked_until, locked FROM users ORDER BY id');
    $query->execute();
    respond(200, ['users' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function admin_grant_role(): void
{
    if (!require_method('POST') || ($admin = need('admin')) === null || ($body = json_body()) === null ||
        ($user_id = request_id($body['user_id'] ?? null, 'user_id')) === null) {
        return;
    }

    $db = db();
    $update = $db->prepare(
        "UPDATE users u JOIN users grantor ON grantor.id = ? AND grantor.role = 'admin' AND grantor.locked = 0
         SET u.role = 'admin' WHERE u.id = ? AND u.role IN ('candidate', 'recruiter')"
    );
    $update->execute([$admin['id'], $user_id]);
    if ($update->rowCount() === 0) {
        $query = $db->prepare('SELECT role FROM users WHERE id = ?');
        $query->execute([$user_id]);
        $role = $query->fetchColumn();
        if ($role !== 'admin') {
            respond($role === false ? 404 : 403, ['error' => $role === false
                ? 'Không tìm thấy tài khoản.' : 'Bạn không còn quyền cấp quyền quản trị.']);
            return;
        }
    }
    respond(200, ['user_id' => $user_id, 'role' => 'admin']);
}

function admin_update_lock(int $user_id, bool $locked): bool
{
    $update = db()->prepare(
        'UPDATE users SET locked = ?, fails = IF(? = 0, 0, fails),
                locked_until = IF(? = 0, NULL, locked_until) WHERE id = ?'
    );
    $state = (int) $locked;
    $update->execute([$state, $state, $state, $user_id]);
    if ($update->rowCount() > 0) {
        return true;
    }

    $query = db()->prepare('SELECT 1 FROM users WHERE id = ?');
    $query->execute([$user_id]);
    return $query->fetchColumn() !== false;
}

function admin_lock_user(): void
{
    if (!require_method('POST') || ($admin = need('admin')) === null || ($body = json_body()) === null) {
        return;
    }

    $user_id = request_id($body['user_id'] ?? null, 'user_id');
    if ($user_id === null) {
        return;
    }
    $locked = $body['locked'] ?? null;
    if (!is_bool($locked) && !in_array($locked, [0, 1], true)) {
        respond(400, ['error' => 'Trạng thái khóa phải là true, false, 0 hoặc 1.']);
        return;
    }
    if ((bool) $locked && $user_id === $admin['id']) {
        respond(400, ['error' => 'Bạn không thể tự khóa tài khoản đang dùng.']);
        return;
    }
    if (!admin_update_lock($user_id, (bool) $locked)) {
        respond(404, ['error' => 'Không tìm thấy tài khoản.']);
        return;
    }
    respond(200, ['user_id' => $user_id, 'locked' => (bool) $locked]);
}

function admin_list_login_logs(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }

    $query = db()->prepare('SELECT id, username, method, ok, ip, created FROM login_logs ORDER BY id DESC');
    $query->execute();
    respond(200, ['logs' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function admin_list_chat_reports(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }

    $query = db()->prepare(
        'SELECT u.id, u.username, u.role, u.locked, report.violations
         FROM (SELECT from_id, MAX(violation_number) AS violations, MAX(id) AS latest
               FROM messages WHERE violation_number IS NOT NULL GROUP BY from_id HAVING violations > ?) report
         JOIN users u ON u.id = report.from_id
         ORDER BY u.locked, report.latest DESC'
    );
    $query->execute([ADMIN_CHAT_REPORT_THRESHOLD]);
    respond(200, ['reports' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function admin_list_chat_violations(): void
{
    if (!require_method('GET') || need('admin') === null) {
        return;
    }
    $user_id = request_id($_GET['user_id'] ?? null, 'user_id');
    if ($user_id === null) {
        return;
    }
    $query = db()->prepare(
        'SELECT CAST(id AS CHAR) AS id, text, ts, recalled, violation_number FROM messages
         WHERE from_id = ? AND violation_number IS NOT NULL
           AND EXISTS (SELECT 1 FROM messages WHERE from_id = ? AND violation_number > ?)
         ORDER BY violation_number DESC'
    );
    $query->execute([$user_id, $user_id, ADMIN_CHAT_REPORT_THRESHOLD]);
    respond(200, ['violations' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

return [
    'admin_overview' => 'admin_overview',
    'admin_jobs' => 'admin_list_jobs',
    'admin_postings' => 'admin_list_postings',
    'job_status' => 'admin_change_job_status',
    'job_visibility' => 'admin_change_posting_visibility',
    'admin_users' => 'admin_list_users',
    'admin_grant_role' => 'admin_grant_role',
    'admin_lock' => 'admin_lock_user',
    'admin_logs' => 'admin_list_login_logs',
    'admin_chat_reports' => 'admin_list_chat_reports',
    'admin_chat_violations' => 'admin_list_chat_violations',
];
