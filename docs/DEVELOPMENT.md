# Phát triển PADTracker

## Môi trường

Dùng Windows x64, macOS hoặc Linux x64 và Node.js 22.12 trở lên. Để khớp GitHub Actions, dùng Node.js 24. Chạy các lệnh dưới đây từ thư mục có `package.json`.

```powershell
npm ci
npm run dev
```

### Trên Linux

Ubuntu 24.04 trở lên chặn user namespace, nên Electron trong `node_modules` không mở được sandbox và dừng với lỗi `The SUID sandbox helper binary was found, but is not configured correctly`. Sau mỗi lần `npm ci`, cấp quyền cho trình sandbox một lần:

```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

Nếu thư mục `node_modules/electron/dist` không có, chạy `node node_modules/electron/install.js` để tải Electron. Trong phiên Wayland, PADTracker tự khởi động lại qua XWayland với `--ozone-platform=x11`, vì Desktop Pet cần đặt vị trí cửa sổ và nổi trên cùng. `npm run dev` truyền sẵn cờ này để Electron không phải khởi động lại. Windows bỏ qua cờ.

### Trên macOS

Không cần chuẩn bị thêm. Bản dev hiện biểu tượng rái cá trên Dock. Nút cửa sổ do macOS vẽ, nên thanh tiêu đề của PADTracker ẩn ba nút của Windows và Linux. `npm run dev` truyền `--ozone-platform=x11` cho Linux, macOS bỏ qua cờ này. **Tự khởi động khi đăng nhập** chỉ có tác dụng với bản đã đóng gói, vì bản dev sẽ đăng ký chính Electron.

### Chạy bản dev

Vite chạy tại `127.0.0.1:5173` và cập nhật renderer khi sửa React hoặc CSS. Khởi động lại `npm run dev` khi sửa `electron/` hay phần mã dùng chung với tiến trình chính. Nếu một phiên PADTracker đang chạy trong khay, hãy **Thoát hẳn** trước khi mở phiên dev do ứng dụng chỉ chạy một instance trên cùng thư mục dữ liệu.

## Kiểm thử và đóng gói

```powershell
npm run format:check
npm test
npm run test:e2e
npm run dist:windows
```

Định dạng lại mã bằng `npm run format`. Kiểm thử đầu cuối dùng một thư mục dữ liệu tạm và ghi ảnh vào `test-results/`. Node.js và Internet cần cho lần cài phụ thuộc hoặc tải công cụ đóng gói. Ứng dụng đã đóng gói chạy ngoại tuyến.

`npm run dist:linux` tạo `PADTracker-<phiên-bản>-x86_64.AppImage`, `padtracker_<phiên-bản>_amd64.deb` và thư mục `release/linux-unpacked/`. Lệnh này chạy được trên Linux x64. Gói `.deb` cài app vào `/opt/PADTracker`, thêm lệnh `padtracker` và hồ sơ AppArmor cho Ubuntu 24.04 trở lên.

`npm run dist:mac` tạo `PADTracker-<phiên-bản>-universal.dmg` và thư mục `release/mac-universal/`. Lệnh này chạy trên macOS và tải Electron cho cả x64 lẫn arm64 rồi ghép thành một app universal. App được ký ad-hoc (`identity: "-"`) để chạy được trên Mac chip Apple, nhưng chưa có chứng chỉ Developer ID nên chưa được công chứng. Cấu hình đặt `mergeASARs: false`: hai gói `app.asar` giống hệt nhau vì app chỉ có JavaScript, còn bước ghép ASAR của `@electron/universal` tạo gói rỗng khi chạy với `minimatch` 11 mà phần `overrides` trong `package.json` ép dùng. Icon `build/icon.png` 1024 px do `scripts/cut-logo.py` tạo, electron-builder chuyển thành `.icns`.

`npm run dist:windows` tạo `PADTracker-Setup-<phiên-bản>.exe`, `PADTracker-Portable-<phiên-bản>.exe` và thư mục `release/win-unpacked/`. Có thể dùng `npm run dist` hoặc `npm run dist:portable` để chỉ tạo một loại. Giữ nguyên các tệp đi kèm khi mở `win-unpacked/PADTracker.exe`.

Chạy kiểm thử trên chương trình vừa đóng gói bằng PowerShell.

```powershell
$env:PAD_TEST_EXECUTABLE = (Resolve-Path 'release/win-unpacked/PADTracker.exe').Path
try {
    node scripts/smoke.mjs
} finally {
    Remove-Item Env:PAD_TEST_EXECUTABLE
}
```

Trên Linux, chạy kiểm thử bản đóng gói bằng lệnh sau. Kiểm thử mở nhiều cửa sổ, nên có thể dùng `xvfb-run` cùng một trình quản lý cửa sổ như `openbox` để chạy trên màn hình ảo.

```bash
PAD_TEST_EXECUTABLE="$PWD/release/linux-unpacked/padtracker" node scripts/smoke.mjs
```

Trên macOS, chạy kiểm thử bản đóng gói bằng lệnh sau.

```bash
PAD_TEST_EXECUTABLE="$PWD/release/mac-universal/PADTracker.app/Contents/MacOS/PADTracker" node scripts/smoke.mjs
```

[macOS build](https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml) làm tương tự trên macOS 15 và đính kèm tệp `.dmg` cùng `SHA256SUMS.txt`.

[Linux build](https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml) làm tương tự trên Ubuntu 24.04 và đính kèm AppImage, gói `.deb` cùng `SHA256SUMS.txt`.

[Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml) kiểm thử bản đóng gói và đính kèm hai tệp `.exe` cùng `SHA256SUMS.txt` khi thành công. Các lượt build từ `main` là bản thử có thể tải trong **Artifacts**, lưu trong 30 ngày. Việc đóng gói không cần token phát hành. Phiên bản trong `package.json` và `package-lock.json` dùng để đặt tên các tệp.

## Tìm phần mã cần sửa

| Thư mục     | Nội dung                                                  |
| ----------- | --------------------------------------------------------- |
| `src/`      | React, các màn hình, Desktop Pet và bảng nhanh            |
| `electron/` | Cửa sổ, khay, IPC, SQLite, đồng hồ và sao lưu             |
| `shared/`   | Kiểu dữ liệu và phép tính thời gian, thống kê             |
| `public/`   | Ảnh, biểu tượng và âm báo đóng gói                        |
| `tests/`    | Kiểm thử SQLite, timer và thống kê với đồng hồ điều khiển |
| `scripts/`  | Kiểm thử giao diện và công cụ chuẩn bị tài nguyên         |

Renderer chạy trong Electron sandbox và dùng các hàm giới hạn từ `preload.ts`. Tiến trình chính đo thời gian theo timestamp và ghi SQLite qua `sql.js`. Checkpoint thường ghi mỗi 30 giây trong lúc chạy, còn thao tác đổi trạng thái, giờ báo chuông và hết ngày được lưu ngay. Các khoảng máy ngủ, khóa màn hình hoặc nhịp kiểm tra ngắt quá 20 giây không được tính vào thời gian làm việc. Khi thay đổi cấu trúc SQLite, cập nhật `SCHEMA` và thêm migration trong `electron/store.ts` để dữ liệu cũ tiếp tục mở được.

Khi báo lỗi, ghi phiên bản PADTracker, phiên bản Windows, macOS hoặc bản Linux cùng môi trường desktop, các bước tái hiện và điều bạn mong xảy ra. Có thể đính kèm ảnh đã ẩn tên công việc cá nhân. Dùng [GitHub Issues](https://github.com/padduwcs/PADTracker/issues) để theo dõi.
