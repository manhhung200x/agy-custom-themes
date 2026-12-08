# AGY Custom Themes

AGY Custom Themes đặt ảnh hoặc video làm nền cho Antigravity trên Windows. Bạn có thể chỉnh màu khung nhập prompt, bật Liquid Glass và xem quota của model đang dùng. Bấm ◐ trên thanh công cụ để mở Settings ngay trong AGY.

Ứng dụng viết bằng Rust và JavaScript, với mã nguồn và lịch sử Git riêng. Chi tiết về nguồn gốc dự án nằm ở PROVENANCE.md.

Tên hiển thị là AGY Custom Themes. Crate, binary và repo dùng `agy-custom-themes`; dữ liệu mặc định ở `%LOCALAPPDATA%\AGYCustomThemes`.

## Demo

![Bật và tắt Liquid Glass trong AGY Custom Themes](docs/demos/04-glass-on-off.gif)

Liquid Glass làm mờ nền phía sau các bề mặt điều khiển, bo góc và tạo khoảng hở giữa các khung. Khi tắt LG, khung lớn trở về bố cục gốc của AGY; ảnh nền, màu tùy chỉnh và các vùng trong suốt vẫn giữ. Ô nhập chat luôn bo góc 24 px khi wallpaper hoạt động.

GIF dùng client thật trong workspace mẫu, với wallpaper tự tạo. Các demo đổi ngôn ngữ, chỉnh màu, FPS và quota nằm bên dưới.

## Tính năng

| Nhóm | Tính năng |
| --- | --- |
| Wallpaper | Ảnh/video local, thư viện media, preview trước khi thêm, Fill/Fit, làm tối và phủ màu |
| Giao diện | Liquid Glass, độ mờ khung bên và thanh trên (0–40 px), độ rõ của chữ, màu đơn/gradient/kính mờ cho khung nhập prompt |
| Hiệu năng | 30 / 60 / 120 FPS / Không giới hạn; tự dừng animation khi thu nhỏ hoặc mất focus |
| Ngôn ngữ | Tiếng Việt, English, 日本語, 한국어, 中文 |
| Quota | % còn lại của model đang chọn, bấm để xem các model và thời điểm khôi phục |
| Quyền riêng tư | Media lưu trên máy; server loopback có capability ngẫu nhiên; không gửi media lên dịch vụ ngoài |

## Bắt đầu sử dụng

Repo có mã nguồn và GIF hướng dẫn. Bạn cần build binary bằng Rust trước khi chạy; thư mục `dist/` không được commit. Dùng toolchain tương thích với `Cargo.lock` và PowerShell để chạy các script Windows. Node.js chỉ cần cho kiểm thử và quay demo mẫu.

### 1. Build bản release

Mở PowerShell trong thư mục repo rồi chạy:

```powershell
cargo build --locked --release
New-Item -ItemType Directory -Path .\dist -Force | Out-Null
Copy-Item -LiteralPath .\target\release\agy-custom-themes.exe -Destination .\dist\agy-custom-themes.exe
```

Dừng bản đang chạy trước khi thay binary. Nếu đã đặt `CARGO_TARGET_DIR`, lấy file release từ thư mục đó thay cho `target/`.

### 2. Kết nối Antigravity

AGY cần bật CDP loopback. Với tùy chọn kết nối tự động, daemon chờ khi AGY chưa mở và đọc lại port từ `DevToolsActivePort` sau mỗi lần AGY khởi động. Nó không tự bật debug hoặc đổi thiết lập bảo mật.

```powershell
.\scripts\Start-AGY-Custom-Themes.ps1 -ConnectAntigravity
```

Sau khi kết nối, bấm ◐ trong AGY để mở Settings. Nếu chưa thấy nút, kiểm tra cấu hình CDP hiện có; daemon vẫn chờ ở nền.

### Tự chạy khi đăng nhập Windows

```powershell
.\scripts\Enable-AGY-Custom-Themes-Startup.ps1
```

Tác vụ `AGYCustomThemes` chạy dưới tài khoản hiện tại, không nâng quyền và không mở console. Nó chờ AGY, tự kết nối lại khi port thay đổi. Chỉ bật một công cụ inject theme; tắt hoặc gỡ tác vụ của bản cũ trước khi dùng bản này.

### 3. Dừng hoặc cập nhật

```powershell
.\scripts\Stop-AGY-Custom-Themes.ps1
```

Script start/stop quản lý tiến trình AGY Custom Themes theo thư mục dữ liệu đã chọn. Lệnh stop cũng dừng tác vụ khởi động của đúng checkout để tránh tự restart sau khi người dùng dừng. Chỉ chạy một daemon wallpaper trên cùng trang AGY. Khi sửa `web/client.js`, cần build lại vì Rust nhúng file này vào binary.

