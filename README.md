<p align="center">
  <img src="public/icon.png" alt="Logo rái cá của PADTracker" width="128" height="128">
</p>

<h1 align="center">PADTracker</h1>

<p align="center">
  <strong>Personal Activity &amp; Duration Tracker</strong><br>
  Lên kế hoạch trong ngày và ghi lại thời gian làm việc trên Windows, macOS và Linux.
</p>

<p align="center">
  <a href="https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml?query=branch%3Amain"><img src="https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml/badge.svg?branch=main" alt="Windows build"></a>
  <a href="https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml?query=branch%3Amain"><img src="https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml/badge.svg?branch=main" alt="macOS build"></a>
  <a href="https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml?query=branch%3Amain"><img src="https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml/badge.svg?branch=main" alt="Linux build"></a>
  <a href="#tải-cho-windows-x64"><img src="https://img.shields.io/badge/Windows-x64-286D70" alt="Windows x64"></a>
  <a href="#tải-cho-macos"><img src="https://img.shields.io/badge/macOS-Apple%20Silicon%20%7C%20Intel-286D70" alt="macOS cho chip Apple và Intel"></a>
  <a href="#tải-cho-linux-x64"><img src="https://img.shields.io/badge/Linux-x64-286D70" alt="Linux x64"></a>
  <a href="#chạy-từ-mã-nguồn"><img src="https://img.shields.io/badge/Node.js-22.12%2B-517A55" alt="Node.js 22.12 trở lên"></a>
</p>

<p align="center">
  <a href="#tải-cho-windows-x64"><strong>Tải PADTracker</strong></a>
  · <a href="docs/USAGE.md">Hướng dẫn sử dụng</a>
  · <a href="CHANGELOG.md">Có gì mới</a>
</p>

Giao diện tiếng Việt, chạy ngoại tuyến và lưu dữ liệu trên máy. Bạn có thể theo dõi công việc bằng đồng hồ, xem lại Lịch sử và điều khiển nhanh từ Desktop Pet.

## Tải cho Windows x64

- **Bản mới nhất đã qua kiểm thử** tại [Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess). Mở lần chạy thành công gần nhất, tải **PADTracker-Windows-x64** trong mục **Artifacts** rồi giải nén. Chạy `PADTracker-Setup-*.exe` để cài, sau đó bấm phím Windows và gõ **PADTracker** để mở. Bản `PADTracker-Portable-*.exe` mở trực tiếp.
- **Các bản phát hành** có sẵn tại [GitHub Releases](https://github.com/padduwcs/PADTracker/releases/latest).

GitHub yêu cầu quyền truy cập repo để tải. Bộ cài và bản portable chạy trực tiếp trên Windows x64, không cần cài Node.js. Xem [hướng dẫn cài đặt và nâng cấp](docs/USAGE.md#cài-đặt-và-nâng-cấp) nếu Windows hiện SmartScreen hoặc bạn đang dùng bản cũ.

## Tải cho macOS

- **Bản mới nhất đã qua kiểm thử** tại [macOS build](https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml?query=branch%3Amain+is%3Asuccess). Tải **PADTracker-macOS-universal** trong mục **Artifacts** rồi giải nén.
- Mở `PADTracker-*-universal.dmg` và kéo **PADTracker** vào **Applications**. Một tệp chạy được trên cả Mac chip Apple (M1 trở lên) và Mac Intel, từ macOS 12 trở lên.
- Bản macOS chưa được Apple công chứng, nên lần mở đầu tiên macOS sẽ chặn. Vào **Cài đặt hệ thống → Quyền riêng tư & Bảo mật**, bấm **Vẫn mở** cạnh dòng báo PADTracker, xem [hướng dẫn cài đặt trên macOS](docs/USAGE.md#trên-macos).

## Tải cho Linux x64

- **Bản mới nhất đã qua kiểm thử** tại [Linux build](https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml?query=branch%3Amain+is%3Asuccess). Tải **PADTracker-Linux-x64** trong mục **Artifacts** rồi giải nén.
- **Các bản phát hành** từ 1.7.0 có tệp Linux tại [GitHub Releases](https://github.com/padduwcs/PADTracker/releases/latest).
- Trên Ubuntu, Debian và các bản dựa trên chúng, cài gói `.deb` bằng `sudo apt install ./padtracker_*_amd64.deb`, sau đó mở **PADTracker** từ danh sách ứng dụng.
- Trên các bản Linux khác, dùng `PADTracker-*-x86_64.AppImage`: cho phép chạy bằng `chmod +x` rồi mở tệp. AppImage cần FUSE 2, xem [hướng dẫn cài đặt trên Linux](docs/USAGE.md#trên-linux).

![Màn hình Hôm nay của PADTracker, với kho việc bên trái, đồng hồ ở giữa và tiến độ bên phải](docs/screenshots/today.png)

[Kho công việc](docs/screenshots/library.png) · [Lịch sử](docs/screenshots/history.png) · [Thống kê](docs/screenshots/statistics.png) · [Cài đặt](docs/screenshots/settings-light.png) · [Desktop Pet](docs/screenshots/pet.png)

## Bắt đầu trong một phút

1. Tại **Hôm nay**, kéo một việc từ kho bên trái hoặc bấm `+` cạnh việc. Dùng `+ Thêm công việc` trong danh sách để tạo việc riêng cho ngày đó.
2. Bấm **Bắt đầu** để ghi thời gian. Kéo thanh thời gian nếu cần chỉnh lại. Dùng menu `…` để kết thúc việc.
3. Khi chuông báo, bấm **Tắt chuông** trong app, trên pet hoặc ở khay hệ thống. Đến 00:00, phiên đang chạy được chốt vào Lịch sử. Việc bật **Lặp hằng ngày** xuất hiện trong ngày mới với thời gian bằng 0.
4. Mở **Lịch sử** để xem từng phiên hoặc xuất CSV. Dùng **Cài đặt → Dữ liệu → Sao lưu** để lưu một bản SQLite có thể khôi phục.

Nút `×` đưa PADTracker xuống khay hệ thống để đồng hồ tiếp tục chạy. Trên macOS, nút đỏ của cửa sổ làm điều tương tự và PADTracker ở lại trên thanh menu. Dùng **Thoát hẳn** trong Cài đặt nếu cần đóng app trước khi cập nhật. [Hướng dẫn sử dụng đầy đủ](docs/USAGE.md)

## Chạy từ mã nguồn

Cần Windows x64, macOS hoặc Linux x64, Git và Node.js 22.12 trở lên. Bản build GitHub dùng Node.js 24. Trên Linux, xem thêm [phần chuẩn bị riêng](docs/DEVELOPMENT.md#trên-linux).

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
| `npm run dist:mac`     | Tạo tệp `.dmg` universal trong `release/`   |
| `npm run dist:linux`   | Tạo AppImage và gói `.deb` trong `release/` |

[Phát triển và đóng gói](docs/DEVELOPMENT.md) · [Kết quả kiểm thử](VALIDATION.md) · [Lịch sử thay đổi](CHANGELOG.md) · [Nguồn đồ họa](docs/ARTWORK.md) · [Báo lỗi trên GitHub](https://github.com/padduwcs/PADTracker/issues/new)
