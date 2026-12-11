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
  <a href="#tải-padtracker"><img src="https://img.shields.io/badge/Windows-x64-286D70" alt="Windows x64"></a>
  <a href="#tải-padtracker"><img src="https://img.shields.io/badge/macOS-Apple%20Silicon%20%7C%20Intel-286D70" alt="macOS cho chip Apple và Intel"></a>
  <a href="#tải-padtracker"><img src="https://img.shields.io/badge/Linux-x64-286D70" alt="Linux x64"></a>
  <a href="#chạy-từ-mã-nguồn"><img src="https://img.shields.io/badge/Node.js-22.12%2B-517A55" alt="Node.js 22.12 trở lên"></a>
</p>

<p align="center">
  <a href="#tải-padtracker"><strong>Tải PADTracker</strong></a>
  · <a href="docs/USAGE.md">Hướng dẫn sử dụng</a>
  · <a href="CHANGELOG.md">Có gì mới</a>
</p>

Giao diện tiếng Việt, chạy ngoại tuyến và lưu dữ liệu trên máy. Bạn có thể theo dõi công việc bằng đồng hồ, xem lại Lịch sử và điều khiển nhanh từ Desktop Pet.

## Tải PADTracker

Tải bản mới nhất tại **[GitHub Releases](https://github.com/padduwcs/PADTracker/releases/latest)**. App chạy ngoại tuyến, không cần cài thêm gì.

| Máy của bạn                             | Tệp cần tải                    | Cách cài                                               |
| --------------------------------------- | ------------------------------ | ------------------------------------------------------ |
| Windows 10, 11 (x64)                    | `PADTracker-Setup-*.exe`       | Chạy bộ cài, rồi bấm phím Windows và gõ **PADTracker** |
| Windows, không muốn cài                 | `PADTracker-Portable-*.exe`    | Mở tệp trực tiếp                                       |
| macOS 12 trở lên, chip Apple hoặc Intel | `PADTracker-*-universal.dmg`   | Mở tệp, kéo **PADTracker** vào **Applications**        |
| Ubuntu, Debian, Linux Mint (x64)        | `padtracker_*_amd64.deb`       | `sudo apt install ./padtracker_*_amd64.deb`            |
| Các bản Linux x64 khác                  | `PADTracker-*-x86_64.AppImage` | `chmod +x` rồi mở tệp. Cần FUSE 2                      |

Các tệp cài chưa được ký số, nên lần mở đầu tiên Windows có thể hiện SmartScreen, còn macOS sẽ chặn cho đến khi bạn bấm **Vẫn mở** trong **Cài đặt hệ thống → Quyền riêng tư & Bảo mật**. Xem [hướng dẫn cài đặt và nâng cấp](docs/USAGE.md#cài-đặt-và-nâng-cấp) cho từng hệ điều hành. Tệp `SHA256SUMS.txt` đi kèm giúp bạn kiểm tra tệp tải về.

Muốn dùng thử bản mới nhất trước khi phát hành, đăng nhập GitHub rồi tải trong mục **Artifacts** của lần build thành công gần nhất: [Windows](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess), [macOS](https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml?query=branch%3Amain+is%3Asuccess), [Linux](https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml?query=branch%3Amain+is%3Asuccess).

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

## Giấy phép

PADTracker là phần mềm mã nguồn mở theo [giấy phép MIT](LICENSE). Bạn được dùng, sửa và chia sẻ lại, miễn là giữ thông báo bản quyền.
