# redRum-wallpaper

Wallpaper ảnh/video cục bộ cho **Antigravity trên Windows**, kèm giao diện Liquid Glass, tùy chỉnh màu khung chat và quota của model đang dùng. Settings mở ngay trong AGY bằng nút **◐**, không cần chuyển sang tab trình duyệt.

Viết độc lập bằng Rust và JavaScript. Không fork hoặc sao chép code, asset, adapter hay lịch sử Git từ Prism/agy-wallpaper.

## Thao tác thật trong Antigravity

Hai GIF dưới đây được quay từ **cửa sổ AGY đang chạy thật trên máy**, thao tác bằng chuột/bàn phím Windows. Chỉ cắt vùng Settings để không đưa tên media, preview cá nhân, nội dung chat hoặc thông tin tài khoản vào repo. Đây không phải fixture hoặc mockup.

### Bật/tắt Liquid Glass

![Thao tác bật và tắt Liquid Glass trong AGY thật](docs/demos/live-agy-liquid-glass.gif)

Bật LG để dùng các bề mặt kính và bố cục bo góc có khoảng hở. Tắt LG để trả khung lớn về bố cục gốc; wallpaper, màu tùy chỉnh và các lớp nền trong suốt vẫn giữ. **Ô nhập chat vẫn bo góc 24 px ở cả hai chế độ.**

### Đổi ngôn ngữ ngay trong Settings

![Thao tác chuyển English sang Tiếng Việt trong AGY thật](docs/demos/live-agy-language.gif)

Đổi ngôn ngữ cập nhật nhãn, tùy chọn và hướng dẫn ngay tại chỗ, không thay ngôn ngữ của AGY. Lựa chọn được lưu tự động. Sau khi quay đã trả lại cấu hình ban đầu.

## Có gì trong ứng dụng?

| Nhóm | Tính năng |
| --- | --- |
| Wallpaper | Ảnh/video local, thư viện media, preview trước khi thêm, Fill/Fit, làm tối và phủ màu |
| Giao diện | Liquid Glass, độ rõ của chữ, màu đơn/gradient/kính mờ cho khung chat |
| Hiệu năng | 30 / 60 / 120 FPS / Không giới hạn; tự dừng animation khi thu nhỏ hoặc mất focus |
| Ngôn ngữ | Tiếng Việt, English, 日本語, 한국어, 中文 |
| Quota | % còn lại của model đang chọn, bấm để xem các model và thời điểm khôi phục |
| Quyền riêng tư | Media lưu trên máy; server loopback có capability ngẫu nhiên; không gửi media lên dịch vụ ngoài |

## Bắt đầu sử dụng

Hiện repo chứa source code và GIF hướng dẫn. Binary trong `dist/` là sản phẩm build local, **không được commit**. Cần Rust toolchain tương thích với `Cargo.lock` để build; PowerShell dùng để chạy các script Windows. Node.js chỉ cần khi chạy kiểm thử hoặc quay demo mẫu, không cần khi sử dụng binary.

### 1. Build bản release

Chạy từ thư mục repo:

```powershell
cargo build --locked --release
New-Item -ItemType Directory -Path .\dist -Force | Out-Null
Copy-Item -LiteralPath .\target\release\hung-wallpaper.exe -Destination .\dist\hung-wallpaper.exe
```

Nếu đã có bản đang chạy, dừng bằng script bên dưới trước khi thay binary. Khi đặt `CARGO_TARGET_DIR`, lấy binary từ thư mục build tương ứng thay vì `target/`.

### 2. Kết nối Antigravity

Antigravity cần có CDP loopback đang hoạt động. Script đọc port hiện tại từ `DevToolsActivePort` của AGY; không cần nhập port cũ và không tự bật debug hay thay cấu hình bảo mật.

```powershell
.\scripts\Start-Hung-Wallpaper.ps1 -ConnectAntigravity
```

Bấm **◐** trong thanh công cụ AGY để mở Settings. Nếu thiếu CDP, script báo lỗi; kiểm tra AGY và cấu hình debug hiện có trước khi chạy lại.

