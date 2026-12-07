# Đồ họa PADTracker 1.1

Nguồn: ảnh thiết kế **Bộ giao diện PADTracker cùng thú cưng rái cá 3D.png** do người dùng cung cấp cho dự án.

Ảnh được lưu nguyên bản tại `public/art/padtracker-reference.png`. `src/Otter.tsx` và `src/components/TaskGlyph.tsx` hiển thị các vùng tương ứng bằng viewport / clip của SVG, giữ nguyên hình raster 3D của ảnh mẫu. Các dòng chữ, đồng hồ, nút, danh sách, biểu đồ và cài đặt là thành phần React hoạt động thực tế; không phải ảnh chụp màn hình giả lập chức năng.

Rái cá nằm ngoài desktop dùng đường cắt theo biên nhân vật để cửa sổ giữ nền trong suốt. Một tấm đệm vẽ bằng CSS, cùng màu với đệm trong ảnh, nằm phía sau rái cá; mép dưới của vùng cắt rơi vào phần đệm của ảnh nên hòa vào tấm đệm, chân rái cá hiện đủ. Ở chế độ tối, biểu tượng 3D (vốn có nền sáng của ảnh) được cắt thành huy hiệu tròn, emoji tùy chọn có huy hiệu tương tự. Thẻ tập trung sử dụng phần cảnh rái cá / laptop / cây từ thiết kế. Biểu tượng công việc mặc định lấy từ các hình 3D trong kho của ảnh tham chiếu; emoji tùy chọn vẫn được hỗ trợ.

Giới hạn: nguồn hiện tại là ảnh tổng hợp 1536 × 1024, nên độ nét của các vùng nhỏ bị giới hạn khi phóng lớn. Nếu có asset gốc độ phân giải cao, có thể thay nguồn hiển thị mà không thay logic ứng dụng. Phần rái cá bị thanh điều khiển che trong ảnh gốc không thể khôi phục chính xác từ nguồn này.

Đã thử công cụ imagegen tích hợp để tạo asset tách nền độ phân giải cao, nhưng công cụ trả về lỗi `Unsupported model route`. Không có ảnh AI nào được tạo thành công và không dùng API / CLI thay thế.

## Prompt đã thử bằng công cụ tích hợp

+> Use case: stylized-concept. Edit target: the supplied PADTracker design reference. Extract and faithfully recreate ONLY its adorable 3D otter mascot as a standalone high-resolution transparent-background production asset. Match the bottom center desktop otter and the sidebar otter in the reference: round chubby warm chocolate-brown otter lying comfortably on its belly, short broad paws in front, cream muzzle and face and belly, eyes closed in a delighted relaxed smile, small brown triangular nose, delicate whiskers, muted blue-teal over-ear padded headphones with metallic highlights. Premium tactile 3D clay/toy rendering with soft physically based lighting, smooth velvety subtly textured fur, soft ambient occlusion, rounded dimensional forms, soft studio key light from upper left. Front three-quarter pose, tail curled behind right. Entire character visible, centered in landscape 4:3 framing, tightly framed with a small margin. No laptop, no desk, no pedestal, no control panel, no UI, no text, no musical notes. Truly transparent alpha background, no solid rectangle and no checkerboard baked into the image. This is a production sprite cutout for the desktop app, NOT a flat vector, NOT line art, NOT a 2D cartoon. Preserve the character appearance from the reference.