### Preview độc lập

Để thử media và phát triển giao diện ngoài AGY, chạy:

```powershell
.\dist\agy-custom-themes.exe serve
```

Lệnh chạy ở foreground và dừng bằng Ctrl+C. Dùng `serve --data D:\AGYCustomThemes` nếu muốn thư mục dữ liệu riêng, hoặc `--cdp-port PORT` để kết nối port AGY hiện tại. URL capability cấp quyền điều khiển phiên; giữ URL này riêng tư.

## Cách chỉnh Settings

Tab **Pet** có công tắc **Thú pixel trên ô nhập** và lựa chọn **Chọn pack pet**. Ba mèo pixel đi lại trên mép prompt, không nhận chuột; tự dừng khi mất focus và tôn trọng chế độ giảm chuyển động. Theme sáng/tối của AGY tự cập nhật bảng màu Settings và độ tương phản ô prompt.

Settings đặt preview bên trái và tùy chọn bên phải; khi cửa sổ hẹp, hai phần xếp dọc. Mỗi thay đổi được lưu tự động. Thanh kéo có số % hoặc px bên cạnh và hỗ trợ bàn phím. Để chuyển tab, bấm tên tab hoặc dùng phím mũi tên/Home/End.

### Wallpaper

1. Bật wallpaper và chọn một mục trong Thư viện.
2. Muốn thêm mới, bấm Thêm ảnh hoặc video. Tệp vừa chọn chỉ được preview; bấm Thêm vào thư viện để lưu hoặc Hủy để bỏ.
3. Chọn Lấp đầy / Fill để phủ khung hoặc Vừa khung / Fit để giữ trọn ảnh.
4. Dùng Làm tối nền để giảm sáng; Phủ màu nền có Tắt, Màu đơn, Gradient dọc và Gradient tròn.
5. Xóa media có bước xác nhận. Xóa nền đang chọn chỉ bỏ lựa chọn đó, giữ các thiết lập màu/gradient khác.

Bạn có thể dùng PNG, JPEG, WebP, GIF, MP4 và WebM, tối đa 150 MB mỗi file. Ứng dụng chuẩn hóa tên trước khi lưu. Chọn file chỉ mở preview; thư viện không tự gộp các file có nội dung giống nhau.

### Giao diện

| Tùy chọn | Cách dùng |
| --- | --- |
| Liquid Glass | Bật kính/bo góc/khoảng hở riêng. Tắt trả bố cục lớn về gốc, giữ wallpaper và màu tùy chỉnh |
| Tăng độ rõ của chữ | Tăng tương phản theo theme và làm rõ chữ sidebar |
| Kiểu hiển thị | Kính mờ, Gradient hoặc Màu đơn |
| Đồng bộ màu wallpaper | Dùng hai màu lớp phủ wallpaper. Tắt để chọn màu riêng cho khung nhập prompt |
| Độ đậm nền chat | 0 đến 100%; càng cao càng ít nhìn xuyên nền |
| Độ mờ kính | 0 đến 40 px; chỉ áp dụng khi chọn Kính mờ và bật LG |

Màu đã chọn áp dụng cho ô nhập, sidebar, tiêu đề và các bề mặt liên quan. Các lớp nền đen bên trong ô nhập được làm trong suốt để màu hiện đúng. Menu ba chấm và menu con dùng nền đục hơn để chữ dễ đọc.

Tắt wallpaper sẽ trả màu và viền gốc của AGY. Ứng dụng vẫn nhớ media cùng các tùy chọn, và nút ◐ vẫn mở được Settings để bật lại.

### Hiệu năng

Chọn 30, 60, 120 FPS hoặc Không giới hạn; mặc định là 60. Mức này giới hạn số khung được vẽ lên canvas, còn bộ giải mã vẫn chạy theo video nguồn. Video 30 FPS không thành 120 FPS khi đổi tùy chọn, và tốc độ hiển thị còn phụ thuộc màn hình. Chế độ Không giới hạn phát trực tiếp.

Mở Settings vẫn giữ wallpaper chạy. Trên Windows, trạng thái ứng dụng phía trước được kiểm tra mỗi 500 ms để phân biệt Settings trong AGY với chuyển ứng dụng. Nền tự khôi phục khi quay lại AGY, kể cả khi renderer không nhận sự kiện focus. Video wallpaper và preview chỉ dừng khi trang bị ẩn hoặc AGY mất focus, chẳng hạn lúc thu nhỏ hay chuyển sang ứng dụng khác. Khi quay lại, video phát tiếp từ thời điểm đã dừng. Với GIF/WebP động, ứng dụng giữ khung cuối và giải phóng nguồn ảnh; animation có thể chạy lại từ đầu khi mở AGY.

