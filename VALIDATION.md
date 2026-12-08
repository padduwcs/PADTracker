# Kết quả kiểm chứng PADTracker 1.1.0

## Rà soát giao diện 08/12/2026

Build production, kiểm tra định dạng, 27 kiểm thử đơn vị và 54 kiểm tra đầu cuối trên Electron đều đạt. Lượt rà soát bao gồm năm màn hình ở chế độ sáng và tối, cửa sổ tối thiểu, menu bằng bàn phím, kéo thả, nhập thời lượng, cửa sổ pet và bảng nhanh ở khay. Kiểm thử xuất CSV, sao lưu và khôi phục ghi và đọc các tệp thật trong thư mục thử nghiệm. Hộp thoại chọn tệp dùng đường dẫn xác định trước trong bộ kiểm thử.

## Cập nhật 08/12/2026 — hoàn thiện theo ảnh mẫu

Nút vuông thành **Dừng** (không còn đánh dấu hoàn thành), vòng tiến độ có nền xám, thời gian làm tròn giây thống nhất giữa các màn hình, điều hướng ngày, so sánh kỳ trước và cột giữ chỗ trong Thống kê, cài đặt ngôn ngữ và góc pet, đệm cho rái cá trên desktop, bảng nhanh ở khay hệ thống, huy hiệu biểu tượng ở chế độ tối.

| Kiểm tra                                           | Kết quả   |
| -------------------------------------------------- | --------- |
| TypeScript renderer và Electron, Vite production   | Đạt       |
| Prettier toàn bộ mã nguồn                          | Đạt       |
| Unit / integration SQLite, timer và thống kê       | 21/21 đạt |
| Kiểm thử đầu cuối trên Electron development binary | 29/29 đạt |

Lần cập nhật này chưa đóng gói lại và chưa chạy lại bộ kiểm thử trên bản executable. Bảng nhanh được kiểm thử bằng cách hiện cửa sổ trực tiếp; thao tác bấm thật vào biểu tượng khay và vị trí trên các thanh taskbar đặt ở cạnh khác cần thử trên máy sử dụng.

## Cập nhật 08/12/2026 (4) — logo mới, biểu tượng mượt ở chế độ tối, hoàn tác khi thêm nhầm

Logo mới cắt từ bảng logo được cung cấp: ô kem rái cá + chữ PADTracker ở thanh bên, ô xanh cho cửa sổ / thanh tác vụ / bộ cài, ô chữ P đồng hồ cho khay. 8 biểu tượng được cắt lại: đường viền mượt, không còn viền sáng, răng cưa hay quầng ở chế độ tối; bóng đổ chuyển sang CSS. Bỏ các dòng chú thích phụ (mô tả trong hộp thêm / sửa việc, "Không bắt buộc", "Chỉ là dự kiến…", dòng số phiên ở Thống kê, đường dẫn dữ liệu, phụ đề tiếng Anh dưới logo). Chữ dùng Segoe UI Variable (Text cho nội dung, Display cho tiêu đề và số lớn), cỡ chữ nhỏ tăng 1–1,5 px. Chế độ tối có độ nổi rõ hơn (gradient, viền sáng trên, bóng sâu). Thêm vào hôm nay từ thẻ kho có nút **Hoàn tác**; chuột phải vào việc trong kho để thêm hoặc bỏ một lần.

| Kiểm tra                                           | Kết quả   |
| -------------------------------------------------- | --------- |
| TypeScript, Vite production, Prettier              | Đạt       |
| Unit / integration SQLite, timer và thống kê       | 22/22 đạt |
| Kiểm thử đầu cuối trên Electron development binary | 34/34 đạt |

Chưa đóng gói lại bản executable.

## Cập nhật 08/12/2026 (3) — một nút Play / Pause, kéo thả vào giữa, biểu tượng trong suốt

Bỏ nút Dừng: mỗi việc chỉ còn một nút Play / Pause. Việc từ kho thả được vào bất kỳ vị trí nào trong danh sách Hôm nay; cả dòng kéo được để đổi thứ tự, có chỗ trống báo trước vị trí thả. Việc đang chọn vẫn ở trong danh sách (Hôm nay, pet, bảng nhanh). Biểu tượng 3D được cắt lại thành ảnh trong suốt, không còn viền sáng ở chế độ tối. Thẻ trong kho còn hai dòng: tên và thời lượng, số lần đã thêm hôm nay nằm trên biểu tượng. Ô chọn trong Thống kê và Cài đặt dùng danh sách theo giao diện sáng / tối. Thống kê bỏ khoảng ngày tùy chọn; Cài đặt bỏ xuất CSV (vẫn có ở Lịch sử).

| Kiểm tra                                           | Kết quả   |
| -------------------------------------------------- | --------- |
| TypeScript, Vite production, Prettier              | Đạt       |
| Unit / integration SQLite, timer và thống kê       | 22/22 đạt |
| Kiểm thử đầu cuối trên Electron development binary | 32/32 đạt |

Thêm một lượt bấm thử bằng chuột thật (Playwright) ở cả hai giao diện: kéo việc từ kho vào giữa danh sách, kéo dòng cuối lên đầu, menu từng dòng, menu thẻ tập trung, hộp thêm việc, menu thẻ kho, Lịch sử, ô lọc Thống kê, ô chọn góc pet, pet mở rộng và bảng nhanh. Không có lỗi renderer. Chưa đóng gói lại bản executable.

## Cập nhật 08/12/2026 (2) — pet, việc nhiều phần, dọn giao diện

Pet kéo được ở cả thân rái cá (tiến trình chính di chuyển cửa sổ theo con trỏ), có thanh `−` `+` `×` khi rê chuột, kích thước 70–150 %, danh sách việc chưa xong có tiến độ. Một việc trong kho thêm được nhiều lần vào cùng ngày. Nút trên dòng công việc và nhãn trong kho không còn chồng lên nhau. Câu chữ trang trí được thay bằng nội dung cụ thể.

| Kiểm tra                                           | Kết quả   |
| -------------------------------------------------- | --------- |
| TypeScript, Vite production, Prettier              | Đạt       |
| Unit / integration SQLite, timer và thống kê       | 22/22 đạt |
| Kiểm thử đầu cuối trên Electron development binary | 32/32 đạt |

Kéo pet được thử thêm bằng con trỏ thật (đặt qua Windows API) ở tỉ lệ màn hình 125 %: cửa sổ đi đúng theo con trỏ, kích thước không đổi sau nhiều lần kéo, vị trí được lưu. Chưa đóng gói lại bản executable.

## Bản 1.1.0 ban đầu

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
- [Bảng nhanh ở khay hệ thống](docs/screenshots/tray-flyout.png)

## Phạm vi chưa kiểm tra trực tiếp

Chưa cài bộ NSIS vào hệ điều hành hiện tại, chưa thực hiện đăng xuất / đăng nhập Windows để kiểm tra tự khởi động, chưa sleep / resume vật lý. Logic ngắt thời gian được kiểm tra tự động bằng timestamp có kiểm soát; không tự khóa hoặc sleep máy đang sử dụng.

Bộ cài và portable chưa có chữ ký số thương mại. Một số gói phụ thuộc gián tiếp của công cụ đóng gói còn cảnh báo mức vừa ở development; runtime audit sạch. Chi tiết hành vi và cách sao lưu ở [README](README.md).
