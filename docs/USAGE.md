# Hướng dẫn sử dụng PADTracker

## Cài đặt và nâng cấp

Tải tệp Windows x64 từ [Releases](https://github.com/padduwcs/PADTracker/releases/latest) hoặc từ [Windows build](https://github.com/padduwcs/PADTracker/actions/workflows/windows.yml?query=branch%3Amain+is%3Asuccess). Nếu tải từ Windows build, giải nén artifact **PADTracker-Windows-x64** trước khi mở tệp.

| Tệp                         | Cách mở                                                                    |
| --------------------------- | -------------------------------------------------------------------------- |
| `PADTracker-Setup-*.exe`    | Chạy bộ cài, sau đó mở PADTracker từ Start Menu hoặc shortcut trên Desktop |
| `PADTracker-Portable-*.exe` | Mở tệp trực tiếp. Dữ liệu vẫn lưu trong hồ sơ Windows của bạn              |

Bộ cài và portable chưa ký số nên Windows có thể hiện SmartScreen. Nếu cần xác minh tệp tải xuống, chạy `Get-FileHash -Algorithm SHA256 -LiteralPath 'tên-tệp.exe'` trong PowerShell và so với dòng của tệp trong `SHA256SUMS.txt` đi kèm.

Để nâng cấp, sao lưu trong **Cài đặt → Dữ liệu**, chọn **Thoát hẳn** rồi mở bộ cài mới hoặc thay tệp portable. PADTracker dùng lại dữ liệu trong hồ sơ Windows. Ứng dụng hiện cập nhật thủ công.

## Lên kế hoạch và ghi thời gian

- Tại **Hôm nay**, kéo công việc từ kho bên trái vào vị trí bạn muốn. Nút `+` cạnh việc thêm xuống cuối danh sách. Bạn có thể thêm cùng một việc nhiều lần, mỗi dòng có thời gian riêng.
- Tại **Kho công việc**, mở menu `…` hoặc bấm chuột phải vào thẻ để thêm vào Hôm nay. Dùng **Hoàn tác** nếu thêm nhầm. Kho có tám công việc mẫu có thể sửa, lưu trữ hoặc xóa.
- Dùng **+ Thêm công việc** trong danh sách Hôm nay để tạo việc chỉ dùng trong ngày. Bấm tên một việc để sửa thời lượng và biểu tượng. Chọn **Linh hoạt** nếu việc không có thời lượng dự kiến.
- Kéo một dòng để sắp xếp. Với bàn phím, đưa focus vào tay nắm của dòng, bấm Space, dùng phím mũi tên rồi bấm Space để thả. Escape hủy kéo.
- Bấm **Bắt đầu** để ghi thời gian. Bắt đầu việc khác sẽ tạm dừng việc đang chạy. Dấu kiểm đánh dấu hoàn thành hoặc mở lại một việc. Menu `…` trên dòng cho phép bỏ việc khỏi Hôm nay, thời gian đã ghi vẫn nằm trong Lịch sử.

## Chuông và ngày mới

Mỗi việc trong ngày kích hoạt chuông một lần khi đạt thời lượng dự kiến hoặc khi bạn đánh dấu hoàn thành trước đó. Việc Linh hoạt báo lúc bạn đánh dấu hoàn thành. Tiếng chuông lặp nhẹ cho đến khi bạn bấm **Tắt chuông**. Bạn cũng có thể tắt âm trong **Cài đặt → Ứng dụng → Âm báo công việc**.

Đạt thời lượng chỉ phát chuông. Đồng hồ vẫn ghi đến khi bạn tạm dừng, đổi việc hoặc đánh dấu hoàn thành. Đến 00:00 theo giờ máy, phiên đang chạy được chốt vào Lịch sử ngày cũ. Bạn tự chọn việc cho ngày mới từ Kho, còn các phiên cũ vẫn xem được trong **Lịch sử**.

## Pet và khay hệ thống

- Giữ chuột trên rái cá để kéo pet. Bấm rái cá để mở danh sách việc còn lại. Rê chuột để hiện nút phóng to, thu nhỏ và ẩn pet. Bạn cũng có thể giữ Ctrl và cuộn chuột để điều chỉnh kích thước.
- Bấm biểu tượng PADTracker trong khay Windows để mở bảng nhanh. Menu chuột phải của biểu tượng cho phép mở app, tắt chuông, bật lại pet hoặc thoát.
- Nút `×` của cửa sổ chính đưa app xuống khay. Dùng **Thoát hẳn** trong Cài đặt hoặc **Thoát PADTracker** ở khay để dừng ứng dụng.

## Quản lý dữ liệu

- **Lịch sử → Xuất CSV** tạo tệp UTF-8 dùng trong Excel. **Thống kê** hiển thị tổng thời gian theo ngày, tuần, tháng hoặc toàn bộ, có bộ lọc theo việc.
- **Cài đặt → Dữ liệu → Sao lưu** tạo tệp SQLite. **Khôi phục** thay dữ liệu đang dùng bằng bản sao sau khi bạn xác nhận. Ứng dụng giữ bản dữ liệu trước khi khôi phục trong thư mục dữ liệu.
- Tệp chính thường nằm ở `%APPDATA%\PADTracker\padtracker.sqlite`. Thư mục `backups` nằm cạnh tệp này và giữ tối đa bảy bản sao tự động theo ngày. Bản gỡ cài đặt giữ dữ liệu của ứng dụng.
- **Xóa dữ liệu** xóa kho, lịch sử và các bản sao tự động do app quản lý, rồi đưa cài đặt về mặc định. Nếu cần giữ thông tin, hãy sao lưu ra một vị trí riêng trước.