### 3. Dừng hoặc cập nhật

```powershell
.\scripts\Stop-Hung-Wallpaper.ps1
```

Hai script chỉ quản lý tiến trình redRum-wallpaper của thư mục dữ liệu được chỉ định. Không chạy đồng thời daemon wallpaper cũ và mới. Chỉnh `web/client.js` cũng phải rebuild vì client được nhúng vào binary Rust.

### Preview độc lập

Dành cho phát triển hoặc kiểm tra media ngoài AGY:

```powershell
.\dist\hung-wallpaper.exe serve
```

Lệnh này chạy foreground; dừng bằng Ctrl+C. Có thể chỉ định dữ liệu riêng bằng `serve --data D:\HungWallpaper`. CLI cũng hỗ trợ `--cdp-port PORT` khi đã biết port AGY hiện tại. Không chia sẻ URL capability được tạo cho phiên.

## Cách chỉnh Settings

Trên màn hình rộng, preview ở trái và tùy chọn ở phải. Cửa sổ hẹp chuyển sang xếp dọc. Thay đổi lưu tự động; không cần nút Save. Thanh kéo hiển thị % hoặc px và hỗ trợ bàn phím. Chuyển tab bằng chuột hoặc phím mũi tên/Home/End.

### Wallpaper

1. Bật wallpaper và chọn một mục trong **Thư viện**.
2. Muốn thêm mới, bấm **Thêm ảnh hoặc video**. Tệp vừa chọn chỉ được preview; bấm **Thêm vào thư viện** để lưu hoặc **Hủy** để bỏ.
3. Chọn **Lấp đầy / Fill** để phủ khung hoặc **Vừa khung / Fit** để giữ trọn ảnh.
4. Dùng **Làm tối nền** để giảm sáng; **Phủ màu nền** có Tắt, Màu đơn, Gradient dọc và Gradient tròn.
5. Xóa media có bước xác nhận. Xóa nền đang chọn chỉ bỏ lựa chọn đó, giữ các thiết lập màu/gradient khác.

Hỗ trợ PNG, JPEG, WebP, GIF, MP4 và WebM, tối đa **150 MB/tệp**. Tên gốc được làm an toàn khi lưu; không deduplicate hoặc tự nhập chỉ vì chọn file.

### Giao diện

| Tùy chọn | Cách dùng |
| --- | --- |
| Liquid Glass | Bật kính/bo góc/khoảng hở riêng. Tắt trả bố cục lớn về gốc, giữ wallpaper và màu tùy chỉnh |
| Tăng độ rõ của chữ | Tăng tương phản theo theme và làm rõ chữ sidebar |
| Kiểu hiển thị | Kính mờ, Gradient hoặc Màu đơn |
| Đồng bộ màu wallpaper | Dùng hai màu lớp phủ wallpaper. Tắt để chọn màu riêng cho khung chat |
| Độ đậm nền chat | 0–100%; càng cao càng ít nhìn xuyên nền |
| Độ mờ kính | 0–40 px; chỉ áp dụng khi chọn Kính mờ và bật LG |

Ô nhập, sidebar, tiêu đề và các bề mặt liên quan dùng màu tùy chỉnh đồng bộ. Các lớp shell đen bên trong composer được làm trong suốt để không che màu. Menu ba chấm và menu con có nền đục hơn nhằm giữ chữ rõ.

**Tắt LG khác với tắt wallpaper:** tắt wallpaper mới khôi phục toàn bộ màu/viền gốc, đồng thời giữ media và các tùy chọn cho lần bật tiếp theo. Nút ◐ vẫn dùng được.

### Hiệu năng

Có **30, 60, 120 FPS và Không giới hạn**, mặc định 60. Giới hạn FPS điều khiển số khung video được vẽ ra canvas; không nội suy khung và không nâng FPS của video hoặc màn hình vượt khả năng thực tế. Bộ giải mã video vẫn chạy theo nguồn. Không giới hạn dùng phát trực tiếp.

