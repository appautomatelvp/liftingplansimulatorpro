# KẾ HOẠCH TỔNG THỂ SAFELIFT3D 3.1 — NÂNG CẤP THƯ VIỆN 23 CONTAINER 3D CHUẨN ISO `.GLB`, OOG/BẠT ĐỘNG, ĐỔI MÀU TƯƠNG PHẢN & TRÌNH XEM 3D KNOWLEDGE HUB
> **Trạng thái:** `DONE — HOÀN TẤT 6/6 PHA ✅ (ĐÃ KIỂM THỬ THỰC TẾ TRÊN TRÌNH DUYỆT & 104/104 VITEST / 590 TESTS XANH 100%)`
> **Nhánh hiện tại:** `draft/safelift3d-3-0-phase5-dual-hook-143004122026` *(Đã backup toàn bộ vào `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-164104122026 (test - safelift3d-3-1-iso-containers-glb).zip`; đã giải nén 23 file `.glb` vào `public/models/containers/` và chạy kiểm toán nhị phân bằng `scripts/audit-container-glbs.mjs`)*
> **Cam kết `[LOCKED]`:** **KHÔNG CẦN MỞ KHÓA BẤT KỲ FILE `[LOCK-01..06]` NÀO!** Toàn bộ `RiggingCompoundColliders.js` (`[LOCK-01]`) đã nhận sẵn tham số động `deckTopLocalY`/`wallThickness`; `[LOCK-05] manifest.js` & 6 shims giữ nguyên 100%.
> **Nguyên tắc cứng:** Giữ nguyên `Physics Quarantine` (`src/core/` thuần SI, 0 DOM/Three.js); mọi file mới/sửa `<= 250` dòng có `// @purpose:` ở dòng 1; 0% thương hiệu hãng thứ 3 (IP 3.0); Lazy-Load 60 FPS & `dispose()` sạch VRAM.

---

## 1. KẾT QUẢ KIỂM TOÁN THỰC TẾ 23 FILE `.GLB` (`scripts/audit-container-glbs.mjs`)
- **Tổng số model:** `23/23` file `.glb` hợp lệ tại `public/models/containers/` (`0.93 MB – 2.14 MB/file`, tổng `~33.6 MB`, rất lý tưởng cho Lazy-Load từng file khi chọn).
- **Trục & Kích thước thực tế (`Box3`):**
  - 100% cả 23 file có trục dài **`X`**, đáy **`minY = 0.000 m`**, khớp từng milimet chuẩn ISO 668 (`6.058 / 12.192 / 13.716 × 2.438 × 2.591 / 2.896 / 0.635 / 0.648 m`).
  - Riêng 3 file `*_WithTarp.glb` có viền bạt rũ phủ ngoài (`+8mm X`, `+31mm Z`, `+22mm Y` so với khung thép) → bộ hiệu chuẩn sẽ giữ tỷ lệ chuẩn khung thép (không bóp méo mái bạt).
  - **Phát hiện quan trọng về `measuredDeckTopY` từ lưới `wood_deck`:**
    - `22G1` / `22U1_NoTarp`: `wood_deck maxY = 0.165 m`.
    - `22P3` / `42P3` / `45P3` / `L5P3` (Flat Rack): `wood_deck maxY = 0.612 m` (trên model 3D v7, cả 20ft lẫn 40ft/45ft Flat Rack đều có cao độ sàn gỗ `0.612 m`, khác số lý thuyết `0.378 m` của 20ft!) → **Bắt buộc đo `measuredDeckTopY` thực từ lưới `wood_deck` khi nạp `.glb`** để kiện hàng OOG ngồi khít **0.0 mm** không lún sàn!
    - `42P0` (Platform): `wood_deck maxY = 0.631 m` (phủ bì `Y = 0.635 m`).
- **Cấu trúc Vật liệu (31 tên vật liệu chuẩn sạch):**
  - **Vỏ thép sơn đổi màu được (2 nhóm):** `corten_paint`, `reefer_cladding`.
  - **Chi tiết giữ nguyên màu thật (19 nhóm):** `galv_steel`, `stainless`, `dark_steel`, `cavity_steel`, `bare_wear`, `rubber_epdm`, `wood_deck`, `reefer_machinery`, `spring_black`, `led_green`, `imdg_placard`, `tank_plate`, `tarp_vinyl`, `safety_yellow`, `retro_hc_tape`, `hc_tri_mat`, `fold_warn`, `empty_lift_rail`, `interior_wall`.
  - **Lớp chữ/ký hiệu Stencil tự đổi tương phản WCAG (10 nhóm):** `side_stencil`, `front_stencil`, `left_door_stencil`, `right_door_stencil`, `roof_stencil`, `big_45_stencil`, `fr_id_block`, `fr_wt_block`, `vert_id_valley`, `vert_iso_valley` (đều có `baseColorTexture` trong suốt — hỗ trợ đổi màu chữ `#0F172A` / `#F8FAFC` bằng nhân màu hoặc đảo kênh RGB trên offscreen canvas cache 1 lần để chữ luôn đạt tương phản ≥ 7:1 trên mọi màu sơn kể cả Reefer sơn tối hay Dry sơn trắng!).
