# ĐẶC TẢ ĐẠI TU UI/UX TOÀN BỘ POPUP & MENU ĐIỀU KHIỂN 3D (PHA 1 — SAFELIFT3D V4.0)

## 1. CHẨN ĐOÁN CÁC LỖI UI/UX ĐÃ PHÁT HIỆN THỰC TẾ
Qua ảnh chụp thực tế tại `safelift3d.com/app/` (Modal Thư viện & Upload 3D) và kiểm toán các menu điều khiển 3D:
1. **Popup che kín 100% màn hình 3D:** Modal Thư viện 3D (`#modal-custom-3d` / tương đương) kéo tràn toàn bộ bề rộng `1920px` và chiều cao màn hình, che khuất hoàn toàn kiện hàng đang mô phỏng phía sau.
2. **Nút bấm & ô nhập kéo dài phi lý (Oversized Stretched Controls):**
   - Các ô nhập số ngắn (`Length L: 3.78`, `Width W: 2.80`, `Cao H: 2.60`, `Load: 7.2`) bị xếp dọc 4 hàng và kéo dài ~`1800px`!
   - 3 nút Tab (`1. Upload File 3D`, `2. Create from photo (AI)`, `3. Assemble 3D composition`) bị kéo dài mỗi nút ~`600px`.
   - Các thẻ danh sách ở trên (`Vehicle`, `ISO Container 20ft (alias)`) kéo dài ~`900px` cho 2 dòng chữ ngắn, đẩy nút `View 3D` sang tít trái và `Use this` sang tít phải cách nhau ~`800px` khoảng trống đen!
3. **Khung Xem Trước 3D (3D Preview) sai tỷ lệ & cắt vật thể:** Khung preview bị ép thành dải ngang siêu rộng và cực thấp, camera zoom quá sát vào vật thể (cắt mất hình dáng tổng thể của `01_shackle_bow_screw_pin_G209`).
4. **Trộn lẫn ngôn ngữ & thẻ thừa:** Xuất hiện đồng thời tiếng Anh và tiếng Việt (`Length L (m)` đi cùng `Cao H (m)`, `Đang chọn: Heavy Lift...`, `Đã tối ưu vỏ ngoài...`), đồng thời còn lộ thẻ kỹ thuật nội bộ như `ISO Container 20ft (alias)`.
5. **Thiếu đồng bộ giữa các menu pop-up:** Mỗi menu (Top-bar dropdowns, Bottom-dock popovers, Gear Inspector, Plan Wizard, Workspace, Library Modal) đang có chiều rộng, độ bo góc, cỡ nút và khoảng cách lề khác nhau.

---

## 2. HỆ THỐNG THIẾT KẾ THỐNG NHẤT (`src/styles/unified_popup_system.css`, <= 240 dòng)

### A. Tông màu & Bề mặt chuẩn Công nghiệp (Đồng bộ `industrial_theme.css` & `compact_hud_dock.css`)
- **Nền Dark Studio (mặc định):** Kính mờ Than chì lì `rgba(15, 23, 42, 0.90)` + `backdrop-filter: blur(12px)`, viền `1px solid rgba(148, 163, 184, 0.22)`, đổ bóng sâu gọn `0 16px 40px rgba(0, 0, 0, 0.45)`.
- **Điểm nhấn (Accent):** Vàng công nghiệp `#F59E0B` cho trạng thái đang chọn & CTA chính; Xanh ngọc `#10B981` cho áp dụng an toàn; Đỏ `#EF4444` cho cảnh báo/cắt/xóa.
- **Biến thể Light CAD:** Tự động chuyển nền trắng mờ `rgba(248, 250, 252, 0.94)`, chữ `#0F172A`, viền `#CBD5E1` khi cảnh đang ở chế độ sáng.
- **Số đo kỹ thuật:** Bắt buộc `font-variant-numeric: tabular-nums` để số không nhảy rung khi cập nhật.

