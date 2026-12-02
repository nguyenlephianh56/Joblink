<?php

declare(strict_types=1);

function list_approved_jobs(): void
{
    if (!require_method('GET')) {
        return;
    }

    $query = db()->prepare(
        "SELECT id, recruiter_id, title, company, description, cover_image, is_demo, status, created
         FROM jobs WHERE status = 'approved' ORDER BY id DESC"
    );
    $query->execute();
    respond(200, ['jobs' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function list_recruiter_jobs(): void
{
    if (!require_method('GET') || ($recruiter = need('recruiter')) === null) {
        return;
    }

    $query = db()->prepare(
        'SELECT id, recruiter_id, title, company, description, cover_image, is_demo, status, created
         FROM jobs WHERE recruiter_id = ? ORDER BY id DESC'
    );
    $query->execute([$recruiter['id']]);
    respond(200, ['jobs' => $query->fetchAll(PDO::FETCH_ASSOC)]);
}

function job_details(array $body): ?array
{
    $title = $body['title'] ?? '';
    $company = $body['company'] ?? '';
    $description = $body['description'] ?? '';
    if (!is_string($title) || !is_string($company) || !is_string($description)) {
        return null;
    }

    $title = trim($title);
    $company = trim($company);
    $description = trim($description);
    if ($title === '' || mb_strlen($title, 'UTF-8') > 255 ||
        $company === '' || mb_strlen($company, 'UTF-8') > 255 ||
        $description === '' || strlen($description) > 65535) {
        return null;
    }

    return ['title' => $title, 'company' => $company, 'description' => $description];
}

function add_job(): void
{
    if (!require_method('POST') || ($recruiter = need('recruiter')) === null || ($body = json_body()) === null) {
        return;
    }

    $details = job_details($body);
    if ($details === null) {
        respond(400, ['error' => 'Nhập tiêu đề và công ty tối đa 255 ký tự, mô tả tối đa 65.535 byte.']);
        return;
    }

    $db = db();
    $insert = $db->prepare('INSERT INTO jobs (recruiter_id, title, company, description) VALUES (?, ?, ?, ?)');
    $insert->execute([$recruiter['id'], $details['title'], $details['company'], $details['description']]);
    respond(201, ['job_id' => (int) $db->lastInsertId(), 'status' => 'pending']);
}

return [
    'jobs' => 'list_approved_jobs',
    'my_jobs' => 'list_recruiter_jobs',
    'job_add' => 'add_job',
];