- **Kiểm tra Bản quyền (IP 3.0):** **`0` rò rỉ thương hiệu hãng thứ 3** (100% nhãn trắng `ISOU 200001..200023`).

---

## 2. LỘ TRÌNH THỰC HIỆN CHI TIẾT (6 PHA TUẦN TỰ — 0 CHẠM `[LOCKED]`)

### PHA 1: NGUỒN CHÂN LÝ ISO & BỘ NẠP `.GLB` LAZY-LOAD + ĐO `measuredDeckTopY`
- **Tạo mới (`<= 240` dòng/file):**
  1. `src/core/IsoContainerCatalog.js` (thuần SI, 0 DOM/Three.js): khai báo đủ 16 mã ISO (`22G1, 25G1, 42G1, 45G1, L5G1, 22R1, 45R1, 22U1, 42U1, 45U1, 22T6, 42P0, 22P3, 42P3, 45P3, L5P3`) + đủ 23 đường dẫn `/models/containers/*.glb`, kích thước `ext`/`int`, `roofOpening`, `deckTopY`, `endWallThick`, `tareT`, `maxGrossT`, `maxPayloadT`, `twistlockSpans` (gồm cả `40ft + 45ft` cho `L5G1/L5P3`), và hàm ánh xạ ngược tương thích 100% từ mọi `cargoType` cũ (`container`, `iso40`, `iso40hc`, `iso20hc`, `iso45hc`, `reefer`, `reefer20`, `opentop`, `opentop40`, `flatrack`, `flatrack20`, `platform`, `isotank`) → mã ISO chuẩn.
  2. `src/graphics/IsoContainerGlbLoader.js` (`<= 220` dòng): bộ nạp `GLTFLoader` Lazy-Load + cache LRU trong RAM (tối đa 6 model gốc, `dispose()` phần thừa), tự căn trục dài `X`, căn tâm ngang `(0,0)`, đặt `minY = 0.000m`, hiệu chuẩn tỷ lệ khớp `ext` (giữ nguyên độ rũ bạt cho `WithTarp`), và đo trực tiếp `measuredDeckTopY` từ mesh mang vật liệu `wood_deck`.
- **Sửa:** `src/core/index.js` (export `IsoContainerCatalog`), `src/graphics/index.js` (export `IsoContainerGlbLoader`).
- **Kiểm tra xong:** `npm run architecture:gate` + test đọc đủ 16 mã / 23 đường dẫn tồn tại thật trong `public/models/containers/`.

### PHA 2: GỠ BỎ HOÀN TOÀN CONTAINER PROCEDURAL CŨ & ĐỒNG BỘ 100% OOG / FLAT RACK / VẬT LÝ
- **Sửa (giữ nguyên export tương thích cho `[LOCK-05] manifest.js` và snapshot cũ):**
  1. `src/sim/cargo/meshes/IsoContainerCargoBuilder.js` & `src/sim/cargo/containers_iso.js`: loại bỏ hoàn toàn nhánh dựng container thủ công cũ (chỉ dùng bộ 23 `.glb` qua `IsoContainerGlbLoader.js`; lúc `.glb` đang tải bất đồng bộ vài chục ms đầu hiển thị khung nhẹ tạm rồi tự thế model `.glb` thật ngay khi xong, không treo khung hình).
  2. `src/sim/cargo/meshes/OpenTopIsoMesh.js` & `src/sim/cargo/meshes/ReeferMachineryMesh.js`: rút gọn thành shim mỏng tương thích ngược (không còn dựng khối procedural thừa).
  3. `src/sim/state.js`: bổ sung `isoVariant: 'default'` (`erected | collapsed` cho Flat Rack, `withTarp | noTarp` cho Open Top), `containerColor: null` (màu gốc `.glb` hoặc mã hex người dùng chọn), `measuredDeckTopY: null`.
  4. `src/rigging/CargoPhysicsProfileRegistry.js`, `src/rigging/UnifiedOogAndBeamSync.js`, `src/rigging/FlatRackLashingPhysics.js`, `src/sim/physics/flatrack_payload.js`, `src/sim/session/modules/OogCargoUiSync.js`, `src/sim/gear/modules/CargoInspectorOogSection.js`: đọc kích thước `ext/int/deckTopY/endWallThick` từ `IsoContainerCatalog` + `state.measuredDeckTopY` thực đo (`0.612m` FR, `0.631m` Platform, `0.165m` Open Top); xử lý đúng Flat Rack gập vách (`collapsed` → bỏ vách đứng trong collider chữ U để không còn tường tàng hình); giữ dây chằng cam bám sát biên sàn & chốt Twistlock STS khớp 0mm gù góc (kể cả gù `40ft`/`45ft` trên `L5G1/L5P3`).
  5. UI Tab 1 (`app/index.html` hook mỏng + module mới `src/ui/IsoContainerSelectorUi.js` `<= 220` dòng, không nhồi vào `app/index.html`): bộ chọn đủ **16 mã ISO mới** + nút chuyển nhanh biến thể **Dựng vách / Gập vách (`Erected / Collapsed`)** cho Flat Rack và **Phủ bạt / Mở bạt (`WithTarp / NoTarp`)** cho Open Top.