### B. Luật Kích Thước & Chừa Không Gian Cho Vật Thể 3D (Non-Obstructive Rules)
| Loại Popup / Menu | Kiểu bố cục bắt buộc | Rộng tối đa (`max-width`) | Quy tắc nút & ô nhập |
| :--- | :--- | :---: | :--- |
| **Modal Thư viện & Nhập 3D** | **Split-Pane Compact Dialog** (trái: danh sách + form gọn; phải: khung Preview 3D chuẩn `4:3`) hoặc Floating Drawer bên phải | `840px` *(cao tối đa `82vh`, không tràn fullscreen, luôn thấy vùng 3D xung quanh)* | Tab pill gọn (`fit-content`); Bộ `L / W / H / Load` gom chung **1 hàng lưới 4 cột** (`grid-template-columns: repeat(4, 1fr)`); nút CTA `height: 32px`, `width: fit-content`. |
| **Gear Editor / Sling Inspector** | Floating Compact Card neo sát mép phải/trái, tự thu gọn nhóm phụ | `340px` | Lưới 2 cột cho thông số cặp (`SWL / SF`, `Dài / Góc`), stepper gọn `28×28px`, thanh trượt mảnh. |
| **Top-Bar Dropdowns** (`Camera`, `Hiển thị`, `Đồ họa`, `Hồ sơ`, `Hệ thống`) | Compact Popover thả sát nút gọi, chia nhóm có tiêu đề nhỏ | `260px – 320px` | Danh sách gọn `gap: 4px`, nút toggle `height: 30px`, dùng lưới 2 cột cho các preset góc camera / preset ánh sáng. |
| **Bottom-Dock Bar & Popover `⋯ Thêm`** | Thanh dock nổi tối giản đáy giữa + popover mở hướng lên | Popover `<= 280px` | Nút chỉ dài vừa nhãn + icon (`padding: 0 10px`, `height: 32px`), không nút thừa hay kéo giãn. |
| **Plan Wizard / Tạo Phương Án** | Compact Stepper Dialog | `680px` | Tối đa 2 cột lựa chọn thẻ gọn, thanh tiến trình 3–4 bước mảnh phía trên. |
| **Right-Side Drawer (Tab 1–6)** | Ngăn kéo phải thanh mảnh, có nút thu gọn 1 chạm | `360px – 390px` | Các nhóm điều khiển đóng/mở gọn, nút xoay góc/biến thể dạng chip nhỏ (2 hàng tối đa). |

---

## 3. YÊU CẦU CỤ THỂ CHO MODAL THƯ VIỆN & NHẬP 3D (SỬA TRỰC DIỆN ẢNH `image_445b66.png`)
1. **Bố cục 2 cột gọn (`max-width: 840px`, `max-height: 82vh`):**
   - **Header 1 dòng gọn:** Tiêu đề + 3 Tab pill nhỏ gọn nằm ngay trên header hoặc thanh phụ (`Upload 3D` | `Ảnh 2D → 3D` | `Lắp ghép`) — **không kéo rộng 600px/nút** + nút đóng `✕`.
   - **Cột trái (~48%):** Danh sách thẻ thiết kế dạng lưới 2 cột nhỏ gọn (ẩn các thẻ kỹ thuật `(alias)` trùng lặp khỏi danh sách user), mỗi thẻ có nút nhỏ `Xem` và `Dùng` đặt sát nhau bên phải tiêu đề; bên dưới là Form nhập gọn:
     - Hàng 1 (2 cột): `Tên mục` (`60%`) + `Phân loại vai trò` (`40%`: Kiện hàng vs Dụng cụ treo — tự động phát hiện từ tên file/kích thước để không nhầm ma ní thành kiện hàng `3.78m`!).
     - Hàng 2 (**Lưới 4 cột trên 1 hàng duy nhất**): `Dài L (m)` | `Rộng W (m)` | `Cao H (m)` | `Tải (t)` — mỗi ô rộng ~`85–100px`, tuyệt đối không kéo dài hết màn hình!
     - Hàng 3 gọn: Checkbox tối ưu lưới + dropdown chế độ gọn + nút **`Cập nhật`** (`width: fit-content`, nổi bật màu Vàng/Xanh).
   - **Cột phải (~52%):** Khung Preview 3D tỷ lệ cân đối (`min-height: 280px`, `aspect-ratio: 4/3`) có **Frustum Auto-Fit Camera** tự lùi vừa đủ nhìn trọn 100% vật thể + nút xoay nhanh góc `3/4 | Trước | Bên | Trên` + thông số lưới gọn (`1,968 tris`) gắn ở góc dưới khung preview.
2. **Sạch song ngữ VI/EN 100%:** Rà soát toàn bộ nhãn trong modal & mọi popup kiểm bảo khi chọn EN thì 100% tiếng Anh (sửa `Cao H (m)` → `Height H (m)`, dịch toàn bộ dòng trạng thái `Đang chọn...`, `Đã tối ưu vỏ ngoài...`), khi chọn VI thì 100% tiếng Việt.

---

## 4. TIÊU CHÍ NGHIỆM THU BẰNG PLAYWRIGHT (TỰ ĐỘNG KIỂM TRA)
- Không có bất kỳ `<input type="number">` hoặc ô nhập kích thước `L/W/H/Mass` nào trong popup rộng quá `240px`.
- Không có nút bấm hành động (`button`) nào trong popup/toolbar rộng quá `260px` (trừ thanh tìm kiếm hoặc thanh tiến độ).
- Modal Thư viện 3D có bề rộng `<= 900px` trên màn `1920×1080` (chừa ít nhất `50%` diện tích màn hình nhìn thấy vùng 3D).
- Khung Preview 3D trong Modal có tỷ lệ `width / height <= 2.2` (cấm dải dẹt siêu dài).
- Chuyển ngôn ngữ sang `EN` kiểm tra 0 chuỗi tiếng Việt lọt trong bất kỳ popup nào.
