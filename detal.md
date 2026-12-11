# JobLink – Mô tả dự án

Website tìm việc làm trực tuyến. Ứng viên và nhà tuyển dụng chat 1-1 với nhau, tin nhắn được ký số, AI hỗ trợ dịch và đọc CV. Đây là đồ án cuối kỳ môn Lập trình mạng.

## 1. Mục tiêu và yêu cầu của thầy

| Yêu cầu | Cách đáp ứng |
|---|---|
| Bảo mật, cyber security | Băm mật khẩu bcrypt, prepared statement chống SQL injection, khóa tài khoản khi nhập sai, nhật ký đăng nhập, escape HTML chống XSS |
| Chat bằng socket, tin nhắn ký số | socket.io (Node.js), chữ ký ECDSA P-256 tạo và kiểm tra ngay trên trình duyệt |
| Có dùng AI | Google Gemini: dịch tin nhắn, tóm tắt CV, gợi ý việc làm |
| Đăng nhập độc lạ | Quét khuôn mặt bằng webcam (face-api.js) |

## 2. Công nghệ

- **Frontend:** React và Tailwind CSS, dùng Vite để phát triển và build, tổ chức theo tính năng trong `client/features/`
- **Backend:** PHP chạy trên XAMPP, với `server/api.php` điều phối đến từng tính năng
- **Database:** MySQL
- **Server socket:** Node.js + socket.io + mysql2
- **Thư viện web:** `face-api.js` (nhận diện khuôn mặt), Web Crypto API (ký số)
- **AI:** Google Gemini API, gọi từ PHP

## 3. Ba vai trò

**Ứng viên (candidate)**
- Xem danh sách việc đã được duyệt
- Lưu tin yêu thích, ứng tuyển
- Tải CV (PDF), nhận gợi ý việc làm từ AI
- Chat với nhà tuyển dụng

**Nhà tuyển dụng (recruiter)**
- Đăng tin tuyển dụng (chờ admin duyệt)
- Xem danh sách ứng viên của từng tin
- Bấm "Tóm tắt CV bằng AI"
- Chat với ứng viên

**Quản trị viên (admin)**
- Duyệt hoặc từ chối tin tuyển dụng
- Khóa hoặc mở khóa người dùng
- Xem nhật ký đăng nhập

Admin được tạo sẵn trong `database.sql` (`admin` / `admin123`). Quản trị viên có thể xác nhận cấp vai trò admin cho tài khoản ứng viên hoặc nhà tuyển dụng trong tab **Tài khoản**. Đăng ký công khai hỗ trợ vai trò ứng viên và nhà tuyển dụng.

## 4. Chức năng chính

### 4.1 Đăng ký và đăng nhập
- Đăng ký bằng họ và tên, ngày sinh, tên đăng nhập, mật khẩu tối thiểu 6 ký tự, email và số điện thoại. Người dùng chọn vai trò ứng viên hoặc nhà tuyển dụng. Tuổi được tính từ ngày sinh theo ngày hiện tại tại Việt Nam và hiển thị trong Hồ sơ. Tài khoản mới dùng tiếng Việt theo mặc định.
- Đăng nhập bằng tên đăng nhập và **mật khẩu**. Hệ thống lấy vai trò từ tài khoản đã lưu.
- **Hồ sơ** mở vào **Thông tin cá nhân**. Ứng viên dùng hàng tab để chuyển giữa thông tin cá nhân, CV, tài liệu, việc đã lưu và việc đã ứng tuyển.
- Trong **Thông tin cá nhân → Đăng ký khuôn mặt**, người dùng có thể bật phương thức **khuôn mặt** cho các lần đăng nhập sau. Camera chạy trên localhost hoặc HTTPS. Trình duyệt gửi vector 128 số và PHP xác minh khoảng cách Euclid nhỏ hơn 0,5 với mẫu đã lưu.
- Khi đăng nhập bằng khuôn mặt, khung hình có vùng căn mặt. Trong khoảng 5–6 giây, trình duyệt kiểm tra số khuôn mặt trong hình và chỉ tạo vector từ vùng trong khung nếu có đúng một khuôn mặt ở đúng vị trí. Mỗi lượt quét gửi tối đa một yêu cầu xác thực.
- Trong **Thông tin cá nhân → Ảnh đại diện**, người dùng chọn ảnh JPG, PNG hoặc WebP tối đa 10 MiB và căn khung trước khi lưu vào tài khoản.
- Trong **Chỉnh sửa hồ sơ**, người dùng có thể cập nhật họ và tên, ngày sinh, email và số điện thoại. Tuổi hiển thị theo ngày sinh. Họ và tên đã lưu hiển thị trên thẻ tài khoản.
- Nhập sai 5 lần thì khóa 5 phút. Mọi lần đăng nhập đều ghi vào `login_logs`.