- **Kiểm tra xong:** `npm run build` + `npx vitest run test/all_16_cargos_hyper_realism.test.js test/flatrack_oog_beam_containment.test.js`.

### PHA 3: BẠT PHỦ ĐỘNG OPEN TOP (TRÙM LÊN BỀ MẶT HÀNG OOG — 0mm XUYÊN BẠT)
- **Tạo mới:** `src/sim/cargo/meshes/OpenTopDynamicTarpMesh.js` (`<= 215` dòng):
  - Chế độ chọn thông minh cho `22U1`, `42U1`, `45U1`:
    1. `tarp = false` → nạp `*_NoTarp.glb`.
    2. `tarp = true` và hàng không nhô quá nóc (`cargoTopY <= ext.H - 0.06m`) → nạp `*_WithTarp.glb` gốc.
    3. `tarp = true` và có hàng OOG nhô cao (`cargoTopY > ext.H - 0.06m`) → nạp `*_NoTarp.glb` làm thân thép + dựng lưới bạt PVC chia mịn **`40 × 18`** phân đoạn (`DoubleSide`, PBR vải bạt + mép rũ thành + dây chằng TIR) với công thức bao lồi mượt:
       $$y_{\text{tarp}}(x, z) = \max\Big(y_{\text{roofBow}}(x, z),\; y_{\text{cargoEnvelope}}(x, z) + 0.045\text{ m}\Big)$$
       kèm chuyển tiếp mái lều mượt xuống thanh giằng trên → **cam kết 0.0 mm hàng đâm xuyên bạt** và tự cập nhật tức thì khi kéo thanh L/W/H của hàng OOG.
  - Tách hàm toán học thuần `computeDynamicTarpVertexY(x, z, spec)` để test đơn vị bằng Vitest không cần WebGL.

### PHA 4: ĐỔI MÀU SƠN CONTAINER TỰ DO + TỰ ĐỘNG ĐỔI MÀU CHỮ TƯƠNG PHẢN WCAG AAA
- **Tạo mới:** `src/graphics/ContainerPaintAndContrast.js` (`<= 200` dòng):
  - 8 màu công nghiệp nhanh (*Xanh Hải Quân `#1B3B5F`, Đỏ Oxit `#8B2620`, Xanh Rêu `#1F4D36`, Vàng Công Nghiệp `#D99B16`, Trắng Sứ `#F1F5F9`, Cam Hàng Hải `#C2410C`, Xám Than `#334155`, Xanh Ngọc `#0E7490`*) + `<input type="color">` tự do + nút *Khôi phục màu gốc*.
  - Chỉ tô lại các vật liệu vỏ thép (`corten_paint`, `reefer_cladding`); bảo toàn 100% kim loại mạ, inox bồn `22T6`, gioăng cao su, sàn gỗ, máy lạnh, biển IMDG.
  - Tính độ sáng tương đối **WCAG 2.1**: $L = 0.2126 R_{\text{lin}} + 0.7152 G_{\text{lin}} + 0.0722 B_{\text{lin}}$:
    - $L > 0.36$ → chữ/ký hiệu/stencil chuyển sang **Đen Than Chì `#0F172A`**.
    - $L \le 0.36$ → chữ/ký hiệu/stencil chuyển sang **Trắng Sáng `#F8FAFC`**.
    - Áp dụng tức thì (`0 ms`, không rebuild `.glb`) cho cả **10 vật liệu stencil tích hợp trong `.glb`** (dùng offscreen canvas cache 1 lần để bảo đảm chữ sáng/tối chuẩn nét kể cả khi texture gốc vẽ chữ đen trên Reefer) lẫn lớp decal `BrandDecalHelper.js`.
  - Lưu `containerColor` vào `state` + `plan_snapshot.js` + đọc tham số URL `?color=...` từ Academy 3D Viewer.

