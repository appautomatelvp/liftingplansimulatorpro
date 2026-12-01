# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: ACTIVE (Founder chốt: 1A, 2A + 2B trong bản Pro, 3B nhập 1 tổng tải trọng chung, 4A đủ 3 nút Đưa lên 3D / Lưu Kho / Xuất GLB-OBJ-STL)
Tính năng: NÂNG CẤP TRÌNH THIẾT KẾ KHỐI 3D TRỰC QUAN — "SAFELIFT3D VISUAL CAD STUDIO" (Kéo-thả tay nắm Gizmo như Paint 3D + Vẽ phác 2D Đùn khối & Cây chi tiết như SolidCraft.io)
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-105601122026 (test - visual-3d-cad-studio).zip`)
Thư viện mới: **KHÔNG CẦN CÀI THÊM** (dùng 100% `Three.js r170` có sẵn: `OrbitControls`, `TransformControls`, `ExtrudeGeometry`, `OBJExporter`, `GLTFExporter`, `STLExporter` — 0 đồng, nhẹ, không phụ thuộc ngoài).

---

## 1. BỆNH ÁN HIỆN TẠI (TẠI SAO CHƯA DỄ DÙNG NHƯ PAINT 3D / SOLIDCRAFT)
1. Công cụ cũ (`3. Ghép Tổ Hợp 3D` trong Library và `3D Cargo Composer` trong Workspace) bị **tách làm 2 chỗ** và chỉ có **ô nhập số X/Y/Z khô khan**, chưa có khung 3D tương tác để bấm trực tiếp vào khối kéo-thả.
2. Chưa có **tay nắm 3D (Transform Gizmo: Di chuyển / Xoay / Co giãn)** trực tiếp bằng chuột, chưa có **bắt dính mặt khối (Click-to-Attach)**, chưa có **bấm trực tiếp lên vỏ kiện để hàn Tai Cẩu (Padeye)**, chưa có **Undo/Redo** và chưa có **Vẽ mặt cắt 2D → Đùn thành khối 3D (Sketch & Extrude)**.

---

## 2. LỘ TRÌNH 6 BƯỚC THỰC HIỆN (MỖI FILE < 250 DÒNG, KHÔNG ĐỤNG `[LOCKED]`)

#### [x] Bước 1: Lõi Dữ Liệu Khối 3D Tham Số, Khối Đùn 2D & Undo/Redo (`src/core/CadSolidSchema.js`)
- Tạo `src/core/CadSolidSchema.js` (< 240 dòng, Vùng cách ly vật lý — không DOM/Three.js):
  - Hỗ trợ 10+ loại khối: `box`, `cylinder`, `sphere`, `frustum` (nón/phễu), `torus` (vòng), `ibeam` (dầm chữ I), `skid` (khung đế), `pipe_hollow` (ống rỗng), `wedge` (chêm vát), `extrude_2d` (đa giác 2D đùn cao có vát cạnh).
  - Tương thích ngược 100% với `CustomCargoSchema.js` (dữ liệu đã lưu trên Firestore đọc lên bình thường).
  - Quản lý lịch sử `Undo / Redo` (50 bước), `Duplicate`, `Mirror X/Z`, `Snap to Floor`, và tính tự động `totalMassT`, kích thước bao `L × W × H`, tọa độ Trọng tâm `CoG (X, Y, Z)` chuẩn SI.
- Test: `test/cad_solid_studio.test.js` (Golden Test CoG + Undo/Redo + Mirror + Extrude2D).

#### [ ] Bước 2: Bộ Dựng Khối 3D CAD & Khung Nhìn Studio (`src/graphics/CadViewportBuilder.js`)
- Tạo `src/graphics/CadViewportBuilder.js` (< 235 dòng):
  - Dựng đủ 10+ loại khối + `THREE.ExtrudeGeometry` với vật liệu PBR công nghiệp (Thép sơn, Inox, Nhôm, Gỗ, Bê tông, Cao su) + đường viền cạnh CAD (`EdgesGeometry`) sắc nét cho khối đang chọn.
  - Quả cầu Trọng tâm CoG 3D trực tiếp, lưới mét sàn CAD, chế độ nhìn xuyên thấu **X-Ray**, và hiển thị Tai cẩu (Padeye) chuẩn màu vàng công nghiệp.
- Nối mở rộng vào `src/graphics/CustomCargoMeshBuilder.js` (≤ 18 dòng) để khi đưa sang Xưởng Cẩu 3D hiển thị y hệt 100% mọi khối mới kể cả khối đùn 2D!

#### [ ] Bước 3: Sân Khấu Tương Tác Chuột Kiểu Paint 3D / SolidCraft (`src/ui/cad_studio_viewport.js`)
- Tạo `src/ui/cad_studio_viewport.js` (< 245 dòng):
  - `OrbitControls` xoay/zoom mượt + **`TransformControls` Gizmo 3 chế độ**: `W` (Di chuyển mũi tên X/Y/Z), `E` (Xoay vòng tròn góc), `R` (Kéo co giãn trực tiếp Dài/Rộng/Cao), hỗ trợ bắt dính lưới (`0.1m / 0.25m / 0.5m` & `15°`).
  - **Raycasting trực tiếp lên bề mặt 3D:**
    - Bấm vào bất kỳ khối nào để chọn (giữ `Shift` chọn nhiều hoặc dùng cây danh sách).
    - Chế độ **Gắn khối dính mặt**: bấm lên mặt trên/mặt bên của khối có sẵn để gắn khối mới khít 0mm.
    - Chế độ **Gắn Tai Cẩu 1 chạm (`P`)**: bấm thẳng lên bề mặt khối 3D để đặt Padeye vuông góc đúng mặt phẳng đó.
  - 5 nút góc máy nhanh 1 chạm: `3D Phối cảnh | Top | Front | Right | Iso`.

#### [ ] Bước 4: Vẽ Phác 2D → Đùn Khối 3D Kiểu SolidCraft (`src/ui/cad_sketch_extrude.js`)
- Tạo `src/ui/cad_sketch_extrude.js` (< 210 dòng):
  - Bảng vẽ 2D lưới mét: bấm chấm các điểm tạo đa giác kín + 5 hình mẫu công nghiệp 1 chạm (`Chữ L`, `Chữ U`, `Chữ T`, `Mặt bích lục giác`, `Khung máy vát`).
  - Kéo thanh **Chiều cao đùn (Extrude)** + **Vát cạnh (Bevel)** → bấm **Tạo khối 3D** là xuất hiện ngay trên sân khấu để kéo-thả tiếp!

#### [ ] Bước 5: Giao Diện Toàn Màn Hình "Visual 3D CAD Studio" & Xuất File CAD (`src/ui/cad_studio_modal.js`, `src/styles/cad_studio.css`)
- Tạo `src/ui/cad_studio_modal.js` (< 245 dòng) + `src/styles/cad_studio.css` (< 190 dòng):
  - Bố cục 3 cột chuẩn Paint 3D / SolidCraft (tông Than chì – Vàng công nghiệp đồng bộ giao diện mới):
    - **Cột trái:** 10 hình khối bấm thả 1 chạm + 4 bộ mẫu khởi điểm (Skid Máy Bơm, Máy Biến Áp, Bồn Ngang, Khung Thép) + Cây chi tiết (`Feature Tree`) ẩn/hiện/nhân bản/xóa.
    - **Giữa:** Khung 3D lớn với Gizmo kéo-thả trực tiếp + thanh góc máy + hiển thị CoG & tổng tải trọng live.
    - **Cột phải:** Chỉnh chính xác thông số khối đang chọn (L/W/H, X/Y/Z, góc xoay, tấn, chất liệu, màu sơn, `Đặt sát sàn`, `Căn giữa`, `Đối xứng X/Z`, `4 Tai cẩu góc tự động`).
  - Xuất trực tiếp file **`.GLB` / `.OBJ` / `.STL`** (từ Three.js Exporter có sẵn) + **Lưu vào Kho 3D Cloud** + nút vàng nổi bật **`🚀 Đưa Thẳng Lên Cẩu 3D`**.

#### [ ] Bước 6: Hợp Nhất Cửa Vào, Kiểm Thử E2E Chromium & Nghiệm Thu
- Gắn 1 nút mở **Visual 3D CAD Studio** thống nhất tại:
  1. Tab **`3. Ghép Tổ Hợp 3D`** trong *3D Library Studio* (thay thế hoàn toàn trải nghiệm nhập số khô khan ở Ảnh 2).
  2. Tab **`🧱 3D Cargo`** trong *Workspace* (`workspace_platform_ext.js`).
- Chạy đầy đủ kiểm định: `vitest run`, `architecture:gate`, `vite build`, `check:dist`, `e2e/cad-studio.spec.js` trên Chromium thật, `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1`.
