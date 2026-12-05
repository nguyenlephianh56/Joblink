JOBLINK - hướng dẫn chạy
1. Chép thư mục joblink vào C:\xampp\htdocs\ và bật Apache, MySQL trong XAMPP.
2. Nếu chưa có cơ sở dữ liệu joblink, import server/database.sql trong phpMyAdmin. Tài khoản quản trị mặc định là admin / admin123.
   Nếu nâng cấp cơ sở dữ liệu cũ trên XAMPP, chạy các tệp SQL trong server/migrations/ theo thứ tự số trong phpMyAdmin.
3. Dùng Node.js 20.19+ (nhánh 20) hoặc 22.12 trở lên. Từ thư mục joblink, chạy cd client rồi npm.cmd ci.
4. Khi phát triển, chạy npm.cmd run dev và mở địa chỉ Vite in ra (mặc định http://localhost:5173). Vite chuyển tiếp API đến Apache ở http://127.0.0.1/joblink/.
5. Để mở qua Apache, chạy npm.cmd run build trong client rồi mở http://localhost/joblink/client/dist/. Địa chỉ cũ http://localhost/joblink/client/index.html cũng chuyển đến bản build.
6. Để thêm 30 tin tuyển dụng mẫu có ảnh, chạy C:\xampp\php\php.exe server/seeds/demo_jobs.php từ thư mục joblink. Lần chạy đầu in thông tin đăng nhập của nhà tuyển dụng mẫu. Chạy lại sẽ chỉ bổ sung tin còn thiếu.

Mã theo từng tính năng nằm trong client/features/ và server/features/.
API có điểm vào server/api.php?a=<action>. Danh sách action của từng tính năng nằm trong routes.php tương ứng. Action chờ triển khai trả HTTP 501. Xem works.md để theo dõi thứ tự làm server rồi đến client.

Để chạy chat, đặt JOBLINK_SOCKET_SECRET (tối thiểu 32 byte) giống nhau trong môi trường của Apache/PHP và terminal chạy Node.js. Khởi động lại Apache để nạp cấu hình.
Trong PowerShell, vào server/features/chat/socket-server/ rồi chạy npm.cmd ci và npm.cmd start. Máy chủ Socket.IO mặc định nghe tại http://127.0.0.1:3000.
Nếu chạy cả Vite và Apache trên cùng máy, đặt $env:JOBLINK_WEB_ORIGINS = 'http://localhost,http://127.0.0.1,http://localhost:5173,http://127.0.0.1:5173' trong terminal chạy Socket.IO. Nếu đổi địa chỉ máy chủ chat, đặt VITE_JOBLINK_SOCKET_URL khi chạy hoặc build client.
Ứng viên, nhà tuyển dụng và quản trị viên có thể mở Tin nhắn trên thanh điều hướng hoặc dùng ô chat nổi để nhắn với tài khoản thuộc vai trò khác. Ứng viên cũng có thể mở cuộc trò chuyện từ trang chi tiết việc làm.
Chat dùng Gemini để rà soát nội dung trước khi gửi. Đặt JOBLINK_GEMINI_KEY trong môi trường Apache/PHP rồi khởi động lại Apache. Nếu đường dẫn Apache khác /joblink/, đặt JOBLINK_MODERATION_URL cho Socket.IO trỏ đến API nội bộ a=moderate_chat trên loopback. Xem detal.md để biết cấu hình và cách xử lý vi phạm.

Đăng ký tài khoản bằng mật khẩu, email và số điện thoại. Sau khi đăng nhập, mở Hồ sơ để đăng ký khuôn mặt cho các lần đăng nhập sau. Camera cần localhost hoặc HTTPS, quyền camera và internet để tải face-api.js cùng mô hình nhận diện.

Khóa riêng ký số nằm trong trình duyệt (localStorage), nên hãy dùng cùng một trình duyệt. Đăng nhập ở máy mới sẽ tạo khóa mới.