### PHA 5: TRÌNH XEM 3D TƯƠNG TÁC ON-DEMAND TRONG KNOWLEDGE HUB (`/academy/` & `/vi/cam-nang/`)
- **Cập nhật:** `src/academy/cargo_standards_data.js` (đồng bộ 100% thông số Phủ bì, Lọt lòng, Cao độ sàn, Tự trọng, Tải trọng tối đa & Mã ISO 6346 từ `IsoContainerCatalog.js`, gắn `isoCode` cho từng thẻ Container).
- **Tạo mới:** `src/academy/academy_3d_viewer.js` (`<= 235` dòng) + `src/academy/academy_3d_viewer.css` (`<= 140` dòng):
  - **0 KB WebGL khi mới tải trang:** chỉ `dynamic import('three')`, `GLTFLoader`, `OrbitControls` và đúng 1 file `.glb` khi người dùng bấm nút **"🧊 Xem khối 3D / Inspect 3D"** trên thẻ Container.
  - Tính năng trong Modal 3D: xoay 360° cảm ứng/chuột mượt, bảng thông số Phủ bì & Lọt lòng trực tiếp cạnh mô hình, bật/tắt khung đo kích thước 3D (`L × W × H`), chuyển nhanh biến thể (**Phủ bạt / Mở bạt** cho Open Top, **Dựng vách / Gập vách** cho Flat Rack), thử **8 màu sơn + Tự đổi màu chữ tương phản**, và nút **"🚀 Đưa vào Xưởng Mô Phỏng Nâng Hạ"** mở `/app/?cargo=...&iso=...&variant=...&color=...`.
  - Đóng Modal bắt buộc giải phóng sạch `renderer.dispose()`, `renderer.forceContextLoss()`, toàn bộ `geometry / material / texture` → **0 rò rỉ VRAM**.
- **Sửa:** `src/academy/academy_renderer.js` (thêm nút `🧊 Xem khối 3D` trên các thẻ có `isoCode` + lazy bind sự kiện mở modal).

### PHA 6: KIỂM THỬ TỰ ĐỘNG TOÀN DIỆN, BUILD & KIỂM CHỨNG TRỰC QUAN 3D
- **Tạo mới:** `test/iso_containers_glb_upgrade.test.js` (`<= 210` dòng):
  1. Đủ 16 mã ISO / 23 file `.glb` tồn tại thật trong `public/models/containers/`, `0` rò rỉ thương hiệu (`auditAllContainerGlbs()`).
  2. Kích thước `ext`/`int`/`deckTopY` chuẩn ISO và ánh xạ tương thích ngược đầy đủ từ mọi `cargoType` cũ.
  3. Open Top Dynamic Tarp: tại mọi điểm $(x, z)$ phủ trên hàng OOG nhô cao, $y_{\text{tarp}} \ge y_{\text{cargoTop}} + 0.04\text{ m}$ (0mm xuyên).
  4. WCAG 2.1 Relative Luminance: mọi nền sáng (`#FFFFFF`, `#F1F5F9`, `#FACC15`) → chữ `#0F172A` với contrast ratio $\ge 7:1$; mọi nền tối (`#1B3B5F`, `#8B2620`, `#111827`) → chữ `#F8FAFC` với contrast ratio $\ge 7:1$.
  5. Academy 3D Viewer: kiểm tra URL truyền đủ `iso`, `variant`, `color` và cấu trúc `dispose()` tồn tại.
- **Chạy đủ 100% cổng nghiệm thu:** `npm run architecture:gate`, toàn bộ `npx vitest run` (gồm `ip_and_trademark_guard.test.js` & `all_16_cargos_hyper_realism.test.js`), `npm run build`, `npm run check:dist`, `./scripts/auto_check.ps1`, `./scripts/auto_log.ps1`, và kiểm thử trực quan trên trình duyệt cả **`/app/`** lẫn **`/vi/cam-nang/`**.

---

## 3. LỊCH SỬ KẾ HOẠCH TRƯỚC ĐÓ (SAFELIFT3D 3.0 — ĐÃ HOÀN TẤT 5/5 GIAI ĐOẠN ✅)
- **Giai đoạn 1 → 4:** Đã hoàn tất, gộp `main` (`171028b`), tag `stable-safelift3d-3.0-20261204`, và triển khai Production trên `https://safelift3d.com`.
- **Giai đoạn 5 (Dual-Hook / Tandem & Upending 0°→90°):** Đã hoàn tất trên nhánh `draft/safelift3d-3-0-phase5-dual-hook-143004122026` (`0a03951` & `2273e4a`), sẵn sàng gộp cùng đợt 3.1 hoặc gộp riêng khi Founder đồng ý.