### 4.2 Chat 1-1 có ký số
1. Khi kết nối chat lần đầu sau khi đăng nhập, trình duyệt tạo cặp khóa ECDSA riêng cho tài khoản. **Khóa riêng** lưu trong `localStorage`, **khóa công khai** gửi lên server.
2. Người gửi ký chuỗi `from|to|ts|text` bằng khóa riêng, rồi gửi qua socket.
3. Server Node chuyển tin cho người nhận (nếu đang online) và lưu vào MySQL.
4. Người nhận lấy khóa công khai của người gửi để kiểm tra chữ ký, hiện ✔ hợp lệ hoặc ✖ không hợp lệ.
5. Ứng viên và nhà tuyển dụng xem lịch sử, trạng thái trực tuyến và đang gõ trong trang **Tin nhắn** hoặc ô chat nổi. Ứng viên có thể mở chat với nhà tuyển dụng từ chi tiết việc làm.

Chữ ký xác thực chính nội dung hiển thị trong bong bóng chat. Khi dùng lệnh `@dịch`, client lấy bản dịch trước, rồi ký và gửi bản dịch.

### 4.3 AI Gemini
- **Dịch tin nhắn:** gõ `@` và chọn **Dịch tin nhắn**, hoặc nhập `@dịch-tiếng anh xin chào bạn`. Với tên ngôn ngữ tùy chọn, dùng dấu hai chấm trước nội dung, ví dụ `@dịch-Tiếng Ý: Xin chào bạn`. Cả hai bên thấy bản dịch đã ký.
- **Phân tích CV trong chat:** nhà tuyển dụng chọn **Phân tích CV ứng viên** từ menu `@`. PHP kiểm tra ứng viên đã nộp đơn vào tin của nhà tuyển dụng, rồi trả học vấn, kỹ năng và kinh nghiệm. Kết quả hiển thị riêng trong phiên chat của nhà tuyển dụng. Lệnh và kết quả không được lưu vào lịch sử tin nhắn.
- **Gợi ý việc làm:** AI đọc CV của ứng viên, chọn tối đa 3 tin phù hợp và nêu lý do.

### 4.4 Chức năng nhỏ
- Lưu tin yêu thích
- Giao diện tiếng Việt với nút chuyển chế độ sáng và tối trên thanh điều hướng
- Nhật ký bảo mật cho admin

### 4.5 Đánh giá việc làm

Khách có thể đọc đánh giá trên tin đã duyệt và lọc theo số sao. Mỗi mức sao hiển thị tổng số đánh giá tương ứng. Ứng viên, nhà tuyển dụng và quản trị viên có thể đăng một đánh giá gồm 1–5 sao và bình luận cho mỗi tin. Đánh giá hiển thị tên, ảnh và vai trò hiện tại của người viết.

Người viết có thể đổi số sao, sửa bình luận hoặc xóa đánh giá của mình. Gemini kiểm tra nội dung khi đăng hoặc khi nội dung bình luận thay đổi. Chủ tin có thể gửi lý do báo cáo. Tab **Xử lý bình luận** hiển thị nội dung và lý do cho quản trị viên, với thao tác bỏ qua báo cáo hoặc xóa bình luận. Quản trị viên cũng có thể xóa đánh giá của người khác từ trang chi tiết.

## 5. Cơ sở dữ liệu

| Bảng | Nội dung |
|---|---|
| `users` | id, username, full_name, birth_date, email, phone, pass (bcrypt), role, lang, face (JSON 128 số), pubkey, cv, fails, locked_until, locked |
| `user_avatars` | user_id, image (JPEG), crop (JSON gồm x, y và zoom) |
| `jobs` | id, recruiter_id, title, company, description, cover_image (tên ảnh tùy chọn), is_demo, status (pending/approved/rejected/hidden) |
| `job_reviews` | id, job_id, author_id, rating (1–5), comment, created. Mỗi tài khoản có tối đa một đánh giá trên một tin. |
| `job_review_reports` | review_id, reporter_id, reason, created, dismissed_at. Báo cáo thuộc về bình luận và được xóa cùng bình luận. |
| `favorites` | user_id, job_id, saved_at (thời điểm lưu, có thể trống với tin đã lưu trước migration) |
| `applications` | job_id, user_id, files (CV và tài liệu đã nộp), review_status, interview_at, interview_format, created |
| `profile_documents` | id, user_id, category, name, stored, mime, url, size, created |
| `messages` | from_id, to_id, text, ts, sig, recalled, violation_number |
| `system_messages` | recipient_id, job_id, job_title, reason, created, read_at |
| `login_logs` | username, method (password/face), ok, ip, created |

## 6. Các API (`api.php?a=...`)

