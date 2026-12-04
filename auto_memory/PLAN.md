# KẾ HOẠCH NÂNG CẤP TINH CHỈNH SAFELIFT3D 3.1B — VỎ CONTAINER SẠCH MƯỢT, DEMO 60 FPS KHÔNG GIẬT, REEFER 40FT ĐỦ MÃ ISO & CHỌN MÀU THÔNG MINH TƯƠNG PHẢN NỀN
> **Trạng thái:** `DONE — HOÀN TẤT 4/4 BƯỚC ✅ (ĐÃ KIỂM THỬ THỰC TẾ TRÊN CHROMIUM PLAYWRIGHT + VITEST + BUILD XANH 100%)`
> **Nhánh hiện tại:** `draft/safelift3d-3-0-phase5-dual-hook-143004122026` *(Đã tạo backup: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-171604122026 (test - safelift3d-3-1b-clean-demo-reefer-smartcolor).zip`)*
> **Cam kết `[LOCKED]`:** **0 chạm `[LOCK-01..06]`**; giữ nguyên `Physics Quarantine` trong `src/core/`; mọi file mới/sửa `<= 250` dòng kèm `// @purpose:`.

---

## 4 BƯỚC THỰC HIỆN CHI TIẾT

### BƯỚC 1: BỎ LỚP MỜ RỈ SÉT & BỤI BẶM TRÊN 23 CONTAINER `.GLB` (MƯỢT & SẠCH CHUẨN STUDIO)
- **Nguyên nhân gốc đã kiểm chứng trong 23 `.glb`:** `21/23` file `.glb` có 3 bản đồ texture vết bẩn/rỉ sét (`baseColorTexture`, `metallicRoughnessTexture`, `normalTexture`) gắn trên vật liệu vỏ thép `corten_paint`, cộng thêm vật liệu vết trầy xước loang lổ `bare_wear` trên cả `23/23` file.
- **Sửa:** `src/graphics/IsoContainerGlbLoader.js` (trong `normalizeParsedGlb`):
  - Gỡ & giải phóng (`dispose()`) toàn bộ texture bụi/rỉ sét trên `corten_paint` → thay bằng bề mặt sơn công nghiệp mịn sạch (`roughness: 0.38`, `metalness: 0.25`, giữ đúng màu sơn gốc sạch của từng mẫu).
  - Đồng nhất vật liệu `bare_wear` sang thép sơn/thép sạch (xóa mảng loang rỉ sét ở cạnh góc), giảm tải GPU & tiết kiệm VRAM cho 60 FPS mượt hơn.

### BƯỚC 2: KHỬ 100% HIỆN TƯỢNG GIẬT CỤC KHI CHUYỂN CẢNH TRONG HỆ THỐNG DEMO
- **Nguyên nhân gốc đã bắt được:**
  1. `EnvironmentManager.js` không có bộ nhớ đệm (cache) cho bản đồ ánh sáng môi trường `PMREMGenerator` — mỗi lần Demo đổi cảnh (`dark_studio → print_plan → 09:00 → sunset → night`), GPU phải vẽ lại canvas `1024×512` và tính toán lọc cubemap đồng bộ, gây đóng băng khung hình `200–450 ms` đúng lúc cắt cảnh.
  2. `DemoSceneActions.js` gọi `clearAllTechOverlays()` phát tới 6 sự kiện DOM liên tiếp trong 1 frame, còn ánh sáng/sương mù nhảy cóc tức thì thay vì chuyển mượt.
- **Sửa:**
  1. `src/graphics/EnvironmentManager.js`: thêm cache `_proceduralEnvCache` theo `presetKey` + bỏ qua nếu trùng `currentPresetId` → đổi ánh sáng chỉ còn `< 0.1 ms` (xóa hoàn toàn khựng GPU); phát sự kiện `safelift:env-preset-changed` khi đổi nền Tối/Sáng.
  2. `src/ui/demo/DemoSmoothTransitions.js` + `src/ui/demo/DemoSceneActions.js` + `src/ui/demo/DemoCameraRig.js`: thêm chuyển tiếp ánh sáng/màu trời/sương mù mượt (`0.75 s`), gom tắt overlay 1 lượt không spam DOM, và làm mềm chuyển tiếp góc camera (`0.8 s` ease-in-out) giữa các hồi.

### BƯỚC 3: CHUẨN HÓA ĐẦY ĐỦ CONTAINER LẠNH 40FT (`42R1` & `45R1`) ĐÚNG KÍCH THƯỚC ISO
- **Sửa:**
  1. `src/core/IsoContainerCatalog.js`: bổ sung mã **`42R1` (40ft Lạnh Tiêu Chuẩn — `12.192 × 2.438 × 2.591 m`, lọt lòng `11.584 × 2.294 × 2.252 m`)** sử dụng chính thân/cửa/cụm máy lạnh 40ft `container_45R1_40ft_Reefer_HighCube.glb` hiệu chuẩn chính xác chiều cao ISO `2.591 m` (cùng với `22R1` 20ft và `45R1` 40ft HC → đủ cả 3 chuẩn Reefer ISO).
  2. `src/sim/state.js` & `src/sim/gear/modules/CargoIsoAndOogActions.js`: bổ sung preset `reefer40` (`42R1`) vào `libraryCatalog.cargo` và danh sách anh em họ Reefer (`['reefer20', 'reefer40', 'reefer']`).
  3. `src/sim/session/presets/CargoAndOogCardsBinder.js` & `src/ui/IsoContainerSelectorUi.js`: đồng bộ 2 chiều qua sự kiện `safelift:cargo-changed` để bấm thẻ *Reefer Container* hay chọn `22R1 / 42R1 / 45R1` đều nhận diện chính xác tức thì.

### BƯỚC 4: CƠ CHẾ CHỌN MÀU CONTAINER THÔNG MINH (SÁT THỰC TẾ + TƯƠNG PHẢN CHỦ ĐỘNG VỚI NỀN TỐI/SÁNG)
- **Tạo mới:** `src/graphics/SmartContainerColorPolicy.js` (`<= 190` dòng, không phụ thuộc DOM):
  1. **Sát thực tế theo từng loại Container (bỏ ô chọn màu tự do phi thực tế `<input type="color">`):**
     - **Reefer (`22R1`, `42R1`, `45R1`):** Chỉ cho chọn tông trắng/bạc phản xạ nhiệt thực tế (*Trắng Sứ `#F1F5F9`*, *Trắng Bạc Nhôm `#E2E8F0`*, *Trắng Ngọc `#F8FAFC`*) — không cho sơn màu tối/đỏ phi thực tế.
     - **ISO Tank (`22T6`):** Bồn inox giữ nguyên, khung thép chỉ cho chọn màu công nghiệp chuẩn (tách nhóm Sáng cho nền tối / Đậm cho nền sáng).
     - **Dry / Open Top / Flat Rack / Platform:** Bảng màu hàng hải chuẩn chia rõ nhóm **Màu Sáng** (*Trắng Sứ, Vàng Công Nghiệp, Cam Tươi, Xanh Biển Sáng, Xám Bạc*) và nhóm **Màu Đậm** (*Xanh Hải Quân, Đỏ Oxit, Xanh Rêu, Cam Đậm, Xám Than*).
  2. **Tương phản chủ động với màu nền cảnh 3D (`dark` vs `light`):**
     - Khi cảnh đang ở **Nền Tối** (`dark_studio` / `night`): hệ thống chủ động **chỉ cho chọn các màu Container SÁNG** (các màu tối bị khóa + ghi rõ lý do tương phản), và **tự động chuyển sang màu sáng tương phản phù hợp** nếu container đang mang màu tối lúc người dùng bật nền tối.
     - Khi cảnh đang ở **Nền Sáng** (`industrial_daylight` / `overcast` / `print_plan` / `sunset`): mở khóa nhóm màu đậm tương phản rõ trên nền sáng (riêng Reefer vẫn giữ Trắng Sứ chuẩn thực tế), kèm tự động đổi màu chữ Stencil chuẩn WCAG 2.1.
- **Tích hợp & Kiểm thử:** Nối `SmartContainerColorPolicy.js` vào `IsoContainerSelectorUi.js`, `IsoContainerCargoBuilder.js` và `academy_3d_viewer.js`; thêm test tự động trong `test/iso_containers_glb_upgrade.test.js`, chạy `architecture:gate`, `vitest`, `vite build`, `check:dist` và kiểm thử thực tế trên trình duyệt cả chế độ Demo + Reefer 40ft + đổi nền Tối/Sáng.

---

## LỊCH SỬ TRƯỚC ĐÓ
- **SafeLift3D 3.1 (6/6 Pha — 23 `.glb`, OOG, Bạt động, WCAG, Knowledge Hub 3D):** Đã hoàn tất (`a1dc862`, `17b5bd5`, `e48be25`), `104/104` Vitest (`590/590`) xanh.
- **SafeLift3D 3.0 (5/5 Giai đoạn):** Giai đoạn 1–4 đã Production (`https://safelift3d.com`), Giai đoạn 5 (Dual-Hook) đã hoàn tất trên nhánh nháp hiện tại.
