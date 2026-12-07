# redRum-wallpaper

Ứng dụng nền ảnh/video cục bộ của Hùng, viết bằng Rust và JavaScript. Đây là repo mới với mã và lịch sử Git riêng, không fork/clone Prism hoặc agy-wallpaper. Các thư viện bên thứ ba được khai báo công khai trong `Cargo.toml` và khóa phiên bản trong `Cargo.lock`.

## Chức năng

- Thư viện ảnh/video lưu trên máy: PNG, JPEG, WebP, GIF, MP4, WebM; tối đa 150 MB mỗi tệp.
- Chọn nền, bật/tắt, chỉnh độ tối và kiểu phủ khung.
- Cơ chế thêm nền đã trở về bản trước: chọn tệp để xem trước, bấm Thêm vào thư viện để lưu; Hủy để bỏ tệp vừa chọn.
- Xóa nền đã chọn khỏi thư viện ngay trong cấu hình, có bước xác nhận và nút Giữ lại. Xóa nền đang chọn chỉ bỏ lựa chọn đó, vẫn giữ độ tối, màu và gradient.
- Màu đầu/cuối, độ phủ và kiểu gradient một màu/dọc/tỏa tròn; chế độ ưu tiên chữ dễ đọc có lớp phủ tương phản riêng.
- FPS hình nền: 30 / 60 / 120 / Không giới hạn (mặc định 60). Video dừng và hủy vòng vẽ khi trang ẩn hoặc AGY mất focus; quay lại sẽ phát tiếp. GIF/WebP được đóng băng và ngừng nguồn ảnh khi rời AGY, có thể bắt đầu lại khi quay về. Không dùng vòng lặp quét DOM định kỳ.
- Bảng điều khiển và bản xem trước độc lập; tùy chọn kết nối Antigravity qua CDP loopback.
- Truyền video theo HTTP byte-range, bốn worker HTTP cố định, không nạp cả video vào RAM.
- Không cần Node.js khi chạy; không gọi dịch vụ ngoài và không gửi ảnh/video ra mạng.

Trong Antigravity, một lớp nền duy nhất phủ toàn bộ cửa sổ, không làm dịch chuyển các khung hay ô nhập. Nút `◐` nằm trong thanh công cụ gốc và mở hộp thoại cấu hình ngay trong AGY; không mở tab/trang localhost. Settings trên màn hình rộng có preview ở bên trái và ba tab Wallpaper / Giao diện / Hiệu năng ở bên phải. Cửa sổ hẹp chuyển sang xếp dọc. Khi mở cấu hình, video nền tạm dừng để ưu tiên video xem trước; đóng cấu hình sẽ phát nền trở lại. Tắt hình nền trả lại màu nền và hiệu ứng gốc của theme sáng hoặc tối, nhưng giữ nguyên nền đã chọn, gradient và các tùy chỉnh. Nút cấu hình vẫn mở được khi nền tắt.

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

Phiên bản 0.1 có nền, bảng điều khiển độc lập và quota ngay trong hàng điều khiển của ô chat. Quota được đọc từ trạng thái model của AGY đang mở; hiển thị phần trăm còn lại của model đang chọn ngay sau nút chọn model; bấm để xem mọi model và giờ khôi phục. Các mức suy luận cùng model và cùng quota được gộp. Không gửi thêm yêu cầu tới nhà cung cấp; dữ liệu cập nhật theo trạng thái AGY. Khi AGY đổi cấu trúc hoặc chưa tải dữ liệu, hàng này báo chưa đọc được. Không có bộ chuyển tiếp Prism hay số liệu mô phỏng. Kết quả kiểm chứng thực tế được ghi trong `TEST_REPORT.md`.


Cấu hình có mục **Bề mặt khung chat**: kính theo nền, gradient hoặc màu đặc; dùng chung màu lớp phủ hình nền hoặc chọn hai màu riêng, chỉnh độ phủ 0–100% và độ mờ kính 0–40 px. Các khung có khoảng hở riêng, sidebar và khung chính cân mép dưới. Thanh menu trên cùng dùng nền kính xuyên wallpaper; menu ba chấm và menu con có lớp nền đục hơn để chữ không lẫn nội dung phía sau.

Giới hạn FPS điều khiển số khung được vẽ ra canvas, không nội suy khung và không làm video nguồn hoặc màn hình đạt FPS cao hơn khả năng thực tế. Chế độ Không giới hạn dùng phát video/ảnh động trực tiếp. Video có giới hạn vẫn được trình duyệt giải mã theo nguồn; đây không phải thiết lập giới hạn FPS của bộ giải mã.

Tắt Liquid glass khôi phục bố cục và góc khung gốc của AGY, bỏ khoảng hở/viền/bo góc riêng của kính; wallpaper, màu/gradient khung chat và các lớp nền trong suốt vẫn giữ. Chỉ tắt hình nền mới trả toàn bộ giao diện về màu và viền gốc. Hai lớp shell đen bên trong ô nhập được làm trong suốt khi wallpaper hoạt động để không che màu tùy chỉnh.


Settings có bộ chọn Tiếng Việt / English / 日本語 / 한국어 / 中文, lưu lựa chọn riêng trong ui_language (mặc định Tiếng Việt). Nhãn, tùy chọn, hướng dẫn và tên truy cập của các điều khiển đổi theo ngôn ngữ; không đổi ngôn ngữ giao diện AGY. Thanh kéo có số trực tiếp, công tắc hỗ trợ bàn phím và tab hỗ trợ phím mũi tên/Home/End. Màu tùy chỉnh chỉ hiện khi tắt đồng bộ màu; blur bị vô hiệu khi không áp dụng. Tên media và dữ liệu thư viện được giữ nguyên.

Xem [6 GIF thao tác Settings và quota](docs/demos/README.md). Các demo dùng wallpaper/workspace mẫu, không chứa dữ liệu cá nhân. Ô nhập chat bo góc 24 px khi wallpaper hoạt động ở cả hai chế độ LG; khung lớn vẫn theo bố cục gốc khi tắt LG.