| Nhóm | Action |
|---|---|
| Tài khoản (`auth`) | `register`, `login`, `face_login`, `me`, `update_profile`, `avatar`, `enroll_face`, `logout`, `set_key` |
| Việc làm (`jobs`) | `jobs`, `my_jobs`, `job_add` |
| Tin yêu thích (`favorites`) | `fav` |
| Ứng tuyển (`applications`) | `apply`, `apply_options`, `application_file`, `applicants`, `my_applications`, `review_application` |
| CV và tài liệu (`cv`) | `upload_cv`, `my_cv`, `my_cv_file`, `remove_cv`, `profile_documents`, `profile_document`, `remove_document` |
| AI (`ai`) | `summarize_cv`, `suggest_jobs`, `translate`, `translate_draft`, `moderate_chat` (nội bộ) |
| Chat (`chat`) | `users`, `history`, `system_messages`, `read_system_messages` |
| Quản trị (`admin`) | `admin_overview`, `admin_jobs`, `job_status`, `admin_postings`, `job_visibility`, `admin_users`, `admin_grant_role`, `admin_lock`, `admin_logs`, `admin_chat_reports`, `admin_chat_violations` |
| Đánh giá việc làm (`reviews`) | `job_reviews`, `job_review_avatar`, `post_job_review`, `update_job_review`, `remove_job_review`, `report_job_review`, `admin_job_review_reports`, `admin_delete_job_review`, `admin_dismiss_job_review_report` |

Action yêu cầu đăng nhập hoặc vai trò gọi `need(...)` trước khi xử lý. Đăng ký, đăng nhập và xem tin đã duyệt là các action công khai.

## 7. Cấu trúc thư mục

```
joblink/
├── client/
│   ├── index.html              trang chính của Vite
│   ├── app.jsx                 điểm vào React
│   ├── package.json            phụ thuộc và lệnh npm
│   ├── vite.config.js          cấu hình Vite, Tailwind và proxy API
│   ├── public/job-covers/       ảnh minh họa cho tin mẫu
│   ├── shared/
│   │   ├── api.js              gọi API PHP
│   │   ├── AppHeader.jsx       menu theo vai trò và nút sáng/tối
│   │   ├── navigation.js       tuyến hash và danh sách quyền giao diện
│   │   ├── style.css           Tailwind CSS và kiểu dùng chung
│   │   └── i18n/               bản dịch giao diện
│   └── features/
│       ├── auth/
│       ├── jobs/
│       ├── favorites/
│       ├── applications/
│       ├── cv/
│       ├── ai/
│       ├── chat/
│       └── admin/
└── server/
    ├── api.php                 điểm vào HTTP
    ├── config.php              cấu hình dùng chung
    ├── database.sql            lược đồ và tài khoản admin
    ├── migrations/             cập nhật lược đồ cho cơ sở dữ liệu cũ trên XAMPP
    ├── seeds/                  script thêm tin mẫu và nguồn ảnh
    ├── uploads/                lưu tệp CV
    ├── shared/http.php          xử lý JSON và phương thức HTTP dùng chung
    └── features/
        ├── auth/               routes.php, accounts.php, session.php, avatar.php
        ├── jobs/routes.php
        ├── favorites/routes.php
        ├── applications/routes.php
        ├── cv/routes.php
        ├── ai/routes.php
        ├── chat/
        │   ├── routes.php
        │   └── socket-server/  tiến trình Socket.IO
        ├── admin/routes.php
        └── reviews/routes.php
```

Component và logic giao diện của mỗi tính năng nằm trong `client/features/<tính-năng>/`. Phần PHP tương ứng nằm trong `server/features/<tính-năng>/`. Apache chặn truy cập trực tiếp đến `server/features/` và `server/uploads/`.

Frontend gọi `server/api.php?a=<action>` qua `client/shared/api.js`. Vite chuyển tiếp yêu cầu tới Apache khi phát triển. Bản build trong `client/dist/` gọi PHP trực tiếp qua cùng origin. `api.php` đọc `routes.php` của từng tính năng để tìm hàm xử lý. Action đang chờ triển khai trả HTTP 501. Bộ điều phối trả HTTP 400 nếu thiếu tên action và HTTP 404 nếu tên action không tồn tại. Phần chat thời gian thực kết nối đến Socket.IO ở cổng 3000.

Khi mở frontend, API `me` xác định menu theo vai trò. HTTP 401 hiển thị menu dành cho khách. Các tuyến dùng URL hash như `#/jobs` và `#/admin/jobs` để mở trực tiếp hoặc dùng lịch sử trình duyệt. PHP tiếp tục kiểm tra quyền cho từng API. Giao diện dùng tiếng Việt. Chế độ sáng hoặc tối được lưu theo trình duyệt.

### 7.1 Cách triển khai một tính năng

1. Viết và kiểm thử toàn bộ các tính năng phía server theo [works.md](works.md). Đặt hàm xử lý trong `server/features/` và đăng ký hàm trong `routes.php` của tính năng.
2. Khi server hoàn tất, đặt component React của từng tính năng vào thư mục cùng tên dưới `client/features/`, dùng utility Tailwind CSS rồi nối vào `client/app.jsx`.
3. Chạy thử luồng từ giao diện qua API đến cơ sở dữ liệu trên XAMPP, gồm cả trường hợp được phép và bị từ chối.

### 7.2 Cách gọi API tài khoản

