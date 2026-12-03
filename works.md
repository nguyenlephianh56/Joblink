# Thứ tự triển khai JobLink

Hoàn thành và kiểm thử toàn bộ phần server trước khi bắt đầu viết frontend trong `client/`. Trong giai đoạn server, gọi API trực tiếp bằng curl hoặc Postman và kiểm tra dữ liệu trên MySQL của XAMPP.

## Giai đoạn 1 · Server

1. [x] **Cơ sở dữ liệu** — tạo `joblink`, sáu bảng và tài khoản quản trị ban đầu.
2. [x] **Đăng ký, đăng nhập và phiên** — kết nối MySQL, triển khai `register`, `login`, `face_login`, `me`, `logout`, kiểm tra phân quyền dùng chung, khóa 5 phút sau 5 lần sai và ghi nhật ký đăng nhập.
3. [x] **Việc làm và quản trị** — triển khai `job_add`, `my_jobs`, `admin_jobs`, `job_status`, `jobs`, `admin_users`, `admin_lock` và `admin_logs`. Đã kiểm tra tin chỉ xuất hiện công khai sau khi được duyệt.
4. [x] **Tin yêu thích và ứng tuyển** — triển khai `fav`, `apply`, `applicants`. Đã kiểm tra quyền ứng viên, ứng tuyển trùng và quyền xem hồ sơ của nhà tuyển dụng sở hữu tin.
5. [x] **CV** — triển khai `upload_cv`. Đã kiểm tra phân quyền, tải và thay thế PDF, giới hạn dung lượng và chặn truy cập trực tiếp.
6. [x] **Chat** — triển khai `set_key`, `users`, `history` và Socket.IO. Đã kiểm tra token kết nối, chữ ký ECDSA, gửi lại, tin cho người offline, lịch sử riêng, trạng thái trực tuyến và đang gõ.
7. [x] **AI Gemini** — triển khai `translate`, `summarize_cv` và `suggest_jobs`. Đã kiểm tra phân quyền, định dạng kết quả và lỗi upstream bằng Gemini giả lập cục bộ.
8. [x] **Kiểm thử tích hợp server** — đã chạy các luồng ứng viên, nhà tuyển dụng và admin qua PHP, MariaDB và Socket.IO. Cách gọi API, dữ liệu trả về và lỗi được ghi trong `detal.md`.

Ngày 02/12/2026, đã kiểm tra 23 action trên Apache/XAMPP với dữ liệu mẫu. Cả ba API AI trả HTTP 200 qua Gemini thật với model `gemini-3.5-flash-lite`. Kiểm thử đăng nhập xác nhận mỗi lần chỉ trả một cookie phiên và ID phiên cũ bị vô hiệu hóa.

## Giai đoạn 2 · Client

Đã kiểm tra khung React và Tailwind CSS trên Vite và Apache/XAMPP. API `jobs` tải tin đã duyệt, API `me` xác định điều hướng theo phiên. Đã thử truy cập sai vai trò, đổi và lưu ngôn ngữ, cùng thao tác thử lại khi API lỗi. Xem `README.txt` để chạy frontend.

1. [x] **Khung ứng dụng** — nối API, xây điều hướng theo vai trò và thiết lập bản dịch Việt, Anh, Nhật, Hàn.
2. [x] **Tài khoản** — đăng ký bằng mật khẩu, email và số điện thoại, chọn vai trò ứng viên hoặc nhà tuyển dụng. Đã kiểm tra phiên, đăng xuất và luồng đăng ký khuôn mặt trong Hồ sơ rồi đăng nhập bằng khuôn mặt với camera ảo trên Chrome.
3. [x] **Việc làm và quản trị** — tìm và xem chi tiết tin đã duyệt, gửi tin và theo dõi trạng thái, duyệt hoặc từ chối, khóa hoặc mở khóa tài khoản và xem nhật ký. Đã kiểm tra các vai trò và trạng thái trên Chrome với API PHP.
4. [x] **Yêu thích, ứng tuyển và CV** — lưu và bỏ lưu tin, nộp đơn, xem ứng viên của từng tin và tải hoặc thay thế CV PDF. Đã kiểm tra ứng tuyển trùng, quyền theo vai trò và kiểm tra tệp trên Chrome với API PHP.
5. [x] **Chat** — làm trang Tin nhắn và ô chat nổi theo Figma, mở chat từ chi tiết việc làm, nối Socket.IO, lưu khóa riêng, ký và xác minh chữ ký trên trình duyệt. Đã kiểm tra gửi nhận giữa hai phiên Chrome, tin gửi khi người nhận ngoại tuyến, chữ ký sai, kết nối lại và giao diện điện thoại.
6. [ ] **AI và kiểm thử toàn hệ thống** — đã tích hợp lệnh dịch trước khi gửi và phân tích CV riêng tư trong chat. Còn giao diện gợi ý việc làm và kiểm thử toàn hệ thống trên XAMPP.
