# Kiểm thử PADTracker

## Cách chạy

| Lệnh                   | Phạm vi                                                                 |
| ---------------------- | ----------------------------------------------------------------------- |
| `npm run format:check` | Mã nguồn, tài liệu và quy trình GitHub Actions                          |
| `npm test`             | SQLite, đồng hồ, chuông, chuyển ngày, khôi phục và thống kê             |
| `npm run test:e2e`     | Các thao tác trong cửa sổ Electron, Desktop Pet và bảng nhanh           |
| `npm run dist:windows` | Bộ cài NSIS, bản portable và chương trình trong `release/win-unpacked/` |
| `npm run dist:linux`   | AppImage, gói `.deb` và chương trình trong `release/linux-unpacked/`    |

GitHub Actions chạy cùng bộ kiểm thử đầu cuối trên `win-unpacked/PADTracker.exe` và `linux-unpacked/padtracker` trước khi cung cấp artifact tải xuống. Xem [Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml), [Linux build](https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml) và [lệnh kiểm thử bản đóng gói](docs/DEVELOPMENT.md#kiểm-thử-và-đóng-gói).

## Kết quả bản Linux đầu tiên

Trên Ubuntu 26.04 x64 với GNOME (Wayland), kiểm tra định dạng, 47 kiểm thử đơn vị và 68 kiểm tra đầu cuối đều đạt, cả với bản dev lẫn `release/linux-unpacked/padtracker`. Kiểm thử đầu cuối chạy qua X11 trên màn hình ảo Xvfb với openbox. Gói `.deb` giải được phụ thuộc khi giả lập cài bằng apt. AppImage mở được khi có FUSE 2 hoặc với `APPIMAGE_EXTRACT_AND_RUN=1`. Tự khởi động khi đăng nhập ghi và xóa đúng tệp autostart. Việc cài gói `.deb` thật, đăng nhập lại và biểu tượng khay trên GNOME chưa được kiểm tra tự động.

## Kết quả bản 1.2.1

Kiểm tra định dạng, 29 kiểm thử đơn vị và 55 kiểm tra đầu cuối trên tệp `PADTracker.exe` đã cài đều đạt trên Windows x64. Bộ cài NSIS tạo mục PADTracker trong Start Menu. Mở từ lối tắt chạy đúng phiên bản 1.2.1 và giữ dữ liệu đang có.

## Các luồng được kiểm tra

- Nhập và sửa thời lượng, kéo thả bằng chuột, sắp xếp bằng bàn phím, thao tác ở cửa sổ tối thiểu và giao diện sáng, tối.
- Ghi thời gian, chuyển việc, đồng bộ với Desktop Pet, báo chuông khi chạm mục tiêu và chốt phiên ở nửa đêm.
- Âm báo khi cửa sổ chính ẩn, tắt chuông từ pet, di chuyển và thu phóng pet, hỗ trợ giảm chuyển động.
- Lịch sử, thống kê, xuất CSV, sao lưu và khôi phục SQLite, khởi động lại và xóa dữ liệu thử nghiệm.

Kiểm thử dùng dữ liệu riêng trong thư mục tạm. Xuất CSV, sao lưu và khôi phục dùng tệp thật, với đường dẫn chọn sẵn cho trình kiểm thử. Gián đoạn do máy ngủ được mô phỏng bằng đồng hồ có kiểm soát. Việc cài NSIS vào Windows và đăng nhập lại để thử tự khởi động nằm ngoài bộ kiểm thử tự động.

Ảnh chụp từ các lần chạy nằm trong `test-results/`. Các ảnh mới nhất dùng trong tài liệu nằm ở [docs/screenshots](docs/screenshots/).