| Action | Phương thức | Dữ liệu gửi |
|---|---|---|
| `register` | POST | `full_name` (tối đa 100 ký tự), `birth_date` (YYYY-MM-DD, không sau ngày hiện tại), `username`, `password`, `email`, `phone`, `role` (`candidate` hoặc `recruiter`), `lang` (mặc định `vi`) |
| `login` | POST | `username`, `password` |
| `face_login` | POST | `username`, `face` |
| `me` | GET | Cookie phiên nhận được khi đăng nhập |
| `update_profile` | POST | Cookie phiên và các trường cần sửa trong `full_name`, `birth_date`, `email`, `phone`. Áp dụng quy tắc kiểm tra dữ liệu của đăng ký và trả `user` đã cập nhật của phiên hiện tại. |
| `avatar` | GET | Cookie phiên. Trả `avatar: null` hoặc ảnh JPEG dạng data URL, kích thước và khung của tài khoản đang đăng nhập. |
| `avatar` | POST | Cookie phiên và `multipart/form-data` gồm `image` (JPEG tối đa 1 MiB, mỗi chiều tối đa 1024 px) và `crop` (JSON, `x` và `y` từ 0 đến 100, `zoom` từ 1 đến 3). Trả `ok: true`. |
| `enroll_face` | POST | Cookie phiên và `face` (128 số hữu hạn). Trả `{ "face_registered": true }` khi lưu thành công và HTTP 409 nếu đã có mẫu |
| `logout` | POST | Cookie phiên và đối tượng JSON rỗng `{}` |

Các yêu cầu POST tài khoản ngoài `avatar` dùng `Content-Type: application/json`. Đăng ký thành công trả HTTP 201 và thông tin tài khoản. Đăng nhập sau đó trả HTTP 200 và cookie phiên. Thông tin tài khoản trả về gồm `id`, `username`, `full_name`, `birth_date`, `age`, `role`, `lang`, `email`, `phone` và `face_registered`. Họ tên, ngày sinh, tuổi, email và số điện thoại có thể là `null` ở tài khoản cũ. API tính `age` từ `birth_date` khi trả thông tin. Số điện thoại được lưu với 8–15 chữ số và dấu `+` nếu có. `register` trả HTTP 400 khi gửi kèm `face`. `enroll_face` chỉ lưu mẫu cho chính tài khoản có phiên hợp lệ.

### 7.3 Cách gọi API việc làm, quản trị, yêu thích và ứng tuyển

Các action vẫn dùng `server/api.php?a=<action>`. API theo vai trò dùng cookie phiên. Tham số của POST được gửi dưới dạng JSON với `Content-Type: application/json`.

| Action | Phương thức | Quyền | Dữ liệu gửi và kết quả |
|---|---|---|---|
| `jobs` | GET | Công khai | `jobs` gồm các tin đã duyệt |
| `my_jobs` | GET | Nhà tuyển dụng | `jobs` gồm các tin do tài khoản này đăng |
| `job_add` | POST | Nhà tuyển dụng | Gửi `title`, `company`, `description`. Trả HTTP 201 với `job_id` và `status` là `pending` |
| `admin_overview` | GET | Admin | `stats` gồm số tài khoản theo vai trò, tài khoản khóa thủ công, tin theo trạng thái, hồ sơ ứng tuyển, tài khoản bị báo cáo và lượt đăng nhập trong 7 ngày qua |
| `admin_jobs` | GET | Admin | `jobs` gồm tin chờ duyệt, đã duyệt và đã từ chối cùng `recruiter_username` |
| `admin_postings` | GET | Admin | Danh sách tin đang hiển thị và tin đã ẩn. Tin đã ẩn có thêm lý do và thời điểm ẩn |
| `job_visibility` | POST | Admin | Gửi `job_id`, `hidden` và `reason` từ 1 đến 1.000 ký tự khi ẩn. Trả trạng thái `hidden` hoặc `approved` |
| `job_status` | POST | Admin | Gửi `job_id` và `status` (`approved` hoặc `rejected`). Trả trạng thái sau khi cập nhật |
| `admin_users` | GET | Admin | `users` gồm tên đăng nhập, họ và tên, vai trò, ngôn ngữ và trạng thái khóa |
| `admin_grant_role` | POST | Admin | Gửi `user_id` để chuyển tài khoản sang vai trò `admin`. Trả `user_id` và `role` |
| `admin_lock` | POST | Admin | Gửi `user_id` và `locked` (`true`, `false`, `1` hoặc `0`). Trả `user_id` và `locked` |
| `admin_logs` | GET | Admin | `logs` gồm nhật ký đăng nhập mới nhất trước |
| `fav` | GET | Ứng viên | `jobs` gồm tin đã duyệt mà ứng viên đã lưu và `saved_at`, sắp xếp theo thời điểm lưu mới nhất |
| `fav` | POST | Ứng viên | Gửi `job_id` và `saved` (mặc định `true`; gửi `false` để bỏ lưu). Trả `job_id` và `saved` |
| `apply` | POST | Ứng viên | Gửi `job_id` của tin đã duyệt. Trả HTTP 201 với `job_id` và `applied: true`. Ứng tuyển trùng trả HTTP 409 |
| `apply_options` | GET | Ứng viên | Gửi `job_id`. Trả `applied` và `documents` (tên tài liệu và trạng thái `required`) |
| `application_file` | GET | Ứng viên đã nộp hoặc nhà tuyển dụng sở hữu tin | Gửi `job_id`, `user_id` và `file` (vị trí bắt đầu từ 1). Trả đúng tệp đã lưu trong hồ sơ |
| `applicants` | GET | Nhà tuyển dụng sở hữu tin | Gửi `job_id` trên URL. `applicants` gồm `user_id`, `username`, `lang`, `created` và `has_cv` (0 hoặc 1) |
| `my_applications` | GET | Ứng viên | Trả CV và tài liệu đã gửi, thông tin việc làm, trạng thái hồ sơ và lịch phỏng vấn của tài khoản hiện tại |
| `review_application` | POST | Nhà tuyển dụng sở hữu tin | `job_id`, `user_id`, `status` thuộc `submitted`, `reviewing`, `interview`, `rejected`. Khi mời phỏng vấn, gửi thêm `interview_at` dạng `YYYY-MM-DDTHH:mm` theo giờ Việt Nam và `interview_format` |

