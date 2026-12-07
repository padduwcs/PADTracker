# Đồ họa PADTracker 1.1

Nguồn: ảnh thiết kế **Bộ giao diện PADTracker cùng thú cưng rái cá 3D.png** do người dùng cung cấp cho dự án.

Ảnh được lưu nguyên bản tại `docs/art/padtracker-reference.png` (chỉ dùng làm nguồn cắt, không đóng gói vào ứng dụng). Các dòng chữ, đồng hồ, nút, danh sách, biểu đồ và cài đặt là thành phần React hoạt động thực tế; không phải ảnh chụp màn hình giả lập chức năng.

## Rái cá chuyển động

`python scripts/cut-otter.py docs/art/padtracker-reference.png public/art/otter [ảnh-xem-trước.png]` tạo trong `public/art/otter/`:

- `pet-head.png`, `pet-body.png`: rái cá ở giữa đáy ảnh, tách nền trong suốt và chia hai lớp. Đường viền được dò tay trên ảnh phóng 9 lần (`OUTLINE`), rồi tinh chỉnh mép bằng màu: nền và nhân vật được ước lượng ở hai phía đường viền, độ trong suốt tính theo vị trí màu điểm ảnh giữa hai màu đó. Riêng viền tai nghe gần trùng màu nền nên dùng đường dò tay. Lớp đầu (đầu + tai nghe) nằm _sau_ lớp thân (vai, chân, đuôi) và kéo dài xuống dưới đường chia, nên khi đầu nghiêng không hở khe. Hai lớp cùng kích thước khung, chồng lên nhau bằng vị trí.
- `pet.png`: rái cá nguyên khối (xem trước).
- `hero.png`: cảnh rái cá bên laptop của thẻ tập trung, cắt bên trong thẻ để không dính chữ, đồng hồ và nút vẽ sẵn của ảnh mẫu.

`src/Otter.tsx` ghép hai lớp và điều khiển bằng CSS (`transform`): thở chậm và gật gù khi rảnh (có chữ “z”), lắc đầu theo nhịp và nốt nhạc bay lên khi đồng hồ chạy, nhảy lên kèm lấp lánh khi vừa hoàn thành một việc. Tất cả dừng khi Windows bật giảm chuyển động (`prefers-reduced-motion`). Ảnh lưu ở 3 lần kích thước gốc và làm nét nhẹ; nguồn vẫn là vùng ~210 × 120 px của ảnh mẫu nên chi tiết có giới hạn.

## Biểu tượng

8 biểu tượng 3D trong kho được cắt khỏi ảnh tham chiếu thành PNG trong suốt (`public/art/icons/`) bằng `python scripts/cut-icons.py docs/art/padtracker-reference.png public/art/icons <ảnh-xem-trước.png>`: nền thẻ, quầng sáng và bóng đổ được nhận ra vì cùng màu với nền (chỉ khác độ sáng; bóng đổ có thể ấm hơn), riêng tách cà phê màu kem được tách theo đường viền tối của nó. Đường viền được làm mượt trên ảnh phóng 4 lần, mép lấy màu từ phía trong biểu tượng, ảnh lưu ở 2 lần kích thước gốc. Bóng đổ do CSS vẽ, nên biểu tượng không có viền sáng hay quầng trên nền tối. Biểu tượng công việc mặc định lấy từ các hình 3D trong kho của ảnh tham chiếu; emoji tùy chọn vẫn được hỗ trợ.

## Font

Be Vietnam Pro (SIL Open Font License, gói `@fontsource/be-vietnam-pro`) được đóng gói cùng ứng dụng, chỉ các độ đậm 400–700 và bộ ký tự Latin + tiếng Việt.

Giới hạn: nguồn hiện tại là ảnh tổng hợp 1536 × 1024, nên độ nét của các vùng nhỏ bị giới hạn khi phóng lớn. Nếu có asset gốc độ phân giải cao (nhất là rái cá tách lớp), có thể thay ảnh trong `public/art/otter/` mà không đổi logic. Phần thân rái cá bị thanh điều khiển che trong ảnh gốc không khôi phục được; tấm đệm CSS che đúng phần đó.

Đã thử công cụ imagegen tích hợp để tạo asset tách nền độ phân giải cao, nhưng công cụ trả về lỗi `Unsupported model route`. Không có ảnh AI nào được tạo thành công và không dùng API / CLI thay thế.

## Prompt đã thử bằng công cụ tích hợp

+> Use case: stylized-concept. Edit target: the supplied PADTracker design reference. Extract and faithfully recreate ONLY its adorable 3D otter mascot as a standalone high-resolution transparent-background production asset. Match the bottom center desktop otter and the sidebar otter in the reference: round chubby warm chocolate-brown otter lying comfortably on its belly, short broad paws in front, cream muzzle and face and belly, eyes closed in a delighted relaxed smile, small brown triangular nose, delicate whiskers, muted blue-teal over-ear padded headphones with metallic highlights. Premium tactile 3D clay/toy rendering with soft physically based lighting, smooth velvety subtly textured fur, soft ambient occlusion, rounded dimensional forms, soft studio key light from upper left. Front three-quarter pose, tail curled behind right. Entire character visible, centered in landscape 4:3 framing, tightly framed with a small margin. No laptop, no desk, no pedestal, no control panel, no UI, no text, no musical notes. Truly transparent alpha background, no solid rectangle and no checkerboard baked into the image. This is a production sprite cutout for the desktop app, NOT a flat vector, NOT line art, NOT a 2D cartoon. Preserve the character appearance from the reference.

## Logo

Logo lấy từ bảng logo do người dùng cung cấp (`docs/brand/logo-sheet.png`), cắt bằng `python scripts/cut-logo.py docs/brand/logo-sheet.png`:

- `public/icon.png` và `build/icon.ico` (16–256 px): ô vuông xanh có rái cá ôm đồng hồ, dùng cho cửa sổ, thanh tác vụ, bộ cài.
- `public/brand/tray.png`: ô xanh có chữ P đồng hồ, dạng đơn giản đọc rõ ở cỡ 16 px của khay hệ thống.
- `public/brand/tile.png` và `public/brand/wordmark.png`: ô kem có rái cá và chữ PADTracker ở thanh bên. Chữ được tách nền theo màu mực rồi đổi màu cho nền xanh đậm: PAD xanh bạc hà, Tracker màu kem, ngôi sao giữ màu cam.
