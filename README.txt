JOBLINK - hướng dẫn chạy
1. Chép thư mục joblink vào C:\xampp\htdocs\ và bật Apache, MySQL trong XAMPP.
2. Nếu chưa có cơ sở dữ liệu joblink, import server/database.sql trong phpMyAdmin. Tài khoản quản trị mặc định là admin / admin123.
3. Mở http://localhost/joblink/client/index.html để xem khung giao diện.

Mã theo từng tính năng nằm trong client/features/ và server/features/.
API có điểm vào server/api.php?a=<action>. Danh sách action của từng tính năng nằm trong routes.php tương ứng. Action chờ triển khai trả HTTP 501. Xem works.md để theo dõi thứ tự làm server rồi đến client.

Để chạy chat, đặt JOBLINK_SOCKET_SECRET (tối thiểu 32 byte) giống nhau trong môi trường của Apache/PHP và terminal chạy Node.js. Khởi động lại Apache để nạp cấu hình.
Trong PowerShell, vào server/features/chat/socket-server/ rồi chạy npm.cmd ci và npm.cmd start. Máy chủ Socket.IO mặc định nghe tại http://127.0.0.1:3000.
Để chạy AI, đặt JOBLINK_GEMINI_KEY (lấy ở aistudio.google.com) trong môi trường Apache/PHP rồi khởi động lại Apache. Xem cách gọi API Gemini trong detal.md.

Khóa riêng ký số nằm trong trình duyệt (localStorage), nên hãy dùng cùng một trình duyệt. Đăng nhập ở máy mới sẽ tạo khóa mới. Quét mặt cần internet để tải face-api.js và chạy ở localhost.
