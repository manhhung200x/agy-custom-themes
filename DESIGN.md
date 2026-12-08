# Thiết kế AGY Custom Themes

AGY Custom Themes có một tiến trình Rust chạy nền và một client JavaScript gắn vào Antigravity qua CDP loopback. Rust quản lý dữ liệu trên máy; client vẽ wallpaper và mở Settings trong cửa sổ AGY.

## Phân chia mã nguồn

| File | Trách nhiệm |
| --- | --- |
| `src/lib.rs` | Cấu hình, thư viện media, HTTP server, upload/xóa media và byte-range |
| `src/main.rs` | CLI, tìm renderer qua CDP và inject client |
| `web/client.js` | Wallpaper, Settings, Liquid Glass, màu khung nhập prompt, FPS và quota |
| `tests/api.test.mjs` | Capability, origin, upload, settings, streaming và xóa media |
| `tests/client.test.mjs` | Thao tác trình duyệt, lưu cấu hình, layout và vòng đời media |
| `scripts/Start-AGY-Custom-Themes.ps1` | Khởi chạy binary nền và đọc port CDP hiện tại của AGY |
| `scripts/Stop-AGY-Custom-Themes.ps1` | Dừng đúng tiến trình của thư mục dữ liệu đã chọn |

## HTTP server và dữ liệu

Mỗi lần chạy tạo capability ngẫu nhiên cho các route. Server chỉ lắng nghe loopback, kiểm tra origin, giới hạn upload 150 MB và dùng bốn worker HTTP. Đường dẫn media được kiểm tra để chặn truy cập ra ngoài thư viện. Video hỗ trợ HTTP byte-range và được stream theo đoạn.

Cấu hình và media lưu trên máy, mặc định ở `%LOCALAPPDATA%\AGYCustomThemes`. Thư mục dữ liệu, binary và metadata phiên không được đưa vào Git. Thư viện Rust bên thứ ba có phiên bản và giấy phép riêng trong `Cargo.lock` và THIRD_PARTY.md.

## Wallpaper và Settings

Một lớp wallpaper cố định phủ canvas AGY, không nhận pointer event. Nút ◐ trên thanh công cụ mở HTML dialog trong cùng trang. Client có chế độ preview độc lập để kiểm thử mà không chạm vào ứng dụng đang dùng. Selector của vùng gắn nền có thể cấu hình vì DOM của AGY không phải giao diện ổn định.

Settings chia thành Wallpaper, Giao diện và Hiệu năng. Preview ở bên trái khi đủ chỗ, chuyển sang xếp dọc ở cửa sổ hẹp. Các thay đổi lưu tự động. Người dùng chọn file để xem trước, rồi xác nhận thêm vào thư viện hoặc hủy. Thao tác xóa cũng cần xác nhận.

## Màu và Liquid Glass

Wallpaper, màu tùy chỉnh và các vùng nền trong suốt hoạt động độc lập với công tắc LG. LG bật blur, phản sáng, bo góc và khoảng hở giữa các khung lớn. Tắt LG trả bố cục lớn về gốc. Ô nhập chat vẫn bo góc 24 px khi wallpaper đang bật; tắt wallpaper khôi phục màu và viền gốc của AGY.

Các lớp nền đen bên trong composer được làm trong suốt để không che màu đã chọn. Menu dùng nền đục hơn để chữ dễ đọc. Nút Side Panel nằm trong portal riêng nên được căn theo mép header khi LG bật. Hiệu ứng kính dùng CSS, chưa có khúc xạ WebGPU/WebGL.

## Media khi chạy nền

Có các mức 30, 60, 120 FPS và Không giới hạn. Mức giới hạn điều khiển số lần vẽ ra canvas; không can thiệp tốc độ giải mã hoặc tạo thêm khung nguồn. Khi không giới hạn, media phát trực tiếp.

