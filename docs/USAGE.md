# Hướng dẫn sử dụng PADTracker

## Cài đặt và nâng cấp

### Trên Windows

Tải tệp Windows x64 từ [Releases](https://github.com/padduwcs/PADTracker/releases/latest) hoặc từ [Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess). Nếu tải từ Windows build, giải nén artifact **PADTracker-Windows-x64** trước khi mở tệp.

| Tệp                         | Cách mở                                                         |
| --------------------------- | --------------------------------------------------------------- |
| `PADTracker-Setup-*.exe`    | Chạy bộ cài, sau đó bấm phím Windows và gõ **PADTracker** để mở |
| `PADTracker-Portable-*.exe` | Mở tệp trực tiếp. Dữ liệu vẫn lưu trong hồ sơ Windows của bạn   |

Bộ cài và portable chưa ký số nên Windows có thể hiện SmartScreen. Nếu cần xác minh tệp tải xuống, chạy `Get-FileHash -Algorithm SHA256 -LiteralPath 'tên-tệp.exe'` trong PowerShell và so với dòng của tệp trong `SHA256SUMS.txt` đi kèm.

Để nâng cấp, sao lưu trong **Cài đặt → Dữ liệu**, chọn **Thoát hẳn** rồi mở bộ cài mới hoặc thay tệp portable. PADTracker dùng lại dữ liệu trong hồ sơ Windows. Ứng dụng hiện cập nhật thủ công.

### Trên macOS

Tải tệp `.dmg` từ [Releases](https://github.com/padduwcs/PADTracker/releases/latest), bắt đầu từ bản 1.8.0, hoặc tải artifact **PADTracker-macOS-universal** từ [macOS build](https://github.com/padduwcs/PADTracker/actions/workflows/macos.yml?query=branch%3Amain+is%3Asuccess) rồi giải nén. Tệp `PADTracker-*-universal.dmg` chạy được trên Mac chip Apple (M1 trở lên) và Mac Intel, từ macOS 12 Monterey trở lên.

1. Mở tệp `.dmg` và kéo **PADTracker** vào thư mục **Applications**.
2. Mở PADTracker từ Launchpad hoặc thư mục Applications. Bản macOS chưa được Apple công chứng, nên lần đầu macOS báo không thể xác minh ứng dụng. Bấm **Xong**.
3. Vào **Cài đặt hệ thống → Quyền riêng tư & Bảo mật**, cuộn xuống phần **Bảo mật** và bấm **Vẫn mở** cạnh dòng báo PADTracker. Xác nhận bằng mật khẩu hoặc Touch ID. Từ lần sau, PADTracker mở bình thường.

Nếu không thấy nút **Vẫn mở**, mở Terminal và chạy `xattr -dr com.apple.quarantine /Applications/PADTracker.app`, rồi mở lại app. Để xác minh tệp tải xuống, chạy `shasum -a 256 -c SHA256SUMS.txt` trong thư mục đã giải nén.

Để nâng cấp, chọn **Thoát hẳn**, rồi kéo bản mới vào **Applications** và chọn **Thay thế**. Dữ liệu nằm ở `~/Library/Application Support/PADTracker/padtracker.sqlite` và được giữ nguyên khi xóa app.

### Trên Linux

Tải tệp Linux x64 từ [Releases](https://github.com/padduwcs/PADTracker/releases/latest), bắt đầu từ bản 1.7.0, hoặc tải artifact **PADTracker-Linux-x64** từ [Linux build](https://github.com/padduwcs/PADTracker/actions/workflows/linux.yml?query=branch%3Amain+is%3Asuccess) rồi giải nén. Bản Linux dành cho máy x64 có giao diện đồ họa (GNOME, KDE Plasma, Cinnamon, Xfce…).

| Tệp                            | Cách mở                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `padtracker_*_amd64.deb`       | Ubuntu, Debian, Linux Mint: chạy `sudo apt install ./padtracker_*_amd64.deb` rồi mở từ menu |
| `PADTracker-*-x86_64.AppImage` | Các bản Linux khác: chạy `chmod +x PADTracker-*-x86_64.AppImage` rồi mở tệp                 |

- AppImage cần thư viện FUSE 2. Trên Ubuntu 24.04 trở lên, cài bằng `sudo apt install libfuse2t64`. Nếu không muốn cài, mở tệp với `--appimage-extract-and-run`.
- Gói `.deb` cài kèm hồ sơ AppArmor để Electron chạy trong sandbox trên Ubuntu 24.04 trở lên. AppImage tự tắt sandbox trên máy không cho phép user namespace.
- Để xác minh tệp tải xuống, chạy `sha256sum -c SHA256SUMS.txt --ignore-missing` trong thư mục đã giải nén.
- Để nâng cấp, chọn **Thoát hẳn**, rồi cài gói `.deb` mới hoặc thay tệp AppImage. Dữ liệu nằm ở `~/.config/PADTracker/padtracker.sqlite` và được giữ nguyên khi gỡ gói.

Trong phiên Wayland, PADTracker tự chạy qua XWayland vì Wayland không cho ứng dụng tự đặt vị trí cửa sổ hay giữ cửa sổ nổi trên cùng, hai điều Desktop Pet cần. Nếu vẫn muốn chạy Wayland gốc, mở app với `--ozone-platform=wayland`. Khi đó pet có thể không giữ được vị trí.

## Lên kế hoạch và ghi thời gian

- Tại **Hôm nay**, kéo công việc từ kho bên trái vào vị trí bạn muốn. Nút `+` cạnh việc thêm xuống cuối danh sách. Bạn có thể thêm cùng một việc nhiều lần, mỗi dòng có thời gian riêng.
- Tại **Kho công việc**, mở menu `…` hoặc bấm chuột phải vào thẻ để thêm vào Hôm nay. Dùng **Hoàn tác** nếu thêm nhầm. Kho có tám công việc mẫu có thể sửa, lưu trữ hoặc xóa.
- Dùng **+ Thêm công việc** trong danh sách Hôm nay để tạo việc chỉ dùng trong ngày. Bấm tên một việc để sửa thời lượng và biểu tượng. Chọn **Linh hoạt** nếu việc không có thời lượng dự kiến.
- Kéo một dòng để sắp xếp. Với bàn phím, đưa focus vào tay nắm của dòng, bấm Space, dùng phím mũi tên rồi bấm Space để thả. Escape hủy kéo.
- Bấm **Bắt đầu** để ghi thời gian. Bắt đầu việc khác sẽ tạm dừng việc đang chạy. Mở menu `…` để **Kết thúc việc**, **Mở lại việc** hoặc bỏ việc khỏi Hôm nay. Thời gian đã ghi vẫn nằm trong Lịch sử.
- Kéo thanh thời gian để tăng hoặc giảm thời gian đã làm. Bấm vào số thời gian để nhập chính xác. Sau khi lưu, có thể bấm **Hoàn tác** trên thông báo. Lịch sử ghi các thay đổi này dưới mục **Điều chỉnh thủ công**.
- Thẻ **Tiến độ hôm nay** cộng mọi thời gian vào **Đã làm**. Vòng phần trăm chỉ tính thời gian đạt được so với các mục tiêu cố định. App hiện cảnh báo nếu mục tiêu vượt 24 giờ hoặc phần việc còn lại vượt thời gian đến hết ngày. Bạn vẫn có thể lưu và tiếp tục ghi thời gian.

## Chuông và ngày mới

Mỗi việc trong ngày kích hoạt chuông một lần khi đồng hồ đạt thời lượng dự kiến hoặc khi bạn chọn **Kết thúc việc** trước đó. Việc linh hoạt báo lúc bạn chọn **Kết thúc việc**. Tiếng chuông lặp nhẹ cho đến khi bạn bấm **Tắt chuông**. Bạn cũng có thể tắt âm trong **Cài đặt → Ứng dụng → Âm báo công việc**.

Khi thời gian chạm mốc dự kiến, việc hiện **Đạt mục tiêu**. Đồng hồ vẫn ghi đến khi bạn tạm dừng, đổi việc hoặc kết thúc việc. Đến 00:00 theo giờ máy, phiên đang chạy được chốt vào Lịch sử ngày cũ. Dùng nút **Lặp hằng ngày** trên một việc để đưa việc đó vào những ngày sau với thời gian bằng 0 và đồng hồ ở trạng thái chờ. Nếu bạn bỏ việc khỏi Hôm nay, việc đang bật lặp vẫn xuất hiện lại vào ngày mai.

## Pet và khay hệ thống

- Chọn **Rái cá**, **Shiba Tròn**, **Cún Trắng**, **Lạp Xưởng**, **Nhím**, **Mèo Tam Thể**, **Thỏ Tai Cụp** hoặc **Gấu Trúc Đỏ** trong phần **Desktop Pet** của Cài đặt. Bấm **Thử động tác** để xem lần lượt các động tác của pet đó. PADTracker lưu pet bạn chọn.
- Rê chuột vào pet hoặc chọn pet bằng bàn phím để hiện đồng hồ và các nút. Kéo thanh dưới đồng hồ để chỉnh thời gian. Bấm pet hoặc thẻ đồng hồ để mở danh sách và bấm vào số giờ trong danh sách để nhập chính xác. Thẻ thu lại khi bạn rời pet và danh sách đã đóng.
- Viền thẻ đồng hồ chuyển đỏ khi kế hoạch vượt thời gian còn lại. Khi có báo việc, một nút loa sẽ xuất hiện bên cạnh pet. Bấm nút loa để tắt chuông.
- Giữ chuột và kéo pet để di chuyển. Pet chạy theo hướng kéo, tự đổi động tác lúc rảnh, phản ứng khi bạn bấm vào hoặc bắt đầu đếm giờ, và mừng khi bạn hoàn thành việc. Rái cá gật gù theo nhạc trong lúc bạn làm việc. Nếu hệ thống bật giảm chuyển động, pet sẽ giữ tư thế tĩnh.
- Bấm biểu tượng PADTracker trong khay Windows để mở bảng nhanh. Menu chuột phải của biểu tượng cho phép mở app, tắt chuông, bật lại pet hoặc thoát.
- Trên macOS, biểu tượng PADTracker nằm trên thanh menu ở góc trên bên phải màn hình. Bấm để mở bảng nhanh, bấm chuột phải để mở menu. Pet hiện trên mọi Space, kể cả trên ứng dụng toàn màn hình.
- Trên macOS, chụm hai ngón trên bàn di chuột khi đang trỏ vào pet để phóng to hoặc thu nhỏ pet, tương đương Ctrl + lăn chuột trên Windows.
- Trên Linux, bấm biểu tượng PADTracker trên thanh hệ thống để mở menu, rồi chọn **Bảng nhanh**. GNOME cần tiện ích AppIndicator để hiện biểu tượng. Ubuntu đã bật sẵn tiện ích này. Trên Fedora hay các bản GNOME khác, cài **AppIndicator and KStatusNotifierItem Support**.
- Trên Linux, pet hiện trên mọi workspace. Pet và bảng nhanh không xuất hiện trên dock hay trong Alt+Tab.
- **Cài đặt → Ứng dụng → Tự khởi động khi đăng nhập** trên macOS thêm PADTracker vào **Cài đặt hệ thống → Cài đặt chung → Mục đăng nhập**. Khi mở lúc đăng nhập, PADTracker chỉ hiện pet và biểu tượng trên thanh menu.
- **Cài đặt → Ứng dụng → Tự khởi động khi đăng nhập** trên Linux tạo tệp `~/.config/autostart/padtracker.desktop`. Tắt tùy chọn này sẽ xóa tệp.
- Nút `×` của cửa sổ chính đưa app xuống khay. Trên macOS, nút đỏ hoặc ⌘W ẩn cửa sổ chính, còn bấm biểu tượng PADTracker trên Dock sẽ mở lại. Dùng **Thoát hẳn** trong Cài đặt, **Thoát PADTracker** ở khay hoặc ⌘Q trên macOS để dừng ứng dụng.

## Quản lý dữ liệu

- **Lịch sử → Xuất CSV** tạo tệp UTF-8 dùng trong Excel. **Thống kê** hiển thị tổng thời gian theo ngày, tuần, tháng hoặc toàn bộ, có bộ lọc theo việc.
- **Cài đặt → Dữ liệu → Sao lưu** tạo tệp SQLite. **Khôi phục** thay dữ liệu đang dùng bằng bản sao sau khi bạn xác nhận. Ứng dụng giữ bản dữ liệu trước khi khôi phục trong thư mục dữ liệu.
- Tệp chính thường nằm ở `%APPDATA%\PADTracker\padtracker.sqlite` trên Windows, `~/Library/Application Support/PADTracker/padtracker.sqlite` trên macOS và `~/.config/PADTracker/padtracker.sqlite` trên Linux. Thư mục `backups` nằm cạnh tệp này và giữ tối đa bảy bản sao tự động theo ngày. Bản gỡ cài đặt giữ dữ liệu của ứng dụng.
- **Xóa dữ liệu** xóa kho, lịch sử và các bản sao tự động do app quản lý, rồi đưa cài đặt về mặc định. Nếu cần giữ thông tin, hãy sao lưu ra một vị trí riêng trước.
