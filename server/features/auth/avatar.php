<?php

declare(strict_types=1);

function avatar_upload_crop(mixed $encoded): ?array
{
    if (!is_string($encoded)) {
        return null;
    }
    $crop = json_decode($encoded, true);
    foreach (['x' => [0, 100], 'y' => [0, 100], 'zoom' => [1, 3]] as $key => [$min, $max]) {
        $value = $crop[$key] ?? null;
        if ((!is_int($value) && !is_float($value)) || !is_finite($value) || $value < $min || $value > $max) {
            return null;
        }
    }
    return ['x' => $crop['x'], 'y' => $crop['y'], 'zoom' => $crop['zoom']];
}

function read_avatar_upload(): ?string
{
    $upload = $_FILES['image'] ?? [];
    $error = $upload['error'] ?? UPLOAD_ERR_NO_FILE;
    $limit = 1024 * 1024;
    if (in_array($error, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) || ($upload['size'] ?? 0) > $limit) {
        respond(413, ['error' => 'Tệp JPEG sau khi chuẩn hóa phải nhỏ hơn hoặc bằng 1 MiB.']);
        return null;
    }
    $path = $upload['tmp_name'] ?? null;
    if ($error !== UPLOAD_ERR_OK || !is_string($path) || !is_uploaded_file($path)) {
        respond(400, ['error' => 'Chọn ảnh để lưu làm ảnh đại diện.']);
        return null;
    }
    $image = file_get_contents($path, false, null, 0, $limit + 1);
    $size = $image !== false ? @getimagesizefromstring($image) : false;
    $extension = strtolower(pathinfo($upload['name'], PATHINFO_EXTENSION));
    if (!$size || $size[2] !== IMAGETYPE_JPEG || !in_array($extension, ['jpg', 'jpeg'], true)
        || $size[0] < 1 || $size[0] > 1024 || $size[1] < 1 || $size[1] > 1024
        || !str_ends_with($image, "\xff\xd9") || (new finfo(FILEINFO_MIME_TYPE))->buffer($image) !== 'image/jpeg') {
        respond(415, ['error' => 'Ảnh đại diện phải là JPEG hợp lệ, tối đa 1024 px mỗi chiều.']);
        return null;
    }
    return $image;
}

function send_account_avatar(int $user_id): void
{
    $query = db()->prepare('SELECT image, crop FROM user_avatars WHERE user_id = ?');
    $query->execute([$user_id]);
    $avatar = $query->fetch(PDO::FETCH_ASSOC);
    if (!$avatar) {
        respond(200, ['avatar' => null]);
        return;
    }
    [$width, $height] = getimagesizefromstring($avatar['image']);
    respond(200, ['avatar' => [
        'src' => 'data:image/jpeg;base64,' . base64_encode($avatar['image']),
        'width' => $width,
        'height' => $height,
        'crop' => json_decode($avatar['crop'], true, 512, JSON_THROW_ON_ERROR),
    ]]);
}

function save_account_avatar(int $user_id): void
{
    $crop = avatar_upload_crop($_POST['crop'] ?? null);
    if ($crop === null) {
        respond(400, ['error' => 'Khung ảnh đại diện không hợp lệ.']);
        return;
    }
    $image = read_avatar_upload();
    if ($image === null) {
        return;
    }
    $query = db()->prepare(
        'INSERT INTO user_avatars (user_id, image, crop) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE image = VALUES(image), crop = VALUES(crop)'
    );
    $query->bindValue(1, $user_id, PDO::PARAM_INT);
    $query->bindValue(2, $image, PDO::PARAM_LOB);
    $query->bindValue(3, json_encode($crop, JSON_THROW_ON_ERROR));
    $query->execute();
    respond(200, ['ok' => true]);
}

function account_avatar(): void
{
    $method = $_SERVER['REQUEST_METHOD'] ?? '';
    if (!in_array($method, ['GET', 'POST'], true)) {
        header('Allow: GET, POST');
        respond(405, ['error' => 'Phương thức không được hỗ trợ.']);
        return;
    }
    $user = need();
    if ($user === null) {
        return;
    }
    if ($method === 'GET') {
        send_account_avatar($user['id']);
    } else {
        save_account_avatar($user['id']);
    }
}
