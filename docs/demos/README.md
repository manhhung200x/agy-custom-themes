# GIF thao tác redRum-wallpaper

## Quay thật trên máy Hùng

Hai GIF này quay từ AGY thật bằng thao tác Windows, cắt vùng Settings; không chứa media/chat cá nhân.

![Bật/tắt LG thật](live-agy-liquid-glass.gif)

![Đổi ngôn ngữ thật](live-agy-language.gif)

## Bộ demo mẫu tái tạo được


Các GIF được quay từ code thật trong trình duyệt riêng, với workspace và wallpaper mẫu tự tạo. Không có nội dung chat, media cá nhân hoặc dữ liệu tài khoản. Quota trong demo là dữ liệu fixture để minh họa, không phải quota tài khoản thật.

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

GIF này minh họa thao tác chọn giới hạn FPS; không phải phép đo hiệu năng hay video 120 FPS.

## Quota và bảng chi tiết

![Quota mẫu và bảng chi tiết](06-quota-details.gif)

## Quay lại

Cần bản build ở `dist/hung-wallpaper.exe`, Edge và Python. Có thể chỉ định binary bằng `HUNG_WALLPAPER_EXE` hoặc trình duyệt bằng `HUNG_BROWSER`.

```powershell
python -m pip install --target "$env:TEMP\redrum-gif-python" Pillow
$env:PYTHONPATH="$env:TEMP\redrum-gif-python"
node scripts/Record-Settings-Demos.mjs
```

Script chạy thử từng luồng trước khi quay, tự tạo server/profile/media tạm riêng và dừng các tiến trình do nó tạo. Các khung PNG trung gian nằm trong thư mục tạm; chỉ GIF hoàn chỉnh được ghi vào đây.
