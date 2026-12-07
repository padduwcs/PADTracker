# PADTracker — Personal Activity & Duration Tracker

Ứng dụng Windows giúp tổ chức những việc muốn làm trong ngày và ghi nhận thời gian thực tế. Hoạt động hoàn toàn offline, không yêu cầu tài khoản. Giao diện tiếng Việt, tông kem / xanh trầm / cam, có chế độ tối và rái cá 3D từ thiết kế tham chiếu.

![PADTracker — Hôm nay](docs/screenshots/today.png)

[Kho công việc](docs/screenshots/library.png) · [Lịch sử](docs/screenshots/history.png) · [Thống kê](docs/screenshots/statistics.png) · [Cài đặt](docs/screenshots/settings-light.png) · [Desktop pet](docs/screenshots/pet.png) · [Bảng nhanh ở khay](docs/screenshots/tray-flyout.png)

## Bản 1.1.0

Giao diện được dựng lại theo ảnh mẫu: bố cục ba cột gọn ở Hôm nay, đồ họa 3D từ ảnh tham chiếu, kho dạng lưới 4 cột, hai biểu đồ thống kê và cài đặt tối giản. Việc hiện tại chỉ xuất hiện ở thẻ tập trung; các thao tác phụ hiện khi rê chuột hoặc mở menu. Bộ lọc, bảng thống kê và tùy chọn dữ liệu nằm trong các phần mở rộng.

Nguồn và giới hạn đồ họa được ghi tại [ARTWORK.md](docs/ARTWORK.md). Ảnh giao diện được chụp từ ứng dụng chạy thật, không chèn thời gian giả.

## Mở ứng dụng