### Quota

Quota nằm ngay sau nút chọn model, cùng hàng với các nút điều khiển. Bấm vào để xem quota các model và thời điểm khôi phục; nhấn Escape hoặc bấm ngoài để đóng. 0% vẫn là một kết quả hợp lệ. Ứng dụng không thêm chỉ số throughput, cache hoặc context mô phỏng.

Ứng dụng đọc quota từ trạng thái React của AGY, tối đa một lần mỗi hai giây khi hiển thị. Nó không gọi thêm API nhà cung cấp, nên số liệu mới đến đâu phụ thuộc AGY cập nhật trạng thái tài khoản. Nếu chưa đọc được model hoặc schema đã đổi, giao diện báo chưa có dữ liệu. Adapter có thể cần sửa khi AGY cập nhật.

## Các luồng minh họa bổ sung

Các GIF sau chạy client thật trong workspace mẫu, với wallpaper tự tạo và quota test. Chúng minh họa từng luồng thao tác mà không dùng dữ liệu cá nhân.

### Ba tab Settings

![Chuyển tab Settings](docs/demos/01-settings-tabs.gif)

### Năm ngôn ngữ

![Đổi Việt, Anh, Nhật, Hàn, Trung](docs/demos/02-languages.gif)

### Màu, độ đậm và blur

![Chỉnh màu và độ mờ khung nhập prompt](docs/demos/03-chat-colors.gif)

### Chọn FPS

![Chọn giới hạn FPS](docs/demos/05-frame-rate.gif)

GIF ghi thao tác chọn FPS; nó không đo hiệu năng hoặc phát ở 120 FPS.

### Bảng quota

![Mở bảng quota mẫu](docs/demos/06-quota-details.gif)

Hướng dẫn quay lại nằm trong [docs/demos](docs/demos/README.md).

## Dữ liệu và bảo vệ truy cập

Cấu hình, thư viện media và metadata phiên nằm trong `%LOCALAPPDATA%\AGYCustomThemes`. Server chỉ lắng nghe trên loopback, kiểm tra capability và origin, giới hạn upload và hỗ trợ HTTP byte-range. Video được stream theo đoạn thay vì nạp cả file vào RAM.

Không commit `session.json`, URL capability, token, media cá nhân hoặc dữ liệu tài khoản. `dist/`, `target/`, `data/` và log đã được ignore. Không chia sẻ shortcut/URL điều khiển của phiên.

## Kiểm thử và phạm vi đã xác nhận

```powershell
cargo fmt --check
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
cargo build --locked --release
$env:AGY_THEMES_EXE = (Resolve-Path .\target\release\agy-custom-themes.exe)
node --check web/client.js
node --test tests/api.test.mjs tests/client.test.mjs tests/reconnect.test.mjs
git diff --check
```

Bài kiểm thử trình duyệt chạy Edge headless với profile tạm. Đặt `AGY_THEMES_BROWSER` để chọn Chromium khác và `AGY_THEMES_TEST_VIDEO` để dùng video test tự tạo. Nếu không đặt video test, bài kiểm thử dùng PNG mẫu.

Bản chức năng đã qua 6 test Rust, 6 test API/browser, build release, Clippy và kiểm tra cú pháp/whitespace. Các luồng giao diện chính cũng đã được thử trong AGY. [TEST_REPORT.md](TEST_REPORT.md) ghi kết quả và phạm vi từng lần kiểm tra.

Chưa kiểm tra hết các phiên bản AGY, tổ hợp split/popup, kích thước cửa sổ, mức dùng GPU dài hạn và nhịp hiển thị 120 Hz. Hiệu ứng kính dùng CSS blur, tint và phản sáng; chưa có khúc xạ WebGPU/WebGL.

### Custom local pet atlas

Place a v3 1536×2288 PNG atlas in the data directory as `pets/natural.png` or `pets/jersey.png`. Appearance offers the two skins. Hover greets and click jumps; only the pet itself receives pointer input. These local personal assets are not included in the repository. The sprite pet requires its atlas; missing assets hide it rather than showing a broken image.

### Pet reactions

Typing in the prompt makes the cat sit and type; an active Stop-generation control or streaming/busy state makes it sit and think. Completion triggers a short celebration. Hover and click each pick a random expression without immediately repeating the previous one. Free roaming also triggers occasional random gestures. Focus greets, Enter briefly waits, and idle time alternates walking and resting. Input handlers read event timing only, never prompt text. Reduced-motion keeps a static pose.

Active AGY generation is detected from its native Cancel control as well as streaming states. Natural and jersey packs use an eight-frame pondering pose with a comic smoke ring overhead; completion celebrates after generation ends.