`job_add` giới hạn tiêu đề và tên công ty ở 255 ký tự, mô tả ở 65.535 byte. Lưu lại hoặc bỏ lưu lại cùng một tin giữ trạng thái `saved` đã yêu cầu. Mở khóa thủ công cũng đặt lại số lần đăng nhập sai và thời hạn khóa tạm. Admin đang đăng nhập không thể tự khóa mình.

API cần đăng nhập trả HTTP 401 khi phiên thiếu hoặc hết hiệu lực và HTTP 403 khi sai vai trò. `applicants` trả HTTP 404 nếu tin không tồn tại hoặc thuộc nhà tuyển dụng khác. `apply` và thao tác lưu mới qua `fav` trả HTTP 404 nếu tin không còn được duyệt.

Trang **Việc làm** tìm theo từ khóa và địa điểm trong danh sách tin đã duyệt. Bộ lọc và thông tin trên thẻ dùng các trường có trong mô tả tin. Trang hiện sáu kết quả đầu tiên và cho phép xem thêm. Tuyến `#/jobs/<id>` mở chi tiết của một tin trong danh sách đó. Nhà tuyển dụng gửi tin từ **Đăng tin** và theo dõi kết quả trong **Tin đã đăng**.

Trang **Quản lý** (`#/admin`) có các tab **Tổng quan**, **Duyệt tin**, **Tin hiện có**, **Tài khoản**, **Vi phạm chat** và **Nhật ký**. Tổng quan hiển thị số liệu hệ thống. Tab **Tài khoản** lọc theo vai trò và tìm theo họ tên hoặc tên đăng nhập. Các đường dẫn quản trị mở trực tiếp tab tương ứng.

Admin có thể ẩn tin đã duyệt tại **Tin hiện có** và nhập lý do. Hệ thống lưu trạng thái tin và thông báo cho nhà tuyển dụng trong cùng một giao dịch. Tin đã ẩn ngừng xuất hiện trên trang việc làm, tin đã lưu và gợi ý việc làm. Hồ sơ đã nộp vẫn xem được. Admin có thể hiện lại tin từ danh sách **Đã ẩn**.

Danh sách do `jobs`, `my_jobs`, `admin_jobs` và `fav` trả về có thêm `cover_image` và `is_demo`. Giao diện dùng hai trường này để hiển thị ảnh minh họa và nhãn **Tin mẫu**.

Ứng viên mở **Ứng tuyển ngay** để dùng CV đã lưu trên web hoặc chọn PDF/DOCX từ máy, đính kèm tài liệu theo tin rồi gửi. Khi gửi `multipart/form-data`, `apply` nhận `job_id` cùng `draft` (bản CV web JSON) hoặc `cv` (tệp). Tài liệu thêm vào `attachments[index]`. Tài liệu có nhãn **Bắt buộc** cần tệp tương ứng, nếu thiếu trả HTTP 422. Mỗi tệp PDF/DOCX tối đa 5 MiB, toàn yêu cầu tối đa 32 MiB.

Hồ sơ được lưu riêng theo từng lần ứng tuyển. Nhà tuyển dụng sở hữu tin mở **Xem ứng viên** để xem CV web hoặc tải các tệp ứng viên đã nộp. Trang **Tin đã lưu** hiển thị các tin còn được duyệt và cho phép bỏ lưu. Nếu server trả HTTP 409 khi nộp đơn, giao diện báo ứng viên đã ứng tuyển trước đó.

Trang **Tin đã lưu** lọc theo từ khóa, ngành nghề và hạn nộp. Tin có hạn nộp trong 7 ngày, tính theo ngày Việt Nam, xuất hiện ở mục **Sắp hết hạn**. Tin ghi hạn nộp bằng ngày hợp lệ trong quá khứ hiện nhãn **Đã hết hạn**. Tin cũ thiếu `saved_at` giữ thứ tự theo mã tin. Ứng viên có thể mở popup nộp hồ sơ, chat với nhà tuyển dụng hoặc gọi `suggest_jobs` để xem gợi ý từ CV PDF.

