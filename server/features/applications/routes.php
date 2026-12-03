<?php

declare(strict_types=1);

function insert_application(int $user_id, int $job_id): void
{
    $insert = db()->prepare(
        "INSERT INTO applications (job_id, user_id)
         SELECT id, ? FROM jobs WHERE id = ? AND status = 'approved'"
    );
    try {
        $insert->execute([$user_id, $job_id]);
    } catch (PDOException $error) {
        if ((int) ($error->errorInfo[1] ?? 0) !== 1062) {
            throw $error;
        }
        respond(409, ['error' => 'Bạn đã ứng tuyển vào tin này.']);
        return;
    }

    if ($insert->rowCount() === 0) {
        respond(404, ['error' => 'Không tìm thấy tin tuyển dụng đã duyệt.']);
        return;
    }

    respond(201, ['job_id' => $job_id, 'applied' => true]);
}

function apply_for_job(): void
{
    if (!require_method('POST') || ($candidate = need('candidate')) === null || ($body = json_body()) === null) {
        return;
    }

    $job_id = request_id($body['job_id'] ?? null, 'job_id');
    if ($job_id !== null) {
        insert_application($candidate['id'], $job_id);
    }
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
        "SELECT u.id AS user_id, u.username, u.lang, a.created,
                (u.cv IS NOT NULL AND u.cv <> '') AS has_cv
         FROM jobs j LEFT JOIN applications a ON a.job_id = j.id LEFT JOIN users u ON u.id = a.user_id
         WHERE j.id = ? AND j.recruiter_id = ? ORDER BY a.created DESC, u.id DESC"
    );
    $query->execute([$job_id, $recruiter['id']]);
    $applicants = $query->fetchAll(PDO::FETCH_ASSOC);
    if ($applicants === []) {
        respond(404, ['error' => 'Không tìm thấy tin tuyển dụng của bạn.']);
        return;
    }

    respond(200, ['applicants' => $applicants[0]['user_id'] === null ? [] : $applicants]);
}

function list_candidate_applications(): void
{
    if (!require_method('GET') || ($candidate = need('candidate')) === null) {
        return;
    }

    $query = db()->prepare(
        "SELECT a.job_id, a.created, j.title, j.company, (j.status = 'approved') AS available
         FROM applications a INNER JOIN jobs j ON j.id = a.job_id
         WHERE a.user_id = ? ORDER BY a.created DESC, a.job_id DESC"
    );
    $query->execute([$candidate['id']]);
    respond(200, ['applications' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

return [
    'apply' => 'apply_for_job',
    'applicants' => 'list_job_applicants',
    'my_applications' => 'list_candidate_applications',
];
