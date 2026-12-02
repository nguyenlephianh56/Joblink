# skillcode.md – Quy tắc viết code cho JobLink

Đọc file này và `detal.md` trước khi viết hoặc sửa bất cứ thứ gì trong dự án.

## 1. Nguyên tắc chính

1. **Đơn giản trước.** Chọn cách ngắn và dễ hiểu nhất, miễn là chạy đúng.
2. **Dễ đọc hơn là ngắn.** Một sinh viên năm hai đọc vào phải hiểu được.
3. **Không dư thừa.** Không viết code "phòng hờ", không thêm tính năng ngoài yêu cầu, không tạo file hay hàm chưa ai dùng.
4. **Không lan man.** Mỗi hàm làm một việc. Mỗi file có một vai trò rõ ràng.

## 2. Quy tắc viết code

### Đặt tên
- Tên nói lên mục đích: `sendMessage`, `verifySignature`, không dùng `doIt`, `data2`, `tmp`.
- JavaScript dùng `camelCase`, PHP và tên bảng/cột dùng `snake_case`, đã quen kiểu nào trong dự án thì giữ kiểu đó.
- Biến một chữ cái (`i`, `e`, `q`) chỉ dùng cho vòng lặp ngắn hoặc hàm rất nhỏ.

### Hàm
- Mỗi hàm dưới khoảng 25 dòng. Dài hơn thì tách ra.
- Không lồng quá 2 tầng `if`/`for`. Dùng `return` sớm thay vì lồng sâu.
- Không dùng thủ thuật khó hiểu (một dòng ternary lồng nhau, regex dài khó đọc) khi có cách viết rõ hơn.

### Comment
- Chỉ comment **vì sao** làm vậy, không comment **làm gì** (code đã tự nói).
- Viết comment bằng tiếng Việt, ngắn gọn, một dòng.
- Không để code cũ bị comment lại. Xóa hẳn.

### Cấu trúc
- Giữ đúng cấu trúc thư mục trong `detal.md`. Không tự chia thêm file, thư mục, hay framework mới nếu không được yêu cầu.
- Không thêm thư viện mới nếu có thể làm bằng code sẵn có. Nếu cần, nói rõ lý do.
- `server/api.php` điều phối yêu cầu. Đăng ký action trong `routes.php` và đặt hàm xử lý trong `server/features/<tính-năng>/`.
- Đặt phần gọi Gemini trong `server/features/ai/`. Dùng `server/config.php` cho cấu hình chung.
- **Tách client và server:** `client/` chỉ có HTML, CSS, JS hiển thị và gọi API. `server/` chứa mọi xử lý dữ liệu, kiểm tra quyền, gọi AI. Không để logic bảo mật hay khóa bí mật ở `client/`, không để HTML giao diện ở `server/`.
- **Làm server trước.** Hoàn thành và kiểm thử toàn bộ server theo [works.md](works.md) rồi mới viết frontend.

## 3. Bảo mật (bắt buộc, không được bỏ qua)

- Mọi truy vấn SQL dùng prepared statement. Có thể gọi trực tiếp `PDO::prepare()` và truyền dữ liệu qua tham số. **Không** nối chuỗi để chèn giá trị vào SQL.
- Mật khẩu luôn qua `password_hash` / `password_verify`. Không bao giờ lưu hay log mật khẩu gốc.
- Hiển thị dữ liệu người dùng bằng nội suy JSX để React tự escape. Không đưa dữ liệu chưa escape vào `dangerouslySetInnerHTML` hoặc `innerHTML`.
- API yêu cầu đăng nhập hoặc vai trò phải gọi `need(...)` trước khi xử lý. Đăng ký, đăng nhập và xem tin đã duyệt là các API công khai.
- Khóa riêng ký số **không bao giờ** gửi lên server.
- Khóa API (Gemini) và `SOCKET_SECRET` chỉ nằm ở `config.php` và `server.js`, không đưa vào thư mục `client/`, không đẩy lên GitHub.
- File upload: kiểm tra đuôi và loại file, đặt tên ngẫu nhiên, lưu ngoài tầm truy cập trực tiếp.

## 4. Cách làm việc với AI (vibe coding)

- **Làm đúng thứ được yêu cầu**, không làm thêm. Nghĩ ra ý hay thì đề xuất, đừng tự làm.
- **Sửa nhỏ, không viết lại.** Chỉ đổi phần cần đổi, không đụng vào code đang chạy tốt.
- **Việc lớn thì hỏi trước.** Nếu thay đổi chạm nhiều file hoặc đổi cách hoạt động, nêu kế hoạch ngắn và chờ đồng ý.
- **Trả lời gọn.** Nêu file nào đã sửa và sửa gì, tối đa vài dòng. Không giải thích dài dòng điều đã rõ.
- **Chỉ đưa phần thay đổi** (hàm hoặc đoạn bị sửa) kèm tên file. Chỉ đưa cả file khi tạo mới.
- **Gặp lỗi thì nói rõ nguyên nhân** trước, rồi mới sửa. Không đoán mò và không sửa lung tung nhiều chỗ.
- **Không chắc thì hỏi**, đừng tự bịa tên hàm, tên cột, hay API không có trong `detal.md`.
- Mỗi thay đổi dữ liệu (thêm cột, thêm bảng) phải cập nhật luôn `database.sql` và `detal.md`.

## 5. Xử lý lỗi

- Chỉ bắt lỗi ở nơi lỗi có thể xảy ra thật (mạng, file, gọi AI, camera).
- Báo lỗi cho người dùng bằng câu tiếng Việt rõ ràng, nói chuyện gì xảy ra và cách xử lý. Ví dụ: "Chỉ nhận file PDF".
- Không nuốt lỗi âm thầm (`catch{}` rỗng) trừ khi có lý do và có comment.

## 6. Giao diện

- Dùng utility Tailwind CSS trong component. Dùng lại component khi các màn hình có cùng cấu trúc và cách tương tác.
- Chữ trên giao diện: tiếng Việt, câu ngắn, nút nói đúng việc sẽ xảy ra ("Gửi", "Ứng tuyển", không phải "Submit").
- Chạy tốt trên điện thoại, nhìn được bằng bàn phím (không xóa viền focus).

## 7. Kiểm tra trước khi báo "xong"

- [ ] Chạy thử đúng luồng vừa sửa, không chỉ đọc lại code.
- [ ] Thử trường hợp sai: để trống, nhập sai, chưa đăng nhập, sai vai trò.
- [ ] Không còn `console.log`, code thừa, biến không dùng.
- [ ] Không làm hỏng chức năng cũ (đăng nhập, chat, ký số, AI).
- [ ] `detal.md` và `database.sql` đã cập nhật nếu có thay đổi liên quan.

## 8. Những thứ KHÔNG làm

- Không đổi công nghệ (không chuyển sang React, Laravel, v.v.) khi chưa được yêu cầu.
- Không thêm đăng nhập mạng xã hội, thanh toán, thông báo email, hay các tính năng ngoài `detal.md`.
- Không tối ưu hóa sớm (cache, hàng đợi, microservice). Đồ án này chạy trên một máy là đủ.
- Không viết test tự động, Docker, CI/CD trừ khi được yêu cầu.
