# redRum-wallpaper

Ứng dụng nền ảnh/video cục bộ của Hùng, viết bằng Rust và JavaScript. Đây là repo mới với mã và lịch sử Git riêng, không fork/clone Prism hoặc agy-wallpaper. Các thư viện bên thứ ba được khai báo công khai trong `Cargo.toml` và khóa phiên bản trong `Cargo.lock`.

## Chức năng

- Thư viện ảnh/video lưu trên máy: PNG, JPEG, WebP, GIF, MP4, WebM; tối đa 150 MB mỗi tệp.
- Chọn nền, bật/tắt, chỉnh độ tối và kiểu phủ khung.
- Cơ chế thêm nền đã trở về bản trước: chọn tệp để xem trước, bấm Thêm vào thư viện để lưu; Hủy để bỏ tệp vừa chọn.
- Xóa nền đã chọn khỏi thư viện ngay trong cấu hình, có bước xác nhận và nút Giữ lại. Xóa nền đang chọn chỉ bỏ lựa chọn đó, vẫn giữ độ tối, màu và gradient.
- Màu đầu/cuối, độ phủ và kiểu gradient một màu/dọc/tỏa tròn; chế độ ưu tiên chữ dễ đọc có lớp phủ tương phản riêng.
- Video dừng khi trang ẩn; không dùng vòng lặp quét DOM định kỳ.
- Bảng điều khiển và bản xem trước độc lập; tùy chọn kết nối Antigravity qua CDP loopback.
- Truyền video theo HTTP byte-range, bốn worker HTTP cố định, không nạp cả video vào RAM.
- Không cần Node.js khi chạy; không gọi dịch vụ ngoài và không gửi ảnh/video ra mạng.

Trong Antigravity, một lớp nền duy nhất phủ toàn bộ cửa sổ, không làm dịch chuyển các khung hay ô nhập. Nút `◐` nằm trong thanh công cụ gốc và mở hộp thoại cấu hình ngay trong AGY; không mở tab/trang localhost. Hộp thoại xếp dọc: tên nền ở trên, wallpaper ngay dưới, tiếp theo là các tùy chỉnh. Khi mở cấu hình, video nền tạm dừng để ưu tiên video xem trước; đóng cấu hình sẽ phát nền trở lại. Tắt hình nền trả lại màu nền và hiệu ứng gốc của theme sáng hoặc tối, nhưng giữ nguyên nền đã chọn, gradient và các tùy chỉnh. Nút cấu hình vẫn mở được khi nền tắt.

## Build và chạy

```powershell
cargo build --locked --release
.\target\release\hung-wallpaper.exe serve
```

Trong AGY, dùng kết nối CDP bên dưới rồi bấm nút `◐` trên thanh công cụ để mở cấu hình ngay trong ứng dụng, không mở trang localhost. Lệnh `serve` không có CDP chỉ dành cho preview phát triển độc lập; dừng bằng Ctrl+C. Có thể đặt dữ liệu riêng bằng `serve --data D:\HungWallpaper`.

Để chạy nền bản đã đóng gói (binary nằm trong `dist/`), dùng `scripts/Start-Hung-Wallpaper.ps1 -ConnectAntigravity`. Dừng bằng `scripts/Stop-Hung-Wallpaper.ps1`. Hai script chỉ quản lý tiến trình redRum-wallpaper, không sửa startup hay dừng công cụ khác.

Nếu Antigravity đã bật CDP, đọc port từ tệp `DevToolsActivePort` của đúng ứng dụng, rồi chạy:

```powershell
.\target\release\hung-wallpaper.exe serve --cdp-port PORT
```

Không tự mở port debug hoặc thay đổi cấu hình bảo mật của trình duyệt. Chỉ truyền port của Antigravity do bạn kiểm soát. Có thể đổi vùng gắn nền bằng `--selector CSS`. Giao diện DOM của ứng dụng có thể thay đổi, nên kiểm tra bản preview trước. Không chạy đồng thời hai bộ wallpaper trên cùng trang.

## Kiểm thử

```powershell
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
$env:HUNG_WALLPAPER_EXE = (Resolve-Path .\target\debug\hung-wallpaper.exe)
node --test tests/api.test.mjs
node --test tests/client.test.mjs
```

`data/`, video cá nhân và metadata phiên không được đưa vào Git. Mỗi lần chạy tạo URL quyền truy cập ngẫu nhiên mới; không chia sẻ tệp `session.json` hoặc shortcut điều khiển cho người khác.

Test trình duyệt dùng Edge headless với profile tạm riêng. Có thể đặt `HUNG_BROWSER` để chọn một binary Chromium khác và `HUNG_TEST_VIDEO` để dùng video kiểm thử tự tạo. Bản Node.js này chỉ dùng lúc kiểm thử.

## Phạm vi hiện tại

`Ưu tiên chữ dễ đọc` tăng tương phản theo theme sáng/tối, làm rõ chữ Projects và tên dự án, đồng thời bỏ opacity làm chìm chữ ở sidebar. `Liquid glass` bật kính mờ, sắc phản chiếu, viền sáng và bóng cho sidebar, thanh công cụ, ô nhập, menu/dialog và cấu hình wallpaper. Có thể tắt riêng từng tùy chọn; tắt hình nền gỡ hiệu ứng khỏi giao diện gốc nhưng giữ các thiết lập.

Phiên bản 0.1 có nền, bảng điều khiển độc lập và hàng quota dưới ô chat. Quota được đọc từ trạng thái model của AGY đang mở; rê chuột lên từng mục để xem giờ khôi phục. Các mức suy luận cùng model và cùng quota được gộp. Không gửi thêm yêu cầu tới nhà cung cấp; dữ liệu cập nhật theo trạng thái AGY. Khi AGY đổi cấu trúc hoặc chưa tải dữ liệu, hàng này báo chưa đọc được. Không có bộ chuyển tiếp Prism hay số liệu mô phỏng. Kết quả kiểm chứng thực tế được ghi trong `TEST_REPORT.md`.
