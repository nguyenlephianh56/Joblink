<?php

declare(strict_types=1);

require_once __DIR__ . '/files.php';
require_once __DIR__ . '/../cv/documents.php';

function insert_application(int $user_id, int $job_id, ?array $files = null): bool
{
    $insert = db()->prepare(
        "INSERT INTO applications (job_id, user_id, files)
         SELECT id, ?, ? FROM jobs WHERE id = ? AND status = 'approved'"
    );
    try {
        $insert->execute([$user_id, $files === null ? null : json_encode($files, JSON_THROW_ON_ERROR), $job_id]);
    } catch (PDOException $error) {
        if ((int) ($error->errorInfo[1] ?? 0) !== 1062) {
            throw $error;
        }
        respond(409, ['error' => 'Bạn đã ứng tuyển vào tin này.']);
        return false;
    }

    if ($insert->rowCount() === 0) {
        respond(404, ['error' => 'Không tìm thấy tin tuyển dụng đã duyệt.']);
        return false;
    }

    respond(201, ['job_id' => $job_id, 'applied' => true]);
    return true;
}

function application_requirements(string $description): array
{
    $documents = [];
    $reading = false;
    foreach (preg_split('/\R/u', $description) as $line) {
        [$heading, $content] = array_pad(explode(':', trim($line), 2), 2, '');
        $heading = mb_strtolower(trim($heading));
        if (in_array($heading, ['hồ sơ cần nộp kèm', 'hồ sơ ứng tuyển'], true)) {
            $reading = true;
            $line = $content;
        } elseif ($reading && in_array($heading, ['công việc', 'mô tả công việc', 'yêu cầu', 'yêu cầu ứng viên', 'quyền lợi', 'phúc lợi'], true)) {
            break;
        }
        $label = trim(preg_replace('/^\s*[-•*]\s+/u', '', $line));
        if ($reading && $label !== '') {
            $suffix = '/\s*(?:·\s*(bắt buộc|đề xuất)|\[(bắt buộc|đề xuất)\]|\((bắt buộc|đề xuất)\))\s*$/iu';
            $required = preg_match($suffix, $label, $match) && str_contains(mb_strtolower($match[0]), 'bắt buộc');
            $documents[] = ['name' => trim(preg_replace($suffix, '', $label)), 'required' => $required];
        }
    }
    return $documents;
}

function application_job(int $job_id, int $candidate_id): ?array
{
    $query = db()->prepare(
        "SELECT j.description, EXISTS(SELECT 1 FROM applications a WHERE a.job_id = j.id AND a.user_id = ?) AS applied
         FROM jobs j WHERE j.id = ? AND j.status = 'approved'"
    );
    $query->execute([$candidate_id, $job_id]);
    $job = $query->fetch(PDO::FETCH_ASSOC);
    if (!$job) {
        respond(404, ['error' => 'Không tìm thấy tin tuyển dụng đã duyệt.']);
        return null;
    }
    return $job;
}

function get_application_options(): void
{
    if (!require_method('GET') || ($candidate = need('candidate')) === null || ($id = request_id($_GET['job_id'] ?? null, 'job_id')) === null) {
        return;
    }
    $job = application_job($id, $candidate['id']);
    if ($job !== null) {
        respond(200, ['applied' => (bool) $job['applied'], 'documents' => application_requirements($job['description'])]);
    }
}

function store_job_application(int $candidate_id, int $job_id, array $job): void
{
    $attachments = application_attachment_inputs();
    $library = application_library_files($candidate_id);
    if ($library === null) return;
    if (array_sum(array_column($library, 'size')) + (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 32 * 1024 * 1024) {
        respond(413, ['error' => 'Tổng dung lượng hồ sơ tối đa 32 MiB.']);
        return;
    }
    foreach (application_requirements($job['description']) as $slot => $document) {
        if ($document['required'] && !isset($attachments[$slot]) && !isset($library[$slot])) {
            respond(422, ['error' => 'Chưa đính kèm đủ tài liệu bắt buộc.']);
            return;
        }
    }
    $cv = isset($_POST['draft']) ? validate_application_draft($_POST['draft']) : validate_application_file($_FILES['cv'] ?? []);
    if ($cv === null) {
        return;
    }
    $files = [$cv, ...array_values($library)];
    foreach ($attachments as $attachment) {
        $file = validate_application_file($attachment);
        if ($file === null) {
            return;
        }
        $files[] = $file;
    }
    $stored = [];
    $inserted = false;
    try {
        save_application_files($files, $stored);
        $inserted = insert_application($candidate_id, $job_id, $stored);
    } finally {
        if (!$inserted) {
            foreach ($stored as $file) {
                if (!isset($file['stored'])) continue;
                $path = application_upload_path($file['stored']);
                if (is_file($path)) unlink($path);
            }
        }
    }
}

function apply_for_job(): void
{
    if (!require_method('POST') || ($candidate = need('candidate')) === null) {
        return;
    }
    if (!str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data;')) {
        $body = json_body();
        if ($body !== null && ($job_id = request_id($body['job_id'] ?? null, 'job_id')) !== null) {
            insert_application($candidate['id'], $job_id);
        }
        return;
    }
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 32 * 1024 * 1024) {
        respond(413, ['error' => 'Tổng dung lượng hồ sơ tối đa 32 MiB.']);
        return;
    }
    $id = request_id($_POST['job_id'] ?? null, 'job_id');
    if ($id === null || ($job = application_job($id, $candidate['id'])) === null) {
        return;
    }
    if ($job['applied']) {
        respond(409, ['error' => 'Bạn đã ứng tuyển vào tin này.']);
        return;
    }
    store_job_application($candidate['id'], $id, $job);
}