### 7.4 API tải CV

`GET server/api.php?a=my_cv` trả `has_cv`, dung lượng và thời điểm cập nhật PDF cho ứng viên đang đăng nhập. Tab **CV của tôi** xem PDF qua `my_cv_file` và xóa qua `remove_cv`. Ảnh đại diện được quản lý trong **Thông tin cá nhân**.

**Kho tài liệu** gọi `GET profile_documents` để liệt kê tài liệu và số hồ sơ đã dùng. `POST profile_documents` nhận `category` và tệp `document` (PDF, JPG, PNG hoặc WebP tối đa 10 MiB), hoặc JSON gồm `category`, `name` và `url` cho liên kết HTTP/HTTPS. `GET profile_document` xem tệp và `POST remove_document` xóa tài liệu theo `id`. Tệp được bảo vệ theo tài khoản. Chọn tài liệu từ kho khi ứng tuyển gửi `library[index]` bằng ID tài liệu. Hồ sơ giữ bản sao của tệp đã gửi, kể cả khi ứng viên xóa bản gốc trong kho.

Ứng viên gửi `POST server/api.php?a=upload_cv` dưới dạng `multipart/form-data` với một tệp trong trường `cv`. Tệp phải có đuôi `.pdf`, MIME `application/pdf` và dung lượng tối đa 5 MiB. API trả `{"has_cv":true}` khi lưu thành công, HTTP 413 khi quá dung lượng và HTTP 415 khi sai loại tệp.

Trong **Tạo CV**, ứng viên chọn mẫu và xem trước trên khổ A4. CV mới có sẵn họ và tên, ngày sinh, email và số điện thoại từ Hồ sơ. Khi mở bản nháp cũ để chỉnh sửa, trình chỉnh sửa bổ sung các trường cá nhân còn trống cho đến khi ứng viên lưu lại CV. **Lưu bản nháp** lưu nội dung theo tài khoản trong trình duyệt, bao gồm thông tin đã sửa hoặc xóa trên CV. **CV của tôi** liệt kê các CV web của trình duyệt hiện tại và cho phép chọn CV mặc định khi ứng tuyển. **Xuất PDF** mở cửa sổ in để lưu CV dưới dạng PDF.

Trong **Tạo CV → Cá nhân → Ảnh trên CV**, ứng viên có thể dùng ảnh Hồ sơ hoặc chọn ảnh từ máy. Khung ảnh CV được lưu riêng trong bản nháp. Bản xem trước và PDF dùng phần ảnh đã cắt theo khung này.

Mỗi ứng viên có một CV hiện hành, tải lên qua **Tạo CV → Tải CV có sẵn**. Khi tải tệp mới, server ghi tên tệp mới vào `users.cv` rồi dọn tệp cũ. Tên tệp được tạo ngẫu nhiên và lưu trong `server/uploads/`, nơi Apache chặn truy cập trực tiếp.

### 7.5 API và sự kiện chat

| Action | Phương thức | Dữ liệu gửi và kết quả |
|---|---|---|
| `set_key` | POST | Gửi `pubkey` là khóa công khai ECDSA P-256 xuất dạng SPKI, mã hóa base64url không đệm. Trả `ok: true` |
| `users` | GET | Trả `users` gồm tài khoản thuộc vai trò khác và chưa bị khóa, `pubkey` của từng tài khoản, `socket_token` và `socket_expires` (Unix giây) |
| `history` | GET | Gửi `user_id` trên URL. Trả `messages` của đúng hai người, theo thứ tự lưu |
| `system_messages` | GET | Trả số tin hệ thống chưa đọc của nhà tuyển dụng hoặc admin. Thêm `history=1` để xem nội dung |
| `read_system_messages` | POST | Gửi `through_id` là mã tin mới nhất đã mở. Đánh dấu các tin thuộc tài khoản đến mã đó là đã đọc |

Ba API dùng cookie phiên của ứng viên, nhà tuyển dụng hoặc quản trị viên. Các tài khoản thuộc vai trò khác nhau có thể nhắn trực tiếp. Lịch sử chỉ mở cho người tham gia cuộc trò chuyện. Kết nối Socket.IO tới `http://127.0.0.1:3000` với `auth: { token: socket_token }`. Token hết hạn sau 5 phút. Khi hết hạn, client lấy token mới từ `users` rồi kết nối lại. Khi đăng xuất, client ngắt kết nối chat.

Nhà tuyển dụng mở **Tin nhắn → Hệ thống JobLink** để xem tên tin bị ẩn và lý do. Thông báo được lưu khi người nhận ngoại tuyến. Sau khi được cấp quyền admin, tài khoản vẫn đọc được các thông báo đã gửi cho mình. Trình duyệt cập nhật hộp thư mỗi 10 giây khi trang đang hiển thị và lấy nội dung ngay khi mở hộp thư.

