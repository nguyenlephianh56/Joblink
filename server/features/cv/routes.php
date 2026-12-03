<?php

declare(strict_types=1);

function cv_file_path(string $name): string
{
    return dirname(__DIR__, 2) . '/uploads/' . $name;
}

function validated_cv_upload(): ?string
{
    $upload = $_FILES['cv'] ?? [];
    $error = $upload['error'] ?? UPLOAD_ERR_NO_FILE;
    if (in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
        respond(413, ['error' => 'Tệp CV vượt quá giới hạn tải lên.']);
        return null;
    }
    if ($error !== UPLOAD_ERR_OK || !is_string($upload['tmp_name'] ?? null)) {
        respond(400, ['error' => 'Gửi một tệp CV trong trường cv.']);
        return null;
    }
    if ($upload['size'] > 5 * 1024 * 1024) {
        respond(413, ['error' => 'Tệp CV phải nhỏ hơn hoặc bằng 5 MiB.']);
        return null;
    }

    $path = $upload['tmp_name'];
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
    if (strtolower(pathinfo($upload['name'], PATHINFO_EXTENSION)) !== 'pdf' || $mime !== 'application/pdf') {
        respond(415, ['error' => 'Chỉ nhận tệp PDF.']);
        return null;
    }
    return $path;
}

function remove_stored_cv(?string $name): void
{
    if ($name === null || !preg_match('/^[a-f0-9]{32}\.pdf$/D', $name)) {
        return;
    }
    $path = cv_file_path($name);
    if (is_file($path) && !@unlink($path)) {
        error_log('Không thể dọn tệp CV cũ trong uploads.');
    }
}

function update_candidate_cv(int $candidate_id, string $name): ?string
{
    $db = db();
    $db->beginTransaction();
    try {
        $query = $db->prepare('SELECT cv FROM users WHERE id = ? FOR UPDATE');
        $query->execute([$candidate_id]);
        $previous = $query->fetchColumn();
        if ($previous === false) {
            throw new RuntimeException('Ứng viên không còn tồn tại.');
        }

        $update = $db->prepare('UPDATE users SET cv = ? WHERE id = ?');
        $update->execute([$name, $candidate_id]);
        $db->commit();
        return $previous;
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}

function upload_candidate_cv(): void
{
    if (!require_method('POST') || ($candidate = need('candidate')) === null) {
        return;
    }
    $path = validated_cv_upload();
    if ($path === null) {
        return;
    }
    $name = bin2hex(random_bytes(16)) . '.pdf';
    if (!move_uploaded_file($path, cv_file_path($name))) {
        throw new RuntimeException('Không thể lưu CV vào thư mục uploads.');
    }

    try {
        $previous = update_candidate_cv($candidate['id'], $name);
    } catch (Throwable $error) {
        remove_stored_cv($name);
        throw $error;
    }
    remove_stored_cv($previous);
    respond(200, ['has_cv' => true]);
}

function current_candidate_cv(): void
{
    if (!require_method('GET') || ($candidate = need('candidate')) === null) {
        return;
    }
    $query = db()->prepare("SELECT cv IS NOT NULL AND cv <> '' FROM users WHERE id = ?");
    $query->execute([$candidate['id']]);
    respond(200, ['has_cv' => (bool) $query->fetchColumn()]);
}

return [
    'upload_cv' => 'upload_candidate_cv',
    'my_cv' => 'current_candidate_cv',
];
