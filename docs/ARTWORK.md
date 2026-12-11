# Đồ họa PADTracker

Ảnh mẫu **Bộ giao diện PADTracker cùng thú cưng rái cá 3D.png** do người dùng cung cấp được lưu tại `docs/art/padtracker-reference.png`. Bản mẫu định hướng bố cục, chất liệu và tạo hình. Giao diện trong ứng dụng được dựng bằng React.

## Rái cá và biểu tượng công việc

Các ảnh WebP trong `public/art/clay/` được tạo bằng công cụ ImageGen tích hợp. Ảnh được cắt sát theo kênh alpha rồi thu nhỏ trước khi đóng gói. Rái cá có hai tư thế, cùng tai nghe xanh, mõm kem và chất liệu đất sét mờ. `otter.webp` dùng cho thanh bên. `otter-laptop.webp` và `desk-props.webp` dùng trong thẻ hẹn giờ ở Hôm nay. Rái cá của Desktop Pet là bản toàn thân mới, mô tả ở phần Desktop Pet bên dưới.

Âm báo `public/audio/task-chime.wav` gồm ba nốt tổng hợp với âm lượng nhẹ và khoảng nghỉ giữa các lượt phát.

`public/art/clay/icons/` chứa toàn bộ 16 biểu tượng trong trình sửa công việc. Dữ liệu vẫn lưu khóa emoji để các việc cũ tự nhận ảnh mới. Các emoji ngoài bộ này sử dụng phông emoji của hệ điều hành.

Các chương trình `scripts/cut-otter.py` và `scripts/cut-icons.py` tái tạo bộ PNG của bản trước từ ảnh tham chiếu.

<details>
<summary>Prompt ImageGen</summary>

**Rái cá cho Desktop Pet và thanh bên**

> Use case: stylized-concept. Create original PADTracker desktop mascot artwork using the FIRST attached collage as visual reference; ignore the second screenshot. A single centered thumbnail-readable 3D clay river otter, chest and head with two front paws resting beside one another like on the edge of a desk, no visible desk, subtle rounded broad otter tail behind on the right. Match the small headphone-wearing otter at the bottom of the reference: toasted cinnamon matte clay body, warm light-cream two-lobed muzzle and cheeks, small dark horizontal oval nose, gentle closed smiling crescent eyes, two small rounded otter ears, two or three fine short whiskers per side, thick muted jade-blue over-ear headphones with a padded arch. Pleasant balanced horizontal silhouette, slight natural asymmetry, face near front, paws level along the bottom. Real volumetric sculpt and contact occlusion, soft studio daylight from upper left, smooth hand-finished satin ceramic/clay, no furry texture, crisp readable contours, no plastic glare. Entire isolated character including both headphones, paws, and tail, tightly composed with a modest clear border. True transparent alpha canvas, no floor, no rectangular background, no type, labels, platform, sound marks, stickers, soft shadow blob, or extraneous props.

**Rái cá và laptop**

> Use case: stylized-concept. Generate one new transparent cut-out illustration for the left half of a desktop timer card. The provided image is a character identity reference. Preserve the recognizable cinnamon/cream PADTracker river otter with round jade-blue headphones, closed crescent eyes, cream cheeks, short fine whiskers, and same tactile matte clay materials and upper-left soft studio light. This new image is a slightly pulled-back three-quarter view of that same otter sitting behind a small open muted warm-silver laptop, typing with its paws, eyes relaxed and face completely visible over the screen. Screen back faces the viewer in the foreground right, a single compact sage-gray laptop with physically plausible hinge and base. Otter silhouette on left center, face distinct at 140 px, slight viewing angle, warm and clean, floor-level crop under the full object. Only otter and laptop. Absolutely no desk, background, decals, lettering, icons, plant, stickers, shadow cloud, or floor. Real alpha, preserve clean well-defined contours and enough margin on each side.

**Bộ icon công việc**

> Use case: stylized-concept. Produce ONE unified 3D clay icon atlas for the PADTracker app. Precisely four columns by two rows, each cell equal, landscape 2:1 composition, each icon centered in its own cell with at least 18% transparent margin from the cell edges. Transparent alpha canvas and absolutely no backplates, borders, text, numbers, overlays, boxes, shadows falling outside the object or decoration. Top row in order left to right: a jade/teal desktop monitor with short stand and dark plain teal screen; a coral-orange open book with a clear central spine; a warm apricot open book, identical shape to the adjacent book; one compact muted blue-teal dumbbell. Bottom row, left to right: a simply sculpted salmon-pink lotus with five petals; a pale sand oval painter palette with small muted pigment dabs and one short coral-tipped brush; two connected rounded periwinkle musical notes; an ivory rounded coffee cup with brown coffee and a visible handle. All coherent material, same relative visual weight, carved from tactile matte ceramic/plasticine, soft upper-left reflection and subtle ambient occlusion, minimal sculpt shapes with recognizable silhouettes at 20 px, presentation three-quarter front view and with no background halos. There are exactly eight isolated objects, vertically and horizontally aligned to center of each invisible grid cell.

