<?php

declare(strict_types=1);

function application_upload_path(string $name): string
{
    return dirname(__DIR__, 2) . '/uploads/' . $name;
}

function application_docx_text(string $path): ?string
{
    $zip = new ZipArchive();
    if ($zip->open($path, ZipArchive::CHECKCONS) !== true) {
        return null;
    }
    $entry = $zip->statName('word/document.xml');
    $types = $zip->getFromName('[Content_Types].xml', 65536);
    $xml = $entry && $entry['size'] <= 5 * 1024 * 1024 ? $zip->getFromName('word/document.xml') : false;
    $zip->close();
    if (!$xml || !$types || !str_contains($types, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml')) {
        return null;
    }
    $document = new DOMDocument();
    $namespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    if (!@$document->loadXML($xml, LIBXML_NONET) || $document->doctype !== null ||
        $document->documentElement?->namespaceURI !== $namespace || $document->documentElement?->localName !== 'document') {
        return null;
    }
    $paragraphs = [];
    foreach ($document->getElementsByTagNameNS($namespace, 'p') as $paragraph) {
        $paragraphs[] = $paragraph->textContent;
    }
    return implode("\n", $paragraphs);
}

function validate_application_file(array $file): ?array
{
    $error = $file['error'] ?? UPLOAD_ERR_NO_FILE;
    $path = $file['tmp_name'] ?? '';
    if (in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || ($file['size'] ?? 0) > 5 * 1024 * 1024) {
        respond(413, ['error' => 'Mỗi tệp phải nhỏ hơn hoặc bằng 5 MiB.']);
        return null;
    }
    if ($error !== UPLOAD_ERR_OK || !is_string($file['name'] ?? null) || !is_string($path) || !is_uploaded_file($path) || filesize($path) === 0) {
        respond(400, ['error' => 'Vui lòng chọn tệp có nội dung.']);
        return null;
    }
    $name = basename(str_replace('\\', '/', $file['name']));
    $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
    if ($extension === 'docx' && application_docx_text($path) !== null) {
        $mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    } elseif ($extension !== 'pdf' || $mime !== 'application/pdf') {
        respond(415, ['error' => 'Chỉ nhận tệp PDF hoặc DOCX hợp lệ.']);
        return null;
    }
    $safe_name = preg_replace('/[\x00-\x1f\x7f]/u', '', $name);
    return ['name' => mb_substr($safe_name ?: "document.$extension", 0, 180), 'mime' => $mime, 'extension' => $extension, 'temp' => $path];
}

function validate_application_draft(mixed $json): ?array
{
    if (!is_string($json) || strlen($json) > 2 * 1024 * 1024) {
        respond(413, ['error' => 'Bản CV trên web vượt quá 2 MiB.']);
        return null;
    }
    $draft = json_decode($json, true, 32);
    $name = $draft['sections']['personal'][0]['fullName'] ?? null;
    if (!is_string($name) || trim($name) === '' || !is_array($draft['sections'] ?? null)) {
        respond(400, ['error' => 'Hãy lưu CV trên web có điền họ tên.']);
        return null;
    }
    $role = $draft['sections']['personal'][0]['role'] ?? null;
    $title = is_string($role) && trim($role) !== '' ? trim($role) : trim($name);
    return ['name' => mb_substr($title, 0, 180), 'mime' => 'application/json', 'extension' => 'json', 'draft' => $json];
}

function application_attachment_inputs(): array
{
    $uploads = $_FILES['attachments'] ?? [];
    $files = [];
    $names = is_array($uploads['name'] ?? null) ? $uploads['name'] : [];
    foreach ($names as $slot => $name) {
        if (($uploads['error'][$slot] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        $files[$slot] = ['name' => $name, 'tmp_name' => $uploads['tmp_name'][$slot] ?? null, 'error' => $uploads['error'][$slot] ?? null, 'size' => $uploads['size'][$slot] ?? null];
    }
    return $files;
}

function save_application_files(array $inputs, array &$stored): void
{
    foreach ($inputs as $file) {
        $details = ['name' => $file['name'], 'mime' => $file['mime']];
        if (isset($file['library_id'])) $details['library_id'] = $file['library_id'];
        if (isset($file['url'])) {
            $stored[] = $details + ['url' => $file['url']];
            continue;
        }
        $name = bin2hex(random_bytes(16)) . '.' . $file['extension'];
        $path = application_upload_path($name);
        $stored[] = $details + ['stored' => $name];
        if (isset($file['draft'])) $saved = file_put_contents($path, $file['draft']) === strlen($file['draft']);
        elseif (isset($file['source'])) $saved = @copy($file['source'], $path);
        else $saved = move_uploaded_file($file['temp'], $path);
        if (!$saved) {
            throw new RuntimeException('Không thể lưu tài liệu ứng tuyển.');
        }
    }
}

function application_library_files(int $user_id): ?array
{
    $picked = $_POST['library'] ?? [];
    if (!is_array($picked) || count($picked) > 20) {
        respond(400, ['error' => 'Danh sách tài liệu đính kèm không hợp lệ.']);
        return null;
    }
    $files = [];
    foreach ($picked as $slot => $id) {
        if (($id = request_id($id, 'document_id')) === null) return null;
        $document = find_profile_document($id, $user_id);
        if (!$document) {
            respond(412, ['error' => 'Một tài liệu đã chọn không còn trong kho.']);
            return null;
        }
        $details = ['name' => $document['name'], 'mime' => $document['mime'] ?? 'text/uri-list', 'library_id' => $id, 'size' => (int) $document['size']];
        $files[$slot] = $document['url'] ? $details + ['url' => $document['url']] : $details + [
            'source' => profile_document_path($document['stored']), 'extension' => pathinfo($document['stored'], PATHINFO_EXTENSION),
        ];
    }
    return $files;
}

function application_files_list(mixed $json): array
{
    $files = is_string($json) ? json_decode($json, true) : null;
    return is_array($files) ? $files : [];
}

function application_public_files(mixed $json): array
{
    return array_map(static fn ($file) => array_intersect_key($file, ['name' => true, 'mime' => true, 'url' => true]), application_files_list($json));
}
