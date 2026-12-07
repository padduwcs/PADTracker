# Kết quả kiểm chứng PADTracker 1.1.0

Ngày kiểm tra: 07/12/2026, múi giờ Asia/Bangkok. Môi trường: Windows x64, Node.js 24.18.1, Electron 45.6.1.

| Kiểm tra                                                    | Kết quả   |
| ----------------------------------------------------------- | --------- |
| TypeScript renderer và Electron, Vite production            | Đạt       |
| Prettier toàn bộ mã nguồn                                   | Đạt       |
| Unit / integration SQLite, timer và thống kê                | 18/18 đạt |
| Kiểm thử đầu cuối trên Electron development binary          | 23/23 đạt |
| Cùng bộ kiểm thử trên `release/win-unpacked/PADTracker.exe` | 23/23 đạt |
| Khởi chạy renderer từ Vite development server               | Đạt       |
| `npm audit --omit=dev`                                      | 0 lỗ hổng |
| Đóng gói bộ cài Windows NSIS x64                            | Đạt       |
| Đóng gói executable portable Windows x64                    | Đạt       |

## Các luồng đã chạy tự động trên bản executable

- Mở cửa sổ Electron sandbox và hiển thị Hôm nay.
- Kéo một công việc từ kho vào hôm nay, thêm một việc thứ hai và tạo việc riêng có thời lượng.
- Bắt đầu, chuyển việc, giữ thời gian đã ghi, tạm dừng từ pet và tiếp tục / chuyển lại từ pet.
- Xác nhận nền pet trong suốt và trạng thái đồng bộ giữa hai cửa sổ.
- Đóng cửa sổ chính, xác nhận vẫn chạy nền, mở lại từ pet.
- Đánh dấu hoàn thành, tạo công việc trong kho và tìm kiếm.
- Xem lịch sử phiên và thống kê từ các phiên vừa thực hiện.
- Đổi giao diện tối / sáng; kiểm tra layout không tràn ngang ở 1000 × 700.
- Ẩn pet bằng Cài đặt, thoát, mở lại, xác nhận dữ liệu và thiết lập được giữ, đồng hồ ở trạng thái tạm dừng.
- Không có exception từ renderer trong các luồng trên.
- Chỉnh sửa và bỏ công việc hiện tại qua menu trên thẻ tập trung; lịch sử của việc đã bỏ được giữ nguyên.
- Bộ lọc theo công việc, khoảng tùy chọn và bảng chi tiết trong thống kê vẫn hoạt động sau khi gom vào phần mở rộng.
- Các thao tác khôi phục / xuất CSV vẫn hiện và truy cập được trong cài đặt thu gọn.

## Kiểm thử logic

Kiểm tra thời gian thực giữa checkpoint, cộng nhiều phiên, chuyển việc, start lặp không tạo phiên trùng, vượt thời lượng không tự hoàn thành, gián đoạn heartbeat, thay đổi giờ hệ thống lùi, phục hồi sau crash từ checkpoint, tách phiên qua nửa đêm địa phương, giữ lịch sử khi sửa / xóa công việc gốc, sắp xếp, validate, persistence sau restart, sao lưu / khôi phục SQLite, từ chối bản sao lưu hỏng, tính tổng / lọc / số phiên và ranh giới tuần / tháng.

## Ảnh giao diện thực tế

Ảnh được chụp từ phiên kiểm thử với dữ liệu thực, không chèn số thời gian giả.

- [Hôm nay](docs/screenshots/today.png)
- [Kho công việc](docs/screenshots/library.png)
- [Lịch sử](docs/screenshots/history.png)
- [Thống kê](docs/screenshots/statistics.png)
- [Cài đặt sáng](docs/screenshots/settings-light.png)
- [Cài đặt tối](docs/screenshots/settings-dark.png)
- [Desktop pet nền trong suốt](docs/screenshots/pet.png)

## Phạm vi chưa kiểm tra trực tiếp

Chưa cài bộ NSIS vào hệ điều hành hiện tại, chưa thực hiện đăng xuất / đăng nhập Windows để kiểm tra tự khởi động, chưa sleep / resume vật lý. Logic ngắt thời gian được kiểm tra tự động bằng timestamp có kiểm soát; không tự khóa hoặc sleep máy đang sử dụng.

Bộ cài và portable chưa có chữ ký số thương mại. Một số gói phụ thuộc gián tiếp của công cụ đóng gói còn cảnh báo mức vừa ở development; runtime audit sạch. Chi tiết hành vi và cách sao lưu ở [README](README.md).
