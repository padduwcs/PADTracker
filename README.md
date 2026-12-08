# PADTracker

Ứng dụng Windows tiếng Việt để lên kế hoạch trong ngày và ghi lại thời gian làm việc. Dữ liệu lưu trên máy. Bạn có thể sử dụng ứng dụng ngoại tuyến, không cần tài khoản trong app.

## Tải cho Windows x64

- **Bản phát hành** tại [GitHub Releases](https://github.com/padduwcs/PADTracker/releases/latest). Trong **Assets**, tải `PADTracker-Setup-*.exe` để cài hoặc `PADTracker-Portable-*.exe` để mở trực tiếp.
- **Bản kiểm thử mới nhất trên `main`** tại [Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess). Mở lần chạy thành công gần nhất, tải **PADTracker-Windows-x64** trong mục **Artifacts** rồi giải nén. Tệp ZIP chứa bộ cài, bản portable và mã SHA-256.

GitHub yêu cầu quyền truy cập repo để tải. Bộ cài và bản portable chạy trực tiếp trên Windows x64, không cần cài Node.js. Xem [hướng dẫn cài đặt và nâng cấp](docs/USAGE.md#cài-đặt-và-nâng-cấp) nếu Windows hiện SmartScreen hoặc bạn đang dùng bản cũ.

![Màn hình Hôm nay của PADTracker, với kho việc bên trái, đồng hồ ở giữa và tiến độ bên phải](docs/screenshots/today.png)

[Kho công việc](docs/screenshots/library.png) · [Lịch sử](docs/screenshots/history.png) · [Thống kê](docs/screenshots/statistics.png) · [Cài đặt](docs/screenshots/settings-light.png) · [Desktop Pet](docs/screenshots/pet.png)

## Bắt đầu trong một phút

1. Tại **Hôm nay**, kéo một việc từ kho bên trái hoặc bấm `+` cạnh việc. Dùng `+ Thêm công việc` trong danh sách để tạo việc riêng cho ngày đó.
2. Bấm **Bắt đầu** để ghi thời gian. Bạn có thể tạm dừng, đổi việc hoặc dùng dấu kiểm để hoàn thành.
3. Khi chuông báo, bấm **Tắt chuông** trong app, trên pet hoặc ở khay Windows. Đến 00:00, phiên đang chạy được chốt vào Lịch sử và ngày mới bắt đầu với danh sách trống.
4. Mở **Lịch sử** để xem từng phiên hoặc xuất CSV. Dùng **Cài đặt → Dữ liệu → Sao lưu** để lưu một bản SQLite có thể khôi phục.

Nút `×` đưa PADTracker xuống khay hệ thống để đồng hồ tiếp tục chạy. Dùng **Thoát hẳn** trong Cài đặt nếu cần đóng app trước khi cập nhật. [Hướng dẫn sử dụng đầy đủ](docs/USAGE.md)

## Chạy từ mã nguồn

Cần Windows x64, Git và Node.js 22.12 trở lên. Bản build GitHub dùng Node.js 24.

```powershell
git clone https://github.com/padduwcs/PADTracker.git
cd PADTracker
npm ci
npm run dev
```

| Lệnh                   | Kết quả                                     |
| ---------------------- | ------------------------------------------- |
| `npm run build`        | Biên dịch renderer và Electron              |
| `npm start`            | Mở bản đã biên dịch                         |
| `npm test`             | Chạy kiểm thử logic và SQLite               |
| `npm run test:e2e`     | Kiểm thử các luồng chính trên Electron      |
| `npm run dist:windows` | Tạo bộ cài và bản portable trong `release/` |

[Phát triển và đóng gói](docs/DEVELOPMENT.md) · [Kết quả kiểm thử](VALIDATION.md) · [Lịch sử thay đổi](CHANGELOG.md) · [Nguồn đồ họa](docs/ARTWORK.md) · [Báo lỗi trên GitHub](https://github.com/padduwcs/PADTracker/issues/new)
