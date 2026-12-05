<?php

declare(strict_types=1);

function profile_document_path(string $name): string
{
    return dirname(__DIR__, 2) . '/uploads/' . $name;
}

function send_profile_file(?string $path, string $mime, string $name): void
{
    $file = $path ? @fopen($path, 'rb') : false;
    if ($file === false) {
        respond(404, ['error' => 'Không tìm thấy tài liệu.']);
        return;
    }
    session_write_close();
    header('Content-Type: ' . $mime);
    header('X-Content-Type-Options: nosniff');
    header("Content-Disposition: inline; filename*=UTF-8''" . rawurlencode($name));
    fpassthru($file);
    fclose($file);
}

function find_profile_document(int $id, int $user_id): ?array
{
    $query = db()->prepare('SELECT id, category, name, stored, mime, url, size, created FROM profile_documents WHERE id = ? AND user_id = ?');
    $query->execute([$id, $user_id]);
    return $query->fetch(PDO::FETCH_ASSOC) ?: null;
}

function profile_document_usage(int $user_id): array
{
    $query = db()->prepare('SELECT files FROM applications WHERE user_id = ? AND files IS NOT NULL');
    $query->execute([$user_id]);
    $usage = [];
    foreach ($query->fetchAll(PDO::FETCH_COLUMN) as $json) {
        $files = json_decode($json, true) ?? [];
        foreach (array_unique(array_column($files, 'library_id')) as $id) {
            $usage[$id] = ($usage[$id] ?? 0) + 1;
        }
    }
    return $usage;
}

function profile_document_list(int $user_id): array
{
    $query = db()->prepare('SELECT id, category, name, mime, url, size, created FROM profile_documents WHERE user_id = ? ORDER BY id DESC');
    $query->execute([$user_id]);
    $usage = profile_document_usage($user_id);
    return array_map(static fn ($row) => $row + ['used' => $usage[$row['id']] ?? 0], $query->fetchAll(PDO::FETCH_ASSOC));
}

function profile_document_file(): ?array
{
    $file = $_FILES['document'] ?? [];
    $error = $file['error'] ?? UPLOAD_ERR_NO_FILE;
    if (in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || ($file['size'] ?? 0) > 10 * 1024 * 1024) {
        respond(413, ['error' => 'Tài liệu vượt quá 10 MiB.']);
        return null;
    }
    $path = $file['tmp_name'] ?? null;
    if ($error !== UPLOAD_ERR_OK || !is_string($path) || !is_uploaded_file($path) || !$file['size']) {
        respond(400, ['error' => 'Hãy chọn tệp tài liệu có nội dung.']);
        return null;
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
    $extensions = ['application/pdf' => ['pdf'], 'image/jpeg' => ['jpg', 'jpeg'], 'image/png' => ['png'], 'image/webp' => ['webp']];
    $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($extension, $extensions[$mime] ?? [], true)) {
        respond(415, ['error' => 'Chỉ nhận tệp PDF, JPG, PNG hoặc WebP hợp lệ.']);
        return null;
    }
    $name = mb_substr(preg_replace('/[\x00-\x1f\x7f]/u', '', basename($file['name'])) ?: "document.$extension", 0, 180);
    return ['name' => $name, 'mime' => $mime, 'stored' => bin2hex(random_bytes(16)) . '.' . $extension, 'size' => $file['size'], 'url' => null, 'temp' => $path];
}

function profile_document_link(array $body): ?array
{
    $url = is_string($body['url'] ?? null) ? trim($body['url']) : '';
    $name = is_string($body['name'] ?? null) ? trim($body['name']) : '';
    if (strlen($url) > 2048 || !filter_var($url, FILTER_VALIDATE_URL) ||
        !in_array(strtolower(parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true) || !$name || mb_strlen($name) > 180) {
        respond(400, ['error' => 'Nhập tên tài liệu và liên kết HTTP hoặc HTTPS hợp lệ.']);
        return null;
    }
    return ['name' => $name, 'mime' => null, 'stored' => null, 'size' => null, 'url' => $url];
}

function store_profile_document(int $user_id): void
{
    $multipart = str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data;');
    $body = $multipart ? $_POST : json_body();
    if ($body === null) return;
    $category = $body['category'] ?? null;
    if (!in_array($category, ['language', 'degree', 'professional', 'portfolio', 'reference'], true)) {
        respond(400, ['error' => 'Chọn loại tài liệu hợp lệ.']);
        return;
    }
    $file = $multipart ? profile_document_file() : profile_document_link($body);
    if ($file === null) return;
    $path = $file['stored'] ? profile_document_path($file['stored']) : null;
    if ($path && !move_uploaded_file($file['temp'], $path)) {
        throw new RuntimeException('Không thể lưu tài liệu.');
    }
    try {
        $query = db()->prepare('INSERT INTO profile_documents (user_id, category, name, stored, mime, url, size) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $query->execute([$user_id, $category, $file['name'], $file['stored'], $file['mime'], $file['url'], $file['size']]);
    } catch (Throwable $error) {
        if ($path) @unlink($path);
        throw $error;
    }
    respond(201, ['saved' => true]);
}

function profile_documents(): void
{
    if (!require_method('GET', 'POST') || ($candidate = need('candidate')) === null) return;
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        store_profile_document($candidate['id']);
    } else {
        respond(200, ['documents' => profile_document_list($candidate['id'])]);
    }
}

function view_profile_document(): void
{
    if (!require_method('GET') || ($candidate = need('candidate')) === null || ($id = request_id($_GET['id'] ?? null, 'id')) === null) return;
    $document = find_profile_document($id, $candidate['id']);
    if (!$document || !$document['stored']) {
        respond(404, ['error' => 'Không tìm thấy tệp tài liệu.']);
        return;
    }
    send_profile_file(profile_document_path($document['stored']), $document['mime'], $document['name']);
}

function delete_profile_document(): void
{
    if (!require_method('POST') || ($candidate = need('candidate')) === null || ($body = json_body()) === null ||
        ($id = request_id($body['id'] ?? null, 'id')) === null) return;
    $document = find_profile_document($id, $candidate['id']);
    if (!$document) {
        respond(404, ['error' => 'Không tìm thấy tài liệu.']);
        return;
    }
    $query = db()->prepare('DELETE FROM profile_documents WHERE id = ? AND user_id = ?');
    $query->execute([$id, $candidate['id']]);
    if ($document['stored']) @unlink(profile_document_path($document['stored']));
    respond(200, ['removed' => true]);
}