| Sự kiện | Dữ liệu |
|---|---|
| `message:send` | Client gửi `to_id`, `ts` (Unix mili giây), `text` (tối đa 8 KiB UTF-8) và `sig` |
| `message:new` | Server gửi tin đến các kết nối của hai người. Tin bị che có `masked`, `text` là `****` và `sig` là `null`. Chỉ người gửi nhận `violation_number` |
| `message:recall` | Người gửi xác nhận và gửi `message_id` (chuỗi) để thu hồi |
| `message:recalled` | Hai bên nhận cùng mã tin với `recalled` và nội dung rỗng (`text: null`) |
| `moderation:report` | Báo cho các kết nối của quản trị viên khi tài khoản vi phạm quá ba lần |
| `typing` | Client gửi `to_id` và `typing` (boolean). Người nhận nhận `from_id` và `typing` |
| `presence:snapshot` | Server gửi `user_ids` đang online thuộc vai trò khác sau khi kết nối |
| `presence:update` | Server gửi `user_id` và `online` khi người dùng thuộc vai trò khác đổi trạng thái |

Ký SHA-256 với ECDSA P-256 trên UTF-8 của chuỗi `from|to|ts|text`. `sig` là chữ ký 64 byte dạng `r‖s`, mã hóa base64url không đệm. Server lấy `from_id` từ kết nối đã xác thực, kiểm tra chữ ký rồi lưu và gửi sự kiện. Gửi lại cùng tin đã ký trả về cùng `id`. Sự kiện gửi tin phản hồi `{ok: true, message}` hoặc `{ok: false, error}` qua callback.

Máy chủ dùng Gemini 3.5 Flash-Lite rà soát tin đã ký trước khi chuyển tiếp. Socket.IO có thể dùng lại kết quả thành công trong tối đa hai phút khi cùng tài khoản gửi nội dung giống hệt. Khi rà soát gián đoạn, người gửi giữ bản nháp để thử lại. Cả hai bên thấy dấu `****` với tin vi phạm. Người gửi nhận cảnh báo và số lần vi phạm tích lũy trên tài khoản. Lần thứ tư trở đi xuất hiện trong **Vi phạm chat**. Quản trị viên dùng `GET admin_chat_reports` để xem các tài khoản đã được báo cáo và `GET admin_chat_violations&user_id=<id>` để đọc nội dung gốc của các tin vi phạm. Khóa tài khoản qua `admin_lock`.

Thu hồi giữ lại mã tin để hiển thị thông báo trong lịch sử. Nội dung gốc của tin vi phạm được giữ để quản trị viên đối chiếu sau khi có báo cáo. API dịch tin nhắn chỉ đọc được các tin còn hiển thị nội dung gốc.

### 7.6 API Gemini

Client gửi POST với `Content-Type: application/json` và cookie phiên. `translate_draft` dùng ngôn ngữ chỉ định trong yêu cầu. Các action khác của client dùng ngôn ngữ tài khoản của người gọi (`vi`, `en`, `ja` hoặc `ko`).

| Action | Quyền | Dữ liệu gửi | Kết quả HTTP 200 |
|---|---|---|---|
| `translate` | Người gửi hoặc người nhận của tin nhắn | `message_id` là ID từ chat hoặc lịch sử | `message_id`, `lang` và `translation` |
| `translate_draft` | Ứng viên, nhà tuyển dụng hoặc quản trị viên | `language` là tên hoặc mã ngôn ngữ, `text` là nội dung tối đa 8 KiB | `translation` |
| `summarize_cv` | Nhà tuyển dụng sở hữu tin có đơn ứng tuyển | `user_id` của ứng viên, có thể kèm `job_id` để giới hạn vào một tin cụ thể | `summary` gồm các mảng chuỗi `education`, `skills` và `experience` |
| `suggest_jobs` | Ứng viên đã tải CV | Đối tượng JSON rỗng `{}` | `suggestions` gồm tối đa 3 mục với `job_id`, `title`, `company` và `reason` |
| `moderate_chat` | Socket.IO trên loopback, xác thực HMAC bằng `JOBLINK_SOCKET_SECRET` | `text` là nội dung tối đa 8 KiB | `sensitive` (boolean) |

API dịch đọc tin gốc từ MySQL và trả bản dịch riêng. Hai tác vụ CV gửi PDF đến Gemini theo quyền truy cập của người gọi. Gợi ý việc làm xét tối đa 50 tin đã duyệt mới nhất, dùng tối đa 1.000 ký tự mô tả mỗi tin và kiểm tra lại trạng thái duyệt trước khi trả kết quả.

API trả HTTP 400 khi tham số sai, 401 khi thiếu phiên, 403 khi sai vai trò và 404 khi tài khoản không có quyền xem đối tượng cụ thể hoặc chưa có CV. Các lỗi từ Gemini được trả qua `error` bằng tiếng Việt, với HTTP 502 cho phản hồi lỗi hoặc sai định dạng, 503 khi thiếu cấu hình hay hết hạn mức, và 504 khi quá thời gian chờ.

### 7.7 API đánh giá việc làm