Khi AGY thu nhỏ, trang bị ẩn hoặc cửa sổ mất focus, video wallpaper/preview dừng và callback vẽ bị hủy. Khi quay lại, video phát tiếp tại thời điểm dừng. GIF/WebP động được giữ khung cuối và giải phóng nguồn khi ở nền; quay lại có thể bắt đầu animation từ đầu.

### Quota

Quota nằm cùng hàng điều khiển, ngay sau chọn model. Bấm để xem các model và thời điểm khôi phục; Escape hoặc bấm ngoài để đóng. Giá trị 0% là hợp lệ. Không có số throughput/cache/context mô phỏng.

Dữ liệu đọc từ trạng thái React của AGY, tối đa mỗi hai giây khi hiển thị; **không gọi thêm API nhà cung cấp**. Độ mới phụ thuộc AGY cập nhật account state. Khi model/schema chưa đọc được, hiển thị chưa có dữ liệu thay vì dựng số. AGY thay cấu trúc có thể cần cập nhật adapter.

## Các luồng minh họa bổ sung

Bộ GIF sau được quay trong **workspace mẫu riêng với code thật**, wallpaper tự tạo và quota fixture. Đây là demo tái tạo được, phân biệt với hai GIF AGY thật ở đầu trang.

### Ba tab Settings

![Chuyển tab Settings](docs/demos/01-settings-tabs.gif)

### Năm ngôn ngữ

![Đổi Việt, Anh, Nhật, Hàn, Trung](docs/demos/02-languages.gif)

### Màu, độ đậm và blur

![Chỉnh màu và độ mờ khung chat](docs/demos/03-chat-colors.gif)

### Bố cục LG bật/tắt

![So sánh bố cục LG](docs/demos/04-glass-on-off.gif)

### Chọn FPS

![Chọn giới hạn FPS](docs/demos/05-frame-rate.gif)

Đây là minh họa thao tác, không phải phép đo FPS hoặc GIF 120 FPS.

### Bảng quota

![Mở bảng quota mẫu](docs/demos/06-quota-details.gif)

Chi tiết và cách quay lại bộ demo mẫu: [docs/demos](docs/demos/README.md).

## Dữ liệu và bảo vệ truy cập

Mặc định lưu ở `%LOCALAPPDATA%\HungWallpaper`: cấu hình, thư viện media và metadata phiên. Server chỉ lắng nghe loopback, kiểm tra capability/origin, giới hạn upload và hỗ trợ HTTP byte-range. Media không được nạp toàn bộ vào RAM khi stream video.

Không commit `session.json`, URL capability, token, media cá nhân hoặc dữ liệu tài khoản. `dist/`, `target/`, `data/` và log đã được ignore. Không chia sẻ shortcut/URL điều khiển của phiên.

## Kiểm thử và phạm vi đã xác nhận

```powershell
cargo fmt --check
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
cargo build --locked --release
$env:HUNG_WALLPAPER_EXE = (Resolve-Path .\target\release\hung-wallpaper.exe)
node --check web/client.js
node --test tests/api.test.mjs tests/client.test.mjs
git diff --check
```

Test browser dùng Edge headless với profile tạm. `HUNG_BROWSER` chọn Chromium khác; `HUNG_TEST_VIDEO` phải là video test tự tạo. Khi không đặt video test, fixture dùng PNG mẫu.

Bản chức năng đã qua 6 test Rust và 6 test API/browser, build release, Clippy và các kiểm tra cú pháp/whitespace. Các luồng giao diện chính được kiểm tra trong AGY thật. Chi tiết bằng chứng, giới hạn và các lần sửa nằm tại [TEST_REPORT.md](TEST_REPORT.md).

Chưa kiểm chứng mọi phiên bản AGY, mọi tổ hợp split/popup/viewport, hiệu năng GPU dài hạn hoặc cadence màn hình 120 Hz. Hiệu ứng kính hiện là CSS blur/tint/reflection, không phải khúc xạ WebGPU/WebGL thực.