**Icon sổ tay**

> Use case: stylized-concept. Generate exactly ONE isolated 3D app icon, a small warm cream memo pad and short peach-colored pencil laid diagonally against its lower-right corner, simple and instantly legible at 20 px. The supplied atlas is a material and lighting reference, do not reproduce the atlas. Match its tactility, front three-quarter camera, smooth matte clay, soft upper-left warm studio light, restrained palette, gentle occlusion. Pad has softly rounded corners and two small shallow ruled lines. Pencil overlaps pad with graphite tip pointing down left. No text, background, card, platform, decorative markings, ground or diffuse shadow around the cutout. Center whole icon on transparent alpha with generous margin.

**Bảy sticker bổ sung và tia sáng khi hoàn thành việc**

> Use case: stylized-concept. Create one production atlas of 8 tiny sculpted matte clay stickers for PADTracker, exactly four equal columns and two rows centered within each cell, landscape 2:1 atlas, truly transparent alpha. Image supplied is reference only for tactile satin clay, gentle upper-left studio lighting, simple iconic silhouettes and subdued warm colors. Row 1 left to right: walking boot with ankle and laces, sage and amber; small broom, honey bristles and terracotta handle; teal and coral bullseye with one arrow; seedling with two sage leaves and one small unglazed apricot terracotta pot. Row 2 left to right: a simple anatomical brain shape with rounded coral lobes; an acoustic guitar with warm amber wooden body and short distinct neck; a small dark teal frying pan with fried egg, cream white and golden yolk; a tiny toasted-gold four-point spark, softly beveled like a clay pin. These are individual three-dimensional objects, clear in one glance at 24 px. Consistent perspective, readable scale, little surface detail, no plates, halos, ambient floor shadows, hanging loops, signage, lettering, borders or decoration. Strict grid, all eight separate complete objects with clear gutters and no contact across cells.

**Chậu cây và sách cho thẻ hẹn giờ**

> Use case: stylized-concept. Create a compact understated desk-prop cutout for the PADTracker timer card. Provided reference is for matte tactile clay, palette, and soft upper-left light. Draw ONLY a small terracotta pot with three broad muted sage succulent leaves, slightly behind and above a tidy stack of two closed warm clay books with peach and muted honey covers. The objects sit at one coherent base line and form one tight compact cluster. View at the same slight three-quarter front angle as the laptop. The cluster will sit left and slightly behind the otter in the app, displayed around 65 pixels high, so clear proportions, softly rounded sculpted edges, very simple material, retreating muted colors. A truly transparent cutout with clear margins. No desk, horizon, floor, diffuse background shadows, letters, decals, characters, hanging ornaments, extra props, or scenery.

</details>

## Desktop Pet

Có tám pet, mỗi pet có bộ động tác hợp với loài:

| Pet         | Dáng nghỉ              | Động tác                                                                                                            |
| ----------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Rái cá      | Nằm sấp, đeo tai nghe  | Vẫy chào, đứng thẳng ngó quanh, vỗ tay mừng, chải mặt, chỉnh tai nghe, vươn vai, gật gù theo nhạc khi đang làm việc |
| Shiba Tròn  | Nằm tròn như ổ bánh mì | Vẫy chân, nghiêng đầu, duỗi người, nhảy mừng, vẫy đuôi, ngáp, lăn ngửa bụng, ngủ gật                                |
| Cún Trắng   | Ngồi, lông xù          | Chắp tay xin xỏ, vẫy chào, nghiêng đầu, chúi người vươn vai, xoay vòng mừng, rũ lông, gãi tai                       |
| Lạp Xưởng   | Đứng, tai cụp          | Vẫy đuôi chào, nghiêng đầu, vươn vai, nhảy mừng, đánh hơi, đào bới, ngủ gật                                         |
| Nhím        | Đứng bốn chân, gai nâu | Vẫy chào, ngóc mõm ngó quanh, đánh hơi, cuộn tròn rồi ló mặt ra, vươn vai, nhảy mừng xù gai, ngủ gật                |
| Mèo Tam Thể | Ngồi, đuôi quấn chân   | Vẫy tay kiểu mèo thần tài, liếm chân rửa mặt, vươn vai, nghiêng đầu, vờn đồ chơi, nhảy cẫng, cuộn tròn ngủ          |
| Thỏ Tai Cụp | Ngồi tròn, tai cụp     | Ngồi dậy lắc tai chào, đánh hơi, rửa mặt và tai, đứng thẳng ngó quanh, nhảy binky, nằm duỗi ngủ                     |
| Gấu Trúc Đỏ | Ngồi, đuôi khoanh      | Vẫy chào, đứng thẳng giơ hai tay mừng, nghiêng đầu, rửa mặt, ôm đuôi, vươn vai, ngủ trên đuôi                       |

