<?php

declare(strict_types=1);

const JOB_REVIEW_PAGE_SIZE = 10;

function review_job(int $job_id): ?array
{
    $query = db()->prepare("SELECT recruiter_id FROM jobs WHERE id = ? AND status = 'approved'");
    $query->execute([$job_id]);
    $job = $query->fetch(PDO::FETCH_ASSOC);
    if (!$job) {
        respond(404, ['error' => 'Tin tuyển dụng không còn hiển thị.']);
        return null;
    }
    return $job;
}

function review_page(): ?int
{
    return request_id($_GET['page'] ?? 1, 'page');
}

function review_summary(int $job_id): array
{
    $query = db()->prepare('SELECT rating, COUNT(*) AS total FROM job_reviews WHERE job_id = ? GROUP BY rating');
    $query->execute([$job_id]);
    $counts = array_fill(1, 5, 0);
    $points = 0;
    foreach ($query->fetchAll(PDO::FETCH_ASSOC) as $row) {
        $counts[$row['rating']] = (int) $row['total'];
        $points += $row['rating'] * $row['total'];
    }
    $total = array_sum($counts);
    return [
        'total' => $total,
        'average' => $total > 0 ? round($points / $total, 1) : null,
        'rating_counts' => $counts,
    ];
}

function find_viewer_job_review(int $job_id, int $viewer_id): ?array
{
    if ($viewer_id === 0) {
        return null;
    }
    $query = db()->prepare(
        'SELECT r.id, r.rating, r.comment FROM job_reviews r JOIN users u ON u.id = r.author_id
         WHERE r.job_id = ? AND r.author_id = ? AND u.locked = 0'
    );
    $query->execute([$job_id, $viewer_id]);
    return $query->fetch(PDO::FETCH_ASSOC) ?: null;
}