function list_job_applicants(): void
{
    if (!require_method('GET') || ($recruiter = need('recruiter')) === null) {
        return;
    }

    $job_id = request_id($_GET['job_id'] ?? null, 'job_id');
    if ($job_id === null) {
        return;
    }

    $query = db()->prepare(
        "SELECT u.id AS user_id, u.username, u.lang, a.created, a.files, a.review_status, a.interview_at, a.interview_format,
                (a.files IS NOT NULL OR (u.cv IS NOT NULL AND u.cv <> '')) AS has_cv
         FROM jobs j LEFT JOIN applications a ON a.job_id = j.id LEFT JOIN users u ON u.id = a.user_id
         WHERE j.id = ? AND j.recruiter_id = ? ORDER BY a.created DESC, u.id DESC"
    );
    $query->execute([$job_id, $recruiter['id']]);
    $applicants = $query->fetchAll(PDO::FETCH_ASSOC);
    if ($applicants === []) {
        respond(404, ['error' => 'Không tìm thấy tin tuyển dụng của bạn.']);
        return;
    }

    if ($applicants[0]['user_id'] === null) {
        respond(200, ['applicants' => []]);
        return;
    }
    foreach ($applicants as &$applicant) {
        $applicant['files'] = application_public_files($applicant['files']);
    }
    respond(200, ['applicants' => $applicants]);
}

function download_application_file(): void
{
    if (!require_method('GET') || ($user = need('candidate', 'recruiter')) === null) return;
    $job_id = request_id($_GET['job_id'] ?? null, 'job_id');
    if ($job_id === null || ($candidate_id = request_id($_GET['user_id'] ?? null, 'user_id')) === null ||
        ($file_id = request_id($_GET['file'] ?? null, 'file')) === null) return;

    $owner = $user['role'] === 'recruiter' ? 'j.recruiter_id' : 'a.user_id';
    $query = db()->prepare("SELECT a.files FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.job_id = ? AND a.user_id = ? AND $owner = ?");
    $query->execute([$job_id, $candidate_id, $user['id']]);
    $file = application_files_list($query->fetchColumn())[$file_id - 1] ?? null;
    if (isset($file['url'])) {
        header('Location: ' . $file['url'], true, 302);
        return;
    }
    $path = isset($file['stored']) ? application_upload_path($file['stored']) : null;
    if (!$path || !is_file($path)) {
        respond(404, ['error' => 'Không tìm thấy tài liệu ứng tuyển.']);
        return;
    }
    session_write_close();
    header('Content-Type: ' . $file['mime']);
    header('X-Content-Type-Options: nosniff');
    header("Content-Disposition: attachment; filename*=UTF-8''" . rawurlencode($file['name']));
    readfile($path);
}

function list_candidate_applications(): void
{
    if (!require_method('GET') || ($candidate = need('candidate')) === null) {
        return;
    }

    $query = db()->prepare(
        "SELECT a.job_id, a.created, a.files, a.review_status, a.interview_at, a.interview_format,
                j.title, j.company, j.recruiter_id, j.cover_image, j.description, (j.status = 'approved') AS available
         FROM applications a INNER JOIN jobs j ON j.id = a.job_id
         WHERE a.user_id = ? ORDER BY a.created DESC, a.job_id DESC"
    );
    $query->execute([$candidate['id']]);
    $applications = $query->fetchAll(PDO::FETCH_ASSOC);
    foreach ($applications as &$application) $application['files'] = application_public_files($application['files']);
    respond(200, ['applications' => $applications]);
}

function review_application(): void
{
    if (!require_method('POST') || ($recruiter = need('recruiter')) === null || ($body = json_body()) === null ||
        ($job = request_id($body['job_id'] ?? null, 'job_id')) === null || ($candidate = request_id($body['user_id'] ?? null, 'user_id')) === null) return;
    $status = $body['status'] ?? null;
    if (!in_array($status, ['submitted', 'reviewing', 'interview', 'rejected'], true)) {
        respond(400, ['error' => 'Trạng thái hồ sơ không hợp lệ.']);
        return;
    }
    $date = $format = null;
    if ($status === 'interview') {
        $time = is_string($body['interview_at'] ?? null) ? $body['interview_at'] : '';
        $appointment = preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/D', $time) ? DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $time) : false;
        $format = is_string($body['interview_format'] ?? null) ? trim($body['interview_format']) : '';
        if (!$appointment || $appointment->format('Y-m-d\TH:i') !== $time || !$format || mb_strlen($format) > 100) {
            respond(400, ['error' => 'Nhập ngày, giờ và hình thức phỏng vấn hợp lệ.']);
            return;
        }
        $date = $appointment->format('Y-m-d H:i:s');
    }
    $db = db();
    $owner = $db->prepare('SELECT 1 FROM applications a JOIN jobs j ON j.id = a.job_id WHERE a.job_id = ? AND a.user_id = ? AND j.recruiter_id = ?');
    $owner->execute([$job, $candidate, $recruiter['id']]);
    if (!$owner->fetchColumn()) {
        respond(404, ['error' => 'Không tìm thấy hồ sơ trong tin của bạn.']);
        return;
    }
    $update = $db->prepare('UPDATE applications a JOIN jobs j ON j.id = a.job_id SET a.review_status = ?, a.interview_at = ?, a.interview_format = ? WHERE a.job_id = ? AND a.user_id = ? AND j.recruiter_id = ?');
    $update->execute([$status, $date, $format, $job, $candidate, $recruiter['id']]);
    respond(200, ['review_status' => $status, 'interview_at' => $date, 'interview_format' => $format]);
}

return [
    'apply' => 'apply_for_job',
    'apply_options' => 'get_application_options',
    'application_file' => 'download_application_file',
    'applicants' => 'list_job_applicants',
    'my_applications' => 'list_candidate_applications',
    'review_application' => 'review_application',
];