| Phương thức và action | Quyền | Tham số |
|---|---|---|
| GET `job_reviews` | Công khai khi tin đã duyệt | `job_id`, `page` và `rating` (1–5) tùy chọn. Trả tối đa 10 đánh giá theo bộ lọc, điểm trung bình và số lượng của từng mức sao. Nếu tài khoản đăng nhập có đánh giá, `my_review` luôn trả đánh giá đó để chỉnh sửa. |
| GET `job_review_avatar` | Công khai khi đánh giá còn hiển thị | `id` của đánh giá. Trả ảnh JPEG hiện tại nếu có. |
| POST `post_job_review` | Tài khoản đã đăng nhập | `job_id`, `rating` (1–5), `comment` (tối đa 2.000 ký tự) |
| POST `update_job_review` | Người viết đánh giá trên tin đang hiển thị | `review_id`, `rating` (1–5), `comment` (tối đa 2.000 ký tự) |
| POST `remove_job_review` | Người viết đánh giá | `review_id` |
| POST `report_job_review` | Chủ tin đang hiển thị | `review_id`, `reason` (tối đa 1.000 ký tự) |
| GET `admin_job_review_reports` | Quản trị viên | `page` tùy chọn. Trả các báo cáo đang chờ xử lý. |
| POST `admin_delete_job_review` hoặc `admin_dismiss_job_review_report` | Quản trị viên | `review_id` |

Các yêu cầu POST gửi JSON và dùng cookie phiên. `post_job_review` trả HTTP 201 khi đăng và HTTP 409 khi tài khoản đã đánh giá tin. Khi đăng hoặc đổi nội dung bình luận, API trả HTTP 422 nếu Gemini phát hiện nội dung không phù hợp. Nếu kiểm tra AI gặp lỗi, giao diện giữ bản nháp để người viết thử lại.

## 8. Cách chạy

1. Chép thư mục `joblink` vào `C:\xampp\htdocs\`, bật Apache và MySQL.
2. Mở phpMyAdmin và chọn cơ sở dữ liệu `joblink`. Nếu chưa có cơ sở dữ liệu này, import `server/database.sql`. Với cơ sở dữ liệu đã có từ trước, chạy các tệp trong `server/migrations/` theo thứ tự số.
3. Đặt cùng giá trị `JOBLINK_SOCKET_SECRET` (tối thiểu 32 byte) trong môi trường của Apache/PHP và của terminal chạy Node.js. Khởi động lại Apache để nạp cấu hình mới.
4. Vào `server/features/chat/socket-server/`, chạy `npm.cmd ci` rồi `npm.cmd start` trên PowerShell. Thêm origin của client vào `JOBLINK_WEB_ORIGINS` khi dùng Vite hoặc đổi cổng Apache. Có thể đặt `VITE_JOBLINK_SOCKET_URL` khi chạy hoặc build client để đổi địa chỉ Socket.IO.
5. Dùng Node.js 20.19+ (nhánh 20) hoặc 22.12 trở lên. Trong `client/`, chạy `npm.cmd ci`, sau đó `npm.cmd run dev` và mở địa chỉ Vite in ra (mặc định `http://localhost:5173`).
6. Để chạy frontend qua Apache, chạy `npm.cmd run build` trong `client/`, rồi mở `http://localhost/joblink/client/dist/`. Apache chuyển địa chỉ `http://localhost/joblink/client/index.html` đến bản build.

Để thêm dữ liệu thử nghiệm, chạy `C:\xampp\php\php.exe server/seeds/demo_jobs.php` từ thư mục dự án. Script đăng 30 tin đã duyệt dưới tài khoản nhà tuyển dụng `joblink_demo_recruiter`, tạo mật khẩu ngẫu nhiên khi tài khoản mới được tạo. Tên doanh nghiệp và mức lương trong bộ mẫu là giả định. Mô tả công việc tham khảo [Occupational Outlook Handbook](https://www.bls.gov/ooh/). Từng ảnh minh họa tuân theo [giấy phép Pexels](https://www.pexels.com/license/) và có trang nguồn trong `server/seeds/demo_jobs.json`.

Để chạy AI, đặt `JOBLINK_GEMINI_KEY` trong môi trường của Apache/PHP rồi khởi động lại Apache. `server/config.php` đọc khóa và dùng model `gemini-3.8-flash` mặc định. Có thể đặt `JOBLINK_GEMINI_MODEL` để chọn model khác hỗ trợ PDF và đầu ra JSON có cấu trúc. [Tài liệu Gemini Interactions](https://aistudio.google.com/docs/interactions-overview)

## 9. Hạn chế đã biết

- Khóa riêng ký số nằm ở trình duyệt, nên phải dùng cùng một trình duyệt. Máy mới sẽ tạo khóa mới và tin cũ hiện ✖.
- Quét mặt chưa có chống giả mạo (ảnh, video). Đây là điểm có thể nâng cấp.
- Tin nhắn chưa mã hóa nội dung, chỉ ký số để đảm bảo toàn vẹn và xác thực người gửi.
- Cần internet để tải `face-api.js` và gọi Gemini.