Video dừng và hủy callback vẽ khi trang ẩn hoặc cửa sổ mất focus. Quay lại sẽ phát tiếp ở thời điểm đã dừng. GIF/WebP giữ khung cuối trên canvas và giải phóng nguồn ảnh; khi mở lại có thể bắt đầu animation từ đầu. Client gắn lại UI bằng sự kiện/observer, không quét DOM theo chu kỳ.

## Quota và ngôn ngữ

Client đọc quota từ React context của composer, chỉ giữ tên model, tỷ lệ còn lại và thời điểm khôi phục. Dữ liệu được đọc tối đa mỗi hai giây khi hiển thị, không gọi thêm API nhà cung cấp. Nếu AGY đổi schema hoặc chưa có dữ liệu, giao diện báo thiếu quota. Chỉ số nằm sau nút chọn model; bảng chi tiết mở khi bấm.

Settings hỗ trợ Tiếng Việt, English, 日本語, 한국어 và 中文. Lựa chọn lưu trong cấu hình riêng, không đổi ngôn ngữ của AGY.

## Kiểm chứng

Build, test Rust, Clippy và các test Node kiểm tra phần backend lẫn client. Test trình duyệt dùng profile, dữ liệu và media mẫu riêng. Kết quả local và kết quả trong AGY thật được ghi riêng trong TEST_REPORT.md; một bài test fixture chạy qua không thay thế việc kiểm tra host thật.

Dự án có mã nguồn và lịch sử Git riêng. Phạm vi tuyên bố về nguồn gốc được ghi trong PROVENANCE.md.

## Pixel pets và theme host

Ba mèo pixel tự vẽ bằng canvas 16×14, không dùng sprite bên ngoài. Một lớp không nhận chuột theo mép trên bên phải ô prompt, CSS animate vị trí/bước chân. Công tắc `pixel_pets` mặc định bật, lưu cùng cấu hình. CSS animation dừng khi mất focus; reduced-motion bỏ chuyển động. Settings tạm ẩn pets để giảm rối.

Wallpaper nền tiếp tục phát khi mở Settings, preview phát cùng lúc. Cả hai vẫn dừng khi trang ẩn hoặc cửa sổ mất focus. Observer riêng chỉ theo dõi class/style của body/html để nhận theme host và cập nhật shade, Settings, màu chữ prompt ngay; không theo dõi attribute của toàn bộ cây DOM. Với đồng bộ màu wallpaper, theme sáng dùng nền ô nhập sáng; màu tự chọn giữ nguyên và màu chữ được tính từ độ sáng nền.

## Host window activity and pet packs

Windows server exposes session-protected `activity` with one boolean (or null on unsupported OS). User32 identifies the foreground window and its minimized status; Kernel32 checks only whether its executable basename is Antigravity.exe. No titles, process paths, keystrokes or content are returned. Client polls every 500 ms; native host activity takes precedence over renderer focus/visibility, so internal dialogs do not freeze background. On activity transitions frame callbacks are reset, and a stalled canvas callback is rearmed after 1.5 s. Other platforms and standalone preview retain document focus/visibility fallback.

A fourth Pet tab groups enable and pack selection. Natural uses local thin-white-line atlas, jersey retains clothing, natural-v1 preserves the original. Personal files stay outside Git; missing packs remain hidden.

## Pet activity priority

Priority: agent streaming/busy → recent prompt input (2.2 s) → temporary reaction → idle rest/walk. Typing and thinking keep pet X fixed. Typing uses atlas row 7, thinking row 6, completion row 8. Hover excludes the last chosen row to prevent immediate repetitions. Agent state checks explicit aria-busy/streaming attributes and Stop control labels, without parsing message content. Only event presence/timing is read for typing; no key capture or prompt text storage.

Default/jersey chat atlases use custom row 9 for eight pondering frames with rotating comic smoke. Native AGY `input-cancel-button` is a first-class busy signal. Hover and click share a no-immediate-repeat random selector; autonomous reactions are scheduled 4.5–9 s apart and cannot override an active AI response. These local atlases are not drop-in upstream pet packs because upstream reserves that row for eye directions.