`src/components/petBehavior.ts` quy định động tác khi bấm pet, khi bắt đầu đếm giờ, khi hoàn thành việc và các động tác pet tự làm lúc rảnh.

Mỗi động tác là một bảng khung hình trong `scripts/art/sheets/`. Một bảng vẽ cùng một nhân vật ở nhiều thời điểm liên tiếp của một chuyển động, trên nền xanh lá thuần. Các bảng được tạo bằng công cụ tạo ảnh của Codex, kèm ảnh dáng nghỉ của pet làm mẫu. Prompt của từng bảng nằm trong `scripts/art/prompts/`. Ảnh mẫu rái cá, lạp xưởng, nhím, mèo tam thể, thỏ tai cụp và gấu trúc đỏ do người dùng cung cấp nằm trong `scripts/art/ref/`. Dáng nghỉ của Shiba Tròn và Cún Trắng lấy từ ảnh nguồn trong `scripts/art/`.

Rái cá, Shiba Tròn, Cún Trắng và động tác vẫy chào của Gấu Trúc Đỏ dùng bảng 12 khung (4 × 3) cho mỗi động tác và bảng 8 khung (4 × 2) cho dáng chạy và vòng lặp nghe nhạc. Khung cạnh nhau chỉ khác nhau một chút, nên chuyển động mượt hơn bảng 6 khung của các pet còn lại. Prompt của các bảng này được sinh bởi `python scripts/art/pet-prompts.py`, kèm quy tắc giải phẫu như chân nào đang nhấc thì không còn đặt dưới sàn.

`scripts/render-pets.py` tách nền xanh, đưa mỗi bảng về cùng cỡ với dáng nghỉ, đặt chân lên sàn và căn bàn chân theo khung trước. Sau đó script giữ từng khung vẽ một lúc rồi đổi sang khung sau chỉ trong khoảng hai khung hình, ở 30 khung hình mỗi giây. Người xem luôn thấy đúng hình đã vẽ, chuyển tư thế dứt khoát như hoạt hình từng khung, không có đoạn hình bị kéo giãn trông như chảy. Với bảng 12 khung, mỗi khung chỉ được giữ khoảng 0,08 giây rồi hòa sang khung sau, khoảng sáu hình vẽ mỗi giây. Dáng chạy là sáu hoặc tám bước vẽ sẵn, được căn theo thân chứ không theo bàn chân, để chân chuyển động đúng như hình vẽ. Dáng chạy tám bước được thu phóng sao cho thân có cùng diện tích với dáng nghỉ, nên pet không co lại hay phình ra khi bắt đầu chạy. Khung nhảy lên giữ độ cao so với mặt sàn của các khung cùng hàng trong bảng. Tư thế quá cao hoặc quá rộng được vẽ nhỏ lại một chút quanh bàn chân, để không phần nào bị cắt ở mép khung.

Để kết xuất lại, cài Pillow, NumPy và `opencv-python-headless` cho Python rồi chạy `python scripts/render-pets.py`, hoặc thêm tên pet để chỉ kết xuất pet đó. Mỗi động tác được lưu thành một ảnh lưới WebP trong `public/art/<pet>/`. `src/components/petClips.json` ghi số khung, thời lượng và số cột của lưới. Ứng dụng chạy hoạt ảnh ngoại tuyến từ các ảnh này.

## Logo và phông chữ

Logo lấy từ bảng `docs/brand/logo-sheet.png` qua `scripts/cut-logo.py`. `public/brand/tile.png` là logo rái cá nền kem trên thanh bên, đặt cạnh chữ PADTracker trong `public/brand/wordmark.png`. `public/icon.png` là biểu tượng rái cá nền xanh dùng cho cửa sổ và khay hệ thống. `build/icon.ico` chứa cùng biểu tượng ở các kích thước dùng cho Start Menu và bộ cài.

Be Vietnam Pro (SIL Open Font License, gói `@fontsource/be-vietnam-pro`) được đóng gói với các độ đậm 400–700 và bộ ký tự Latin cùng tiếng Việt.
