# Kiểm thử PADTracker

## Cách chạy

| Lệnh                   | Phạm vi                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| `npm run format:check` | Mã nguồn, tài liệu và quy trình GitHub Actions                          |
| `npm test`             | SQLite, đồng hồ, chuông, chuyển ngày, khôi phục và thống kê             |
| `npm run test:e2e`     | Các thao tác trong cửa sổ Electron, Desktop Pet và bảng nhanh           |
| `npm run dist:windows` | Bộ cài NSIS, bản portable và chương trình trong `release/win-unpacked/` |
| `npm run dist:mac`     | Tệp `.dmg` universal và app trong `release/mac-universal/`              |
| `npm run dist:linux`   | AppImage, gói `.deb` và chương trình trong `release/linux-unpacked/`    |

GitHub Actions chạy cùng bộ kiểm thử đầu cuối trên `win-unpacked/PADTracker.exe`, `mac-universal/PADTracker.app` và `linux-unpacked/padtracker` trước khi cung cấp artifact tải xuống. Xem [Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml), [macOS build](https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml), [Linux build](https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml) và [lệnh kiểm thử bản đóng gói](docs/DEVELOPMENT.md#kiểm-thử-và-đóng-gói).

## Kết quả bản macOS đầu tiên

Trên macOS 26.7 x64 với một màn hình Retina, kiểm tra định dạng, 47 kiểm thử đơn vị và 68 kiểm tra đầu cuối đều đạt, cả với bản dev lẫn `release/mac-universal/PADTracker.app`. App universal chứa cả x64 và arm64, chữ ký ad-hoc đạt `codesign --verify --deep --strict`.

Trên bản đóng gói, các bước sau được kiểm tra thêm qua Playwright:

- Ba nút cửa sổ của macOS nằm phía trên logo, thanh tiêu đề không còn nút riêng của PADTracker, và menu **Sửa** có Sao chép, Dán, Chọn tất cả.
- Bảng nhanh nhận focus khi mở và tự đóng khi focus chuyển sang cửa sổ khác.
- Pet luôn nổi trên cùng và có mặt trên mọi Space.

Trên GitHub Actions, workflow macOS build chạy trên máy macOS 15 chip Apple. 68 kiểm tra đầu cuối trên `PADTracker.app` đã đóng gói đều đạt, nên phần arm64 của app universal cũng đã chạy thật.

Chưa kiểm tra: bấm biểu tượng thật trên thanh menu, mở tệp `.dmg` tải từ Internet qua Gatekeeper, và đăng nhập lại để thử tự khởi động.

## Kết quả bản Linux đầu tiên

Trên Ubuntu 26.04 x64 với GNOME 50 (Wayland, hai màn hình scale 125%, một màn hình xoay dọc), kiểm tra định dạng, 47 kiểm thử đơn vị và 68 kiểm tra đầu cuối đều đạt. Kiểm thử đầu cuối chạy trên màn hình GNOME thật và trên màn hình ảo Xvfb với openbox, cả với bản dev lẫn `release/linux-unpacked/padtracker`.

Trên màn hình GNOME thật, các bước sau được kiểm tra thêm bằng D-Bus và thuộc tính cửa sổ X11:

- Mở app trong phiên Wayland, kể cả từ AppImage, tự chạy lại qua XWayland, và pet nằm đúng góc dưới bên phải màn hình chính.
- Biểu tượng khay đăng ký với GNOME. Các mục **Bảng nhanh**, **Mở PADTracker**, **Hiện desktop pet** và **Thoát PADTracker** chạy đúng. Bảng nhanh nhận focus và tự đóng khi focus chuyển đi. Thoát dừng mọi tiến trình.
- Cửa sổ chính nhận focus khi mở. Pet hiện mà không giành focus, luôn nổi trên cùng, có mặt trên mọi workspace và không xuất hiện trên dock hay trong Alt+Tab.
- Tệp autostart đạt `desktop-file-validate`. Chạy tệp này bằng `gio launch` mở PADTracker ở chế độ nền, chỉ hiện pet.

Gói `.deb` cài bằng apt trên chính máy này. Mục PADTracker trong menu đạt `desktop-file-validate` và mở thẳng qua XWayland. Hồ sơ AppArmor được nạp, nên Electron chạy trong sandbox thật: renderer có user namespace riêng và seccomp, không cần `--no-sandbox`, và tăng tốc GPU vẫn bật. AppImage mở được khi có FUSE 2 hoặc với `APPIMAGE_EXTRACT_AND_RUN=1`. Việc đăng nhập lại để thử tự khởi động chưa được kiểm tra, thay vào đó tệp autostart được chạy bằng `gio launch`.

## Kết quả bản 1.2.1

Kiểm tra định dạng, 29 kiểm thử đơn vị và 55 kiểm tra đầu cuối trên tệp `PADTracker.exe` đã cài đều đạt trên Windows x64. Bộ cài NSIS tạo mục PADTracker trong Start Menu. Mở từ lối tắt chạy đúng phiên bản 1.2.1 và giữ dữ liệu đang có.

## Các luồng được kiểm tra

- Nhập và sửa thời lượng, kéo thả bằng chuột, sắp xếp bằng bàn phím, thao tác ở cửa sổ tối thiểu và giao diện sáng, tối.
- Ghi thời gian, chuyển việc, đồng bộ với Desktop Pet, báo chuông khi chạm mục tiêu và chốt phiên ở nửa đêm.
- Âm báo khi cửa sổ chính ẩn, tắt chuông từ pet, di chuyển và thu phóng pet, hỗ trợ giảm chuyển động.
- Lịch sử, thống kê, xuất CSV, sao lưu và khôi phục SQLite, khởi động lại và xóa dữ liệu thử nghiệm.

Kiểm thử dùng dữ liệu riêng trong thư mục tạm. Xuất CSV, sao lưu và khôi phục dùng tệp thật, với đường dẫn chọn sẵn cho trình kiểm thử. Gián đoạn do máy ngủ được mô phỏng bằng đồng hồ có kiểm soát. Việc cài NSIS vào Windows và đăng nhập lại để thử tự khởi động nằm ngoài bộ kiểm thử tự động.

Ảnh chụp từ các lần chạy nằm trong `test-results/`. Các ảnh mới nhất dùng trong tài liệu nằm ở [docs/screenshots](docs/screenshots/).
