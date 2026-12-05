<?php

declare(strict_types=1);

function list_favorite_jobs(int $user_id): void
{
    $query = db()->prepare(
        "SELECT j.id, j.recruiter_id, j.title, j.company, j.description, j.cover_image, j.is_demo, j.status, j.created, f.saved_at
         FROM favorites f JOIN jobs j ON j.id = f.job_id
         WHERE f.user_id = ? AND j.status = 'approved' ORDER BY f.saved_at DESC, j.id DESC"
    );
    $query->execute([$user_id]);
    respond(200, ['jobs' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function save_favorite_job(int $user_id, int $job_id): bool
{
    $insert = db()->prepare(
        "INSERT INTO favorites (user_id, job_id, saved_at)
         SELECT ?, id, CURRENT_TIMESTAMP(6) FROM jobs WHERE id = ? AND status = 'approved'"
    );
    try {
        $insert->execute([$user_id, $job_id]);
    } catch (PDOException $error) {
        if ((int) ($error->errorInfo[1] ?? 0) !== 1062) {
            throw $error;
        }
        return true;
    }

    return $insert->rowCount() > 0;
}

function update_favorite_job(int $user_id): void
{
    $body = json_body();
    if ($body === null || ($job_id = request_id($body['job_id'] ?? null, 'job_id')) === null) {
        return;
    }

    $saved = array_key_exists('saved', $body) ? $body['saved'] : true;
    if (!is_bool($saved)) {
        respond(400, ['error' => 'Trạng thái lưu phải là true hoặc false.']);
        return;
    }

    if (!$saved) {
        $delete = db()->prepare('DELETE FROM favorites WHERE user_id = ? AND job_id = ?');
        $delete->execute([$user_id, $job_id]);
    } elseif (!save_favorite_job($user_id, $job_id)) {
        respond(404, ['error' => 'Không tìm thấy tin tuyển dụng đã duyệt.']);
        return;
    }

    respond(200, ['job_id' => $job_id, 'saved' => $saved]);
}

function favorite_jobs(): void
{
    if (!require_method('GET', 'POST') || ($candidate = need('candidate')) === null) {
        return;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        list_favorite_jobs($candidate['id']);
        return;
    }

    update_favorite_job($candidate['id']);
}

return [
    'fav' => 'favorite_jobs',
];