function job_review_rows(int $job_id, int $page, bool $is_owner, ?int $rating): array
{
    $query = db()->prepare(
        'SELECT r.id, r.rating, r.comment, r.created, u.role,
                COALESCE(NULLIF(u.full_name, \'\'), u.username) AS author_name, a.crop,
                (? AND p.review_id IS NOT NULL) AS reported
         FROM job_reviews r JOIN users u ON u.id = r.author_id
         LEFT JOIN user_avatars a ON a.user_id = r.author_id
         LEFT JOIN job_review_reports p ON p.review_id = r.id
         WHERE r.job_id = ? AND r.rating = COALESCE(?, r.rating) ORDER BY r.id DESC LIMIT ? OFFSET ?'
    );
    $query->bindValue(1, $is_owner, PDO::PARAM_BOOL);
    $query->bindValue(2, $job_id, PDO::PARAM_INT);
    $query->bindValue(3, $rating, $rating === null ? PDO::PARAM_NULL : PDO::PARAM_INT);
    $query->bindValue(4, JOB_REVIEW_PAGE_SIZE, PDO::PARAM_INT);
    $query->bindValue(5, ($page - 1) * JOB_REVIEW_PAGE_SIZE, PDO::PARAM_INT);
    $query->execute();
    $rows = $query->fetchAll(PDO::FETCH_ASSOC);
    foreach ($rows as &$row) {
        $row['crop'] = avatar_upload_crop($row['crop']);
    }
    return $rows;
}

function list_job_reviews(): void
{
    if (!require_method('GET')) {
        return;
    }
    $job_id = request_id($_GET['job_id'] ?? null, 'job_id');
    if ($job_id === null || ($page = review_page()) === null) {
        return;
    }
    $rating = isset($_GET['rating']) ? review_rating(filter_var($_GET['rating'], FILTER_VALIDATE_INT)) : null;
    if ((isset($_GET['rating']) && $rating === null) || ($job = review_job($job_id)) === null) {
        return;
    }
    open_auth_session();
    $viewer_id = (int) ($_SESSION['user_id'] ?? 0);
    session_write_close();
    $summary = review_summary($job_id);
    $my_review = find_viewer_job_review($job_id, $viewer_id);
    $total = $rating === null ? $summary['total'] : $summary['rating_counts'][$rating];
    $pages = max(1, (int) ceil($total / JOB_REVIEW_PAGE_SIZE));
    $page = min($page, $pages);
    respond(200, $summary + [
        'reviews' => job_review_rows($job_id, $page, $viewer_id === (int) $job['recruiter_id'], $rating),
        'has_reviewed' => $my_review !== null,
        'my_review' => $my_review,
        'filter_rating' => $rating,
        'page' => $page,
        'pages' => $pages,
    ]);
}

function job_review_avatar(): void
{
    if (!require_method('GET') || ($id = request_id($_GET['id'] ?? null, 'id')) === null) {
        return;
    }
    $query = db()->prepare(
        "SELECT a.image FROM job_reviews r JOIN jobs j ON j.id = r.job_id
         JOIN user_avatars a ON a.user_id = r.author_id WHERE r.id = ? AND j.status = 'approved'"
    );
    $query->execute([$id]);
    $image = $query->fetchColumn();
    if ($image === false) {
        respond(404, ['error' => 'Không tìm thấy ảnh đại diện.']);
        return;
    }
    header('Content-Type: image/jpeg');
    header('X-Content-Type-Options: nosniff');
    echo $image;
}

function review_text(mixed $value, int $limit, string $label): ?string
{
    $value = is_string($value) ? preg_replace('/^\s+|\s+$/u', '', $value) : null;
    if ($value === null || $value === '' || mb_strlen($value, 'UTF-8') > $limit) {
        respond(400, ['error' => "$label phải có nội dung và tối đa $limit ký tự."]);
        return null;
    }
    return $value;
}

function review_conflict(): void
{
    respond(409, ['error' => 'Bạn đã đánh giá tin tuyển dụng này.']);
}

function review_rating(mixed $rating): ?int
{
    if (!is_int($rating) || $rating < 1 || $rating > 5) {
        respond(400, ['error' => 'Chọn số sao từ 1 đến 5.']);
        return null;
    }
    return $rating;
}

function review_fields(array $body): ?array
{
    $rating = review_rating($body['rating'] ?? null);
    if ($rating === null || ($comment = review_text($body['comment'] ?? null, 2000, 'Bình luận')) === null) {
        return null;
    }
    return ['rating' => $rating, 'comment' => $comment];
}

function accept_job_review_comment(string $comment): bool
{
    $sensitive = moderate_job_review($comment);
    if ($sensitive === true) {
        respond(422, ['error' => 'AI phát hiện bình luận không phù hợp với thuần phong mỹ tục, vui lòng đăng bình luận khác.']);
    }
    return $sensitive === false;
}

function insert_job_review(int $job_id, int $author_id, int $rating, string $comment): void
{
    $query = db()->prepare(
        "INSERT INTO job_reviews (job_id, author_id, rating, comment)
         SELECT j.id, u.id, ?, ? FROM jobs j JOIN users u ON u.id = ?
         WHERE j.id = ? AND j.status = 'approved' AND u.locked = 0"
    );
    try {
        $query->execute([$rating, $comment, $author_id, $job_id]);
    } catch (PDOException $error) {
        if (($error->errorInfo[1] ?? null) !== 1062) {
            throw $error;
        }
        review_conflict();
        return;
    }
    if ($query->rowCount() === 0) {
        respond(409, ['error' => 'Tin tuyển dụng hoặc tài khoản không còn khả dụng để đăng đánh giá.']);
        return;
    }
    respond(201, ['ok' => true]);
}

function post_job_review(): void
{
    if (!require_method('POST') || ($user = need()) === null || ($body = json_body()) === null) {
        return;
    }
    $job_id = request_id($body['job_id'] ?? null, 'job_id');
    if ($job_id === null || review_job($job_id) === null) {
        return;
    }
    $fields = review_fields($body);
    if ($fields === null) {
        return;
    }
    if (find_viewer_job_review($job_id, $user['id']) !== null) {
        review_conflict();
        return;
    }
    if (accept_job_review_comment($fields['comment'])) {
        insert_job_review($job_id, $user['id'], $fields['rating'], $fields['comment']);
    }
}

function editable_job_review(int $id, int $author_id): ?array
{
    $query = db()->prepare(
        "SELECT r.rating, r.comment FROM job_reviews r JOIN jobs j ON j.id = r.job_id
         WHERE r.id = ? AND r.author_id = ? AND j.status = 'approved'"
    );
    $query->execute([$id, $author_id]);
    $review = $query->fetch(PDO::FETCH_ASSOC);
    if (!$review) {
        respond(404, ['error' => 'Không tìm thấy đánh giá đang hiển thị của bạn.']);
        return null;
    }
    return $review;
}

function save_job_review_edit(int $id, int $author_id, array $original, array $fields): void
{
    // Đối chiếu nội dung trước khi lưu vì Gemini có thể đang kiểm tra khi đánh giá được sửa hoặc xóa.
    $query = db()->prepare(
        "UPDATE job_reviews r JOIN jobs j ON j.id = r.job_id JOIN users u ON u.id = r.author_id
         SET r.rating = ?, r.comment = ?
         WHERE r.id = ? AND r.author_id = ? AND j.status = 'approved' AND u.locked = 0
         AND r.rating = ? AND BINARY r.comment = ?"
    );
    $query->execute([$fields['rating'], $fields['comment'], $id, $author_id, $original['rating'], $original['comment']]);
    if ($query->rowCount() === 0) {
        respond(409, ['error' => 'Đánh giá đã thay đổi hoặc tin không còn hiển thị. Vui lòng tải lại trang.']);
        return;
    }
    respond(200, ['ok' => true]);
}

function update_job_review(): void
{
    if (!require_method('POST') || ($user = need()) === null || ($body = json_body()) === null) {
        return;
    }
    $id = request_id($body['review_id'] ?? null, 'review_id');
    if ($id === null || ($original = editable_job_review($id, $user['id'])) === null || ($fields = review_fields($body)) === null) {
        return;
    }
    $comment_changed = $fields['comment'] !== $original['comment'];
    if (!$comment_changed && $fields['rating'] === (int) $original['rating']) {
        respond(200, ['ok' => true]);
        return;
    }
    if ($comment_changed && !accept_job_review_comment($fields['comment'])) {
        return;
    }
    save_job_review_edit($id, $user['id'], $original, $fields);
}

function remove_job_review(): void
{
    if (!require_method('POST') || ($user = need()) === null || ($body = json_body()) === null) {
        return;
    }
    $id = request_id($body['review_id'] ?? null, 'review_id');
    if ($id === null) {
        return;
    }
    $query = db()->prepare('DELETE FROM job_reviews WHERE id = ? AND author_id = ?');
    $query->execute([$id, $user['id']]);
    if ($query->rowCount() === 0) {
        respond(404, ['error' => 'Không tìm thấy đánh giá của bạn.']);
        return;
    }
    respond(200, ['ok' => true]);
}

function report_job_review(): void
{
    if (!require_method('POST') || ($user = need()) === null || ($body = json_body()) === null) {
        return;
    }
    $id = request_id($body['review_id'] ?? null, 'review_id');
    if ($id === null || ($reason = review_text($body['reason'] ?? null, 1000, 'Lý do báo cáo')) === null) {
        return;
    }
    $query = db()->prepare(
        "INSERT INTO job_review_reports (review_id, reporter_id, reason)
         SELECT r.id, j.recruiter_id, ? FROM job_reviews r JOIN jobs j ON j.id = r.job_id
         WHERE r.id = ? AND j.recruiter_id = ? AND j.status = 'approved'
         ON DUPLICATE KEY UPDATE review_id = job_review_reports.review_id"
    );
    $query->execute([$reason, $id, $user['id']]);
    if ($query->rowCount() === 0) {
        $existing = db()->prepare(
            "SELECT 1 FROM job_review_reports p JOIN job_reviews r ON r.id = p.review_id
             JOIN jobs j ON j.id = r.job_id
             WHERE r.id = ? AND j.recruiter_id = ? AND j.status = 'approved'"
        );
        $existing->execute([$id, $user['id']]);
        if (!$existing->fetchColumn()) {
            respond(404, ['error' => 'Bạn chỉ có thể báo cáo bình luận trên tin tuyển dụng đang hiển thị của mình.']);
            return;
        }
    }
    respond(200, ['ok' => true]);
}

function list_job_review_reports(): void
{
    if (!require_method('GET') || need('admin') === null || ($page = review_page()) === null) {
        return;
    }
    $count = db()->prepare('SELECT COUNT(*) FROM job_review_reports WHERE dismissed_at IS NULL');
    $count->execute();
    $total = (int) $count->fetchColumn();
    $query = db()->prepare(
        'SELECT p.review_id, p.reason, p.created, r.job_id, r.rating, r.comment, j.title, j.status, u.role,
                COALESCE(NULLIF(u.full_name, \'\'), u.username) AS author_name,
                COALESCE(NULLIF(owner.full_name, \'\'), owner.username) AS reporter_name
         FROM job_review_reports p JOIN job_reviews r ON r.id = p.review_id
         JOIN jobs j ON j.id = r.job_id JOIN users u ON u.id = r.author_id
         JOIN users owner ON owner.id = p.reporter_id
         WHERE p.dismissed_at IS NULL ORDER BY p.created DESC, p.review_id DESC LIMIT ? OFFSET ?'
    );
    $query->bindValue(1, JOB_REVIEW_PAGE_SIZE, PDO::PARAM_INT);
    $query->bindValue(2, ($page - 1) * JOB_REVIEW_PAGE_SIZE, PDO::PARAM_INT);
    $query->execute();
    respond(200, ['reports' => $query->fetchAll(PDO::FETCH_ASSOC), 'total' => $total,
        'pages' => max(1, (int) ceil($total / JOB_REVIEW_PAGE_SIZE))]);
}

function admin_resolve_job_review(bool $delete): void
{
    if (!require_method('POST') || need('admin') === null || ($body = json_body()) === null) {
        return;
    }
    $id = request_id($body['review_id'] ?? null, 'review_id');
    if ($id === null) {
        return;
    }
    $query = db()->prepare($delete
        ? 'DELETE FROM job_reviews WHERE id = ?'
        : 'UPDATE job_review_reports SET dismissed_at = CURRENT_TIMESTAMP WHERE review_id = ? AND dismissed_at IS NULL'
    );
    $query->execute([$id]);
    respond(200, ['ok' => true]);
}

return [
    'job_reviews' => 'list_job_reviews',
    'job_review_avatar' => 'job_review_avatar',
    'post_job_review' => 'post_job_review',
    'update_job_review' => 'update_job_review',
    'remove_job_review' => 'remove_job_review',
    'report_job_review' => 'report_job_review',
    'admin_job_review_reports' => 'list_job_review_reports',
    'admin_delete_job_review' => static fn () => admin_resolve_job_review(true),
    'admin_dismiss_job_review_report' => static fn () => admin_resolve_job_review(false),
];