Tải bản phát hành tại [GitHub Releases](https://github.com/padduwcs/PADTracker/releases/tag/v1.1.0).

- **Bộ cài:** `release/PADTracker-Setup-1.1.0.exe` — chọn thư mục cài đặt, sau đó mở PADTracker từ desktop hoặc Start Menu.
- **Portable:** `release/PADTracker 1.1.0.exe`.
- **Chạy trực tiếp không cài:** `release/win-unpacked/PADTracker.exe`. Giữ nguyên các tệp đi kèm trong thư mục `win-unpacked`.
- Bản build Windows x64. Bản cài chưa ký số bằng chứng thư thương mại; Windows có thể hiển thị SmartScreen.

## Phát triển

Cần Node.js **22.12+** (khuyến nghị Node 24 LTS), npm và Windows 10/11 x64. Lần cài thư viện / đóng gói đầu tiên cần Internet để tải Electron và công cụ NSIS. Ứng dụng sau khi build không cần Internet.

```powershell
npm ci
npm run dev
```

Vite chỉ lắng nghe `127.0.0.1:5173`. React cập nhật nóng; thay đổi mã Electron cần dừng và chạy lại lệnh development.

```powershell
npm run build          # Kiểm tra TypeScript, build giao diện và Electron
npm start              # Mở bản production vừa build
npm test               # Kiểm thử timer, SQLite và thống kê
npm run test:e2e       # Build và kiểm thử ứng dụng Electron thật
npm run dist           # Bộ cài NSIS Windows x64
npm run dist:portable  # Một tệp executable portable
npm run format:check  # Kiểm tra định dạng mã nguồn
```

Kết quả đóng gói nằm ở `release/`. Không có native SQLite addon cần biên dịch: SQLite chạy qua `sql.js`/WebAssembly trong tiến trình chính và lưu ra tệp SQLite chuẩn.

## Cách sử dụng

1. Kho được chuẩn bị sẵn 8 công việc có thể chỉnh sửa. Không có phiên thời gian hay thống kê giả.
2. Kéo công việc từ kho bên trái thả vào bất kỳ vị trí nào trong danh sách Hôm nay (một khoảng trống mở ra đúng chỗ sẽ thả), hoặc dùng nút `+` của kho để thêm xuống cuối. Công việc vẫn được giữ trong kho. Có thể thêm cùng một việc nhiều lần (ví dụ học tiếng Anh sáng và tối): mỗi lần là một phần riêng, có giờ riêng, hiện nhãn **lần 1**, **lần 2**; số lần đã thêm hiện trên biểu tượng trong kho. Bấm vào thẻ ở trang Kho công việc cũng thêm vào hôm nay; thông báo hiện nút **Hoàn tác** nếu lỡ bấm nhầm. Chuột phải vào một việc trong kho (ở trang Kho hoặc cột kho của Hôm nay) để **Thêm một lần nữa** hoặc **Bỏ một lần khỏi hôm nay** (bỏ phần thêm sau cùng chưa có giờ; nếu phần đó đã có giờ thì hỏi lại, thời gian vẫn giữ trong lịch sử).
3. Bấm **+ Thêm công việc** dưới danh sách Hôm nay để tạo việc phát sinh, không lưu vào kho. Mũi tên `‹` cạnh ngày mở lịch sử của hôm qua; bấm vào ngày để mở Lịch sử.
4. Nhấn tên công việc (kể cả trên thẻ tập trung) để sửa tên, biểu tượng, màu và thời lượng riêng trong ngày. Đặt thời lượng **0** để làm linh hoạt.
5. Giữ chuột trên một dòng và kéo để đổi thứ tự (nhích chuột trên 7 px mới bắt đầu kéo, nên bấm nút trên dòng vẫn bình thường); với bàn phím, đưa focus vào tay nắm bên trái rồi dùng Space, phím mũi tên và Space.
6. Mỗi việc chỉ có một nút Play / Pause. Nhấn Play để ghi thời gian; bắt đầu việc khác sẽ tự tạm dừng việc đang chạy. Pause dừng ghi và giữ nguyên thời gian đã có. Việc đang chọn vẫn nằm trong danh sách, được viền xanh để dễ thấy.
7. Để hoàn thành, dùng dấu kiểm trên từng dòng hoặc **Đánh dấu hoàn thành** trong menu `…` của thẻ tập trung; nhấn lại dấu kiểm để mở lại công việc. Đồng hồ không tự hoàn thành khi đạt thời lượng dự kiến.
8. Rê chuột lên công việc để hiện dấu kiểm và menu `…` chỉnh sửa / bỏ khỏi hôm nay. Thời gian đã ghi vẫn tồn tại trong lịch sử. Menu trên thẻ tập trung cũng cho phép bỏ việc hiện tại hoặc đưa nó xuống cuối.
9. **Pet:** giữ chuột trên rái cá và kéo để đặt ở bất kỳ đâu; vị trí được lưu lại. Bấm (không kéo) để mở danh sách việc chưa xong, mỗi việc có thời gian đã làm / dự kiến và thanh màu. Rê chuột lên pet để hiện `−` `+` `×`: thu nhỏ, phóng to (70–150 %, hoặc Ctrl + lăn chuột) và ẩn pet. Bật lại pet trong Cài đặt hoặc menu chuột phải ở khay. Cài đặt có thêm thanh kích thước, chọn góc màn hình và **Đặt lại vị trí**.
10. Nhấn biểu tượng PADTracker ở khay hệ thống để mở **bảng nhanh**: việc đang chạy với nút Play / Pause, tất cả việc chưa xong của hôm nay và nút Mở PADTracker. Bảng tự đóng khi bấm ra ngoài.
11. Nút `×` ẩn cửa sổ chính vào khay hệ thống; pet và đồng hồ tiếp tục hoạt động. Mở lại qua pet, nhấp đúp biểu tượng tray hoặc menu **Mở PADTracker**. Dùng **Thoát PADTracker** trong tray hoặc Cài đặt để thoát hoàn toàn.

## Chức năng

- Kho công việc: tạo, chỉnh sửa, biểu tượng (8 hình vẽ trong suốt hoặc emoji), màu, thời lượng, tìm kiếm, lưu trữ / khôi phục, xóa, xem thống kê từng việc.
- Hôm nay: kéo thả từ kho vào vị trí bất kỳ, sắp xếp bằng chuột / bàn phím, tạo việc riêng, chỉnh thời lượng, hoàn thành / mở lại, loại khỏi danh sách mà giữ lịch sử.
- Đồng hồ: một nguồn trạng thái ở tiến trình chính; nhiều phiên cộng dồn; start, pause, resume, switch và complete; đo bằng timestamp thực.
- Lịch sử: lịch tháng, chuyển ngày / tháng, chọn ngày bất kỳ trong quá khứ, xem từng phiên và xuất CSV UTF-8 cho Excel.
- Thống kê: ngày, tuần bắt đầu thứ Hai, tháng, toàn bộ; lọc theo việc; so sánh với kỳ trước; biểu đồ cột, biểu đồ phân bổ, tổng thời gian, số phiên, số việc hoàn thành.
- Pet: cửa sổ riêng trong suốt không viền, đồng bộ trực tiếp với cửa sổ chính, điều khiển nhanh, kéo và lưu vị trí, luôn nổi tùy chọn.
- Windows: khay hệ thống với bảng nhanh, chạy nền, chỉ một instance, tự khởi động tùy chọn, mở lại từ tray / pet.
- Cài đặt: sáng / tối, ngôn ngữ (hiện có tiếng Việt), pet, góc màn hình của pet, tự khởi động, sao lưu / khôi phục SQLite. Xuất CSV nằm ở Lịch sử.

## Dữ liệu và cơ chế đồng hồ

Bản cài thường lưu dữ liệu ở:

```text
%APPDATA%\padtracker\padtracker.sqlite
```

Các bảng:

| Bảng       | Nội dung                                                             |
| ---------- | -------------------------------------------------------------------- |
| `library`  | Công việc tái sử dụng                                                |
| `daily`    | Bản sao theo ngày, thời lượng riêng, thứ tự và trạng thái hoàn thành |
| `sessions` | Timestamp bắt đầu và kết thúc của từng phiên                         |
| `settings` | Giao diện, pet, vị trí và tùy chọn Windows                           |
| `metadata` | Phiên bản schema và công việc đang được chọn                         |

Sửa / xóa việc trong kho không thay đổi bản sao hay lịch sử. Các phiên gắn với công việc trong ngày; những công việc bị loại khỏi danh sách vẫn được giữ để bảo toàn lịch sử.

- Tiến trình chính quản lý đồng hồ; renderer chỉ hiển thị chênh lệch timestamp. Không cộng giây bằng `setInterval`.
- Khi đồng hồ chạy, thời gian được cập nhật trong bộ nhớ mỗi 5 giây và ghi ra đĩa mỗi **30 giây**; mọi thao tác (chuyển việc, pause, complete, sửa, thoát bình thường, máy ngủ) ghi ngay. Mỗi thao tác nằm trong transaction SQLite. Dữ liệu được flush ra tệp tạm rồi rename, nên tệp không bao giờ bị ghi dở.
- Mỗi ngày dùng app, bản dữ liệu của lần ghi trước được chép vào thư mục `backups/` cạnh tệp dữ liệu (`padtracker-YYYY-MM-DD.sqlite`), giữ 7 ngày gần nhất.
- Khi khởi động lại, các phiên dừng ở checkpoint cuối; không khởi chạy lại đồng hồ và không cộng thời gian offline. Khi mất điện / kết thúc tiến trình đột ngột, có thể mất tối đa khoảng 30 giây cuối.
- Schema có số phiên bản (`metadata.schema`). Dữ liệu hoặc bản sao lưu cũ hơn được nâng cấp tự động qua các bước trong `migrations` (`electron/store.ts`); dữ liệu do bản mới hơn tạo ra thì bị từ chối mà không sửa tệp.
- Khi Windows sleep hoặc khóa màn hình, đồng hồ tạm dừng. Sau khi resume / mở khóa, người dùng chủ động nhấn tiếp tục. Không tự cộng thời gian không hoạt động.
- Nếu nhịp kiểm tra bị gián đoạn quá **20 giây** hoặc đồng hồ hệ thống lùi, dừng ở checkpoint cuối để tránh tính nhầm. Điều này cũng có thể loại bỏ một ít thời gian làm việc khi máy bị treo lâu.
- Phiên chạy qua nửa đêm được tách ở ranh giới ngày địa phương; công việc đang chạy tiếp tục ở ngày mới. Các việc chưa làm khác không tự sao chép sang ngày mới.
- Timestamp lưu theo epoch milliseconds; ngày công việc theo múi giờ hệ điều hành tại thời điểm ghi. Đổi múi giờ không phân loại lại lịch sử cũ.
- Sao lưu chủ động tạm dừng đồng hồ. Khôi phục kiểm tra SQLite và schema, yêu cầu xác nhận thay dữ liệu, đồng thời giữ bản trước khi khôi phục trong tệp `.before-restore-<timestamp>.sqlite`.
- Nếu dữ liệu hỏng, ứng dụng thông báo và không tự xóa. Thoát ứng dụng rồi phục hồi từ bản sao lưu hoặc một bản trong `backups/`. Nên sao lưu định kỳ bằng nút trong Cài đặt.

## Kiến trúc

```text
electron/
  main.ts          Cửa sổ, tray và bảng nhanh, power events, IPC, backup, Windows startup
  preload.ts       Bridge IPC giới hạn qua contextBridge
  store.ts         SQLite, timer tập trung, transaction, checkpoint / recovery
shared/
  model.ts         Kiểu dữ liệu và hàm thời gian / ngày địa phương
  stats.ts         Tổng hợp thống kê từ phiên thực tế
src/
  App.tsx          Khung cửa sổ, điều hướng, nhận trạng thái và thông báo
  pages/           Today, Library, History, Statistics, Settings
  components/      Pet, QuickPanel (bảng nhanh ở khay), TaskEditor và thành phần dùng chung
  Otter.tsx        Hiển thị đồ họa 3D từ thiết kế tham chiếu
  base.css         Design tokens và dark mode
  styles.css       Layout, card, hiệu ứng, responsive desktop
scripts/
  postbuild.mjs    CommonJS scope cho Electron
  smoke.mjs        Kiểm thử đầu cuối trên Electron thật
tests/
  store.test.ts    Đồng hồ, lưu trữ, recovery, nửa đêm và thống kê
```

Renderer không có Node.js hay quyền đọc tệp trực tiếp: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`. IPC nhận lệnh giới hạn, validate dữ liệu và truy vấn SQLite có bind parameter. Không mở liên kết hoặc điều hướng đến website bên ngoài. Font và đồ họa được cung cấp tại máy.

Thư viện: Electron, React, TypeScript, Vite, sql.js, dnd-kit, Recharts và Lucide. CSS sử dụng design tokens và CSS thuần để kiểm soát bóng, gradient và trạng thái theo mẫu giao diện. Biểu đồ được tải tách riêng khi mở màn hình Thống kê.

## Kiểm thử và giới hạn

- Unit/integration tests sử dụng SQLite thật trong thư mục tạm và đồng hồ giả có kiểm soát. Bao gồm cộng dồn, chuyển việc, lệnh start lặp, thời gian thực giữa checkpoint, vượt thời lượng, ngắt heartbeat, clock rollback, restart, nửa đêm, độc lập lịch sử, thứ tự, validate, sao lưu / phục hồi và thống kê.
- `npm run test:e2e` mở ứng dụng với dữ liệu tạm, thao tác giao diện thật, kiểm tra kéo thả, tạo / chuyển việc, đồng bộ pet, ẩn / mở cửa sổ, lịch sử, biểu đồ, sáng / tối và persistence sau restart. Ảnh từng màn hình nằm trong `test-results/`.
- Đã tự động kiểm tra xử lý suspend bằng khoảng gián đoạn timestamp; việc sleep / resume vật lý và tự khởi động ở màn hình đăng nhập Windows cần kiểm tra trên máy sử dụng thực tế. Kiểm thử không tự khóa hay sleep máy của bạn.
- Màn hình chính tối thiểu 1000 × 620 logical pixels, mặc định 1120 × 660, ưu tiên desktop. Pet có các trạng thái điều khiển cơ bản; không có hệ thống hoạt ảnh phức tạp.
- Chưa có bộ cập nhật tự động và chứng thư ký số. Cài bản mới thủ công; bản gỡ cài đặt không xóa dữ liệu cá nhân.
- `npm audit --omit=dev` kiểm tra các gói runtime. Một số phụ thuộc gián tiếp của công cụ đóng gói Electron còn cảnh báo mức vừa; không được nạp vào runtime ứng dụng. Các bản vá tar và minimatch được ghim bằng overrides và xác nhận qua build.
