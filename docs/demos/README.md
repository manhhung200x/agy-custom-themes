# Thao tác với AGY Custom Themes

## Quay trong AGY thật

Bật/tắt LG và đổi English sang Tiếng Việt bằng chuột, bàn phím trong AGY đang chạy. GIF chỉ lấy vùng tùy chọn Settings, bỏ preview, tên media, nội dung chat và thông tin tài khoản. Sau khi quay, các lựa chọn được trả về trạng thái ban đầu.

![Bật/tắt LG thật](live-agy-liquid-glass.gif)

![Đổi ngôn ngữ thật](live-agy-language.gif)

## Demo trong workspace mẫu


Sáu GIF sau chạy client thật trong trình duyệt riêng, dùng workspace và wallpaper mẫu. Quota là dữ liệu test. Bộ demo không dùng nội dung chat, media cá nhân hoặc dữ liệu tài khoản.

## Settings và chuyển tab

![Settings và ba tab](01-settings-tabs.gif)

## Đổi ngôn ngữ

![Việt, Anh, Nhật, Hàn, Trung](02-languages.gif)

## Màu, độ đậm và blur

![Tùy chỉnh khung chat](03-chat-colors.gif)

## Bật/tắt Liquid Glass

![Bố cục LG và bố cục gốc, ô nhập luôn bo góc](04-glass-on-off.gif)

## Giới hạn FPS

![30, 60, 120 FPS và Không giới hạn](05-frame-rate.gif)

GIF ghi thao tác chọn giới hạn FPS. Nó không đo hiệu năng hoặc phát ở 120 FPS.

## Quota và bảng chi tiết

![Quota mẫu và bảng chi tiết](06-quota-details.gif)

## Tự quay bộ demo mẫu

Chuẩn bị bản build ở `dist/agy-custom-themes.exe`, Edge và Python. Đặt `AGY_THEMES_EXE` nếu dùng binary khác, hoặc `AGY_THEMES_BROWSER` để chọn trình duyệt.

```powershell
python -m pip install --target "$env:TEMP\agy-themes-gif-python" Pillow
$env:PYTHONPATH="$env:TEMP\agy-themes-gif-python"
node scripts/Record-Settings-Demos.mjs
```

Script thử từng luồng trước khi quay, tạo server, profile và media riêng trong thư mục tạm, rồi dừng các tiến trình do nó tạo. PNG trung gian ở thư mục tạm; GIF hoàn chỉnh được ghi vào thư mục này. Hai GIF AGY thật ở đầu trang được quay riêng bằng thao tác Windows, không do script demo mẫu tạo ra.
