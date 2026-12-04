# KẾ HOẠCH NÂNG CẤP SAFELIFT3D 3.2 — THƯ VIỆN CONTAINER ISO TOÀN CẦU (10 HỌ · 35 MÃ ISO · 46 FILE .GLB NGUYÊN BẢN + KHÓA CỨNG KÍCH THƯỚC ISO 668)
> **Trạng thái:** `DONE — HOÀN TẤT 6/6 PHA ✅ (ĐÃ KIỂM THỬ THỰC TẾ TRÊN CHROMIUM PLAYWRIGHT 2/2 + 104/104 VITEST + 46/46 GLB AUDIT + BUILD XANH 100%)`
> **Nhánh hiện tại:** `draft/safelift3d-3-0-phase5-dual-hook-143004122026` *(Đã tạo backup: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-183204122026 (test - safelift3d-3-2-35-iso-46-glb).zip`)*
> **Cam kết `[LOCKED]`:** **0 chạm `[LOCK-01..06]`**; giữ nguyên `Physics Quarantine` trong `src/core/`; mọi file mới/sửa `<= 250` dòng kèm `// @purpose:`; 0% tên thương hiệu bên thứ 3 (IP 3.0); bảo toàn 100% thành quả 3.1B & 3.1C.

---

## KẾT QUẢ KIỂM TOÁN TÀI SẢN 46 FILE `.GLB` V8.0 (ĐÃ ĐỌC BINARY THẬT TRÊN ĐĨA)
1. **Đủ 46/46 file `.glb` nguyên bản** tại `public/models/containers/` (`794 KB – 2,099 KB/file`, tổng `62.2 MB`), **100% trục dài = X, đáy `minY = 0.000 m`, 0% tên hãng thứ 3** (`ISOU 200001..200053` có check-digit ISO 6346 Mod-11).
2. **Phát hiện quan trọng #1 — Cao độ sàn gỗ `wood_deck maxY` chuẩn thực tế v8.0** (đã sửa so với v7):
   - `29P0` (20ft Platform): **`0.368 m`** | `42P0` (40ft Platform): **`0.646 m`**
   - `22P1 / 22P3` (20ft Flat Rack): **`0.362 m`** *(v7 cũ là `0.612 m`)* | `42P1 / 42P3 / 45P3 / L5P3` (40/45ft Flat Rack): **`0.620 m`**
   - `22G1 / 28U1 / 22U6 / 22U1..45U1`: **`0.165 m`**
3. **Phát hiện quan trọng #2 — Vật liệu bồn `22T8` (Gas Tank) & `42T6` (40ft Tank):**
   - Cả 2 file dùng tên vật liệu **`reefer_cladding`** cho **vỏ bồn trắng cách nhiệt** và `corten_paint` cho khung thép! → Phải sửa `ContainerPaintAndContrast.js` để với họ **`tank` chỉ sơn duy nhất `corten_paint`**, tuyệt đối giữ nguyên thân bồn trắng/inox (`reefer_cladding`, `stainless`, `imdg_gas`).
4. **Phát hiện quan trọng #3 — Kích thước đặc biệt:**
   - `22G3 / 45G3` (Open Side): bản lề cửa bên nhô `+28 mm` (`Box3 Z = 2.466 m`, phủ bì ISO `2.438 m`) → bù trừ bản lề trong `IsoContainerGlbLoader.js` để không bị bóp méo cửa.
   - `4EG1 / LEG1` (Pallet-Wide HC): phủ bì ISO `W = 2.500 m` nhưng khoảng cách 4 gù khóa xoắn (`twistlockSpan.W`) vẫn là **`2.438 m`** chuẩn ISO; các mẫu 45ft (`L5G1/L5R1/L5P3/LEG1`) hỗ trợ cả 2 vị trí gù `40ft` và `45ft`.
5. **Phát hiện quan trọng #4 — Khóa cứng kích thước nguyên bản ISO 668 (Yêu cầu bắt buộc của Founder):**
   - Hiện `DimensionsAndOogSteppersBinder.js` vẫn cho người dùng kéo thanh trượt / gõ số / bấm nút `+/-` thay đổi tự do `L × W × H` của Container ISO. Phải **khóa cứng 100%** mọi thanh trượt, ô nhập số, nút `+/-` và nút preset `L/W/H` ở cả **Tab 1 §1.2** lẫn **Gear Inspector** khi chọn bất kỳ mã nào trong 35 mã Container ISO (chỉ mở khóa lại cho 8 khối Hàng Dự Án phi-ISO).

---

## 6 PHA THỰC HIỆN CHI TIẾT

### PHA 1: NÂNG CẤP AUDIT 46 `.GLB` & TÁCH NGUỒN CHÂN LÝ 35 MÃ ISO (`<= 240` DÒNG/FILE)
- [ ] **1.1** Nâng cấp `scripts/audit-container-glbs.mjs`: quét đủ **46 `.glb`**, báo cáo `size`, `ext`, `minY`, `deckTopY`, vật liệu, kiểm tra 0% brand leak và khớp `IsoContainerCatalog`.
- [ ] **1.2** Tách `src/core/IsoContainerCatalog.js` (pure SI, 0 DOM/Three.js, giữ `Physics Quarantine`) thành 3 file gọn `<= 240` dòng:
  - `src/core/iso/IsoSpecsStandard.js`: 19 mã (Dry `12G1..L5G1`, Reefer `22R1/42R1/45R1/L5R1`, Open Top `22U1/42U1/45U1`, Half-Height `28U1`, Hard-Top `22U6/42U6/45U6`, Bulk/Vent `22B0/22V0`).
  - `src/core/iso/IsoSpecsSpecial.js`: 16 mã (Flat Rack Collapsible `22P3..L5P3`, Fixed-End `22P1/42P1`, ISO Tank `22T6/22T8/42T6`, Platform `29P0/42P0`, DoubleDoor/OpenSide/PalletWide `22G2/22G3/45G3/4EG1/LEG1`).
  - `src/core/IsoContainerCatalog.js`: Facade gom 10 họ (`ISO_FAMILIES`), 35 mã (`ISO_CONTAINER_SPECS`), 46 đường dẫn `.glb`, `twistlockSpan` (`2.438 m` cho Pallet-Wide `4EG1/LEG1` + dual `40ft/45ft` cho 45ft), `deckTopY` chuẩn v8, `supportsOog`, `variantType` (`tarp | roof | wall | none`) và alias tương thích ngược `cargoType ↔ isoCode`.

### PHA 2: KHÓA CỨNG KÍCH THƯỚC ISO 668 + NẠP 46 `.GLB` GỐC + BẠT ĐỘNG `28U1` + VẬT LÝ CHUYÊN BIỆT 35 MÃ
- [ ] **2.1 Khóa cứng kích thước ISO 668 (Zero deformation):**
  - `src/sim/session/presets/DimensionsAndOogSteppersBinder.js`: thêm helper `syncIsoDimensionLockUi()` — khi `isIsoContainerCargo(state)` đúng: **vô hiệu hóa (`disabled`)** toàn bộ `#inp-L/W/H`, `#num-L/W/H`, nút `.btn-step-cargo` & `.btn-preset-cargo` của `L/W/H`, chặn mọi ghi đè `state.L/W/H` từ UI, ép khớp đúng `spec.ext.{L,W,H}`, hiển thị huy hiệu `🔒 Khóa chuẩn ISO 668 (Nguyên bản)`. Trọng lượng (`Weight`), `CoG` và kích thước hàng OOG (khi mở nóc/Flat Rack/Platform) vẫn chỉnh bình thường; 8 khối Hàng Dự Án mở khóa `L/W/H` tự do như cũ.
  - `src/sim/gear/modules/CargoIsoAndOogActions.js` & `CargoInspectorIsoAndCog.js`: nhận diện đủ 10 họ / 35 mã ISO trong Gear Inspector (khóa `L/W/H`, chỉ chuyển giữa các mã ISO anh em).
- [ ] **2.2 Nạp 46 `.glb` nguyên bản sạch mịn + CAD Edges đồng nhất:**
  - `src/graphics/IsoContainerGlbLoader.js`: dùng `42R1` nguyên bản (bỏ scale từ `45R1`), bù trừ bản lề `+28 mm` cho Open Side `22G3/45G3`, giữ `stripContainerWeathering` (0 rỉ sét/bụi), giữ `measureWoodDeckTopY` động, đồng bộ CAD Edges trên toàn bộ 46 `.glb`.
- [ ] **2.3 Bạt động `28U1` & Vật lý/OOG/Spreader cho 35 mã:**
  - `src/graphics/OpenTopDynamicTarpMesh.js` & `src/graphics/IsoContainerCargoBuilder.js`: mở rộng lưới bạt động `40×18` cho **`28U1` (Half-Height Open Top)**; đồng bộ **Hard-Top (`22U6/42U6/45U6`)** (`OpenRoof` bật OOG, `ClosedRoof` khóa OOG nắp thép kín), **Fixed-End FR (`22P1/42P1`)** (vách cố định + OOG), **Platform (`29P0/42P0`)** (`deckTopY 0.368 / 0.646 m` + OOG), **Pallet-Wide (`4EG1/LEG1`)** (collider ngoài `2.500 m` nhưng ngáng/lug móc đúng `twistlockSpan.W = 2.438 m`), **10ft Offshore `12G1`** (`2.991 m`) & **ISO Tanks (`22T6/22T8/42T6`)**.
  - Kiểm tra & cập nhật `CargoPhysicsProfileRegistry.js`, `CargoShellLocalPushSpecials.js`, `CargoWrapSolidAndRoof.js`, `CargoShellPushAndTopY.js`, `UnifiedOogAndBeamSync.js` (bảo toàn 0 mm xuyên thấu Flat Rack collapsed OOG từ 3.1C).

### PHA 3: MÀU SƠN THỰC TẾ, BẢO VỆ THÂN BỒN TANK & TƯƠNG PHẢN CHỦ ĐỘNG WCAG 2.1 (35 MÃ)
- [ ] **3.1** `src/graphics/ContainerPaintAndContrast.js`: thêm tùy chọn `{ category }`; với `category === 'tank'` (`22T6/22T8/42T6`), **CHỈ đổi màu khung thép `corten_paint`**, tuyệt đối giữ nguyên thân bồn `reefer_cladding`, `stainless`, `imdg_gas`.
- [ ] **3.2** `src/graphics/SmartContainerColorPolicy.js`: cập nhật đủ 10 họ (khóa trắng/bạc phản nhiệt cho cả 4 mã Reefer `22R1/42R1/45R1/L5R1`; khung thép cho 3 mã Tank; bảng màu chuẩn hàng hải chia Sáng/Đậm tự động theo nền cảnh Tối/Sáng cho các họ còn lại + chữ Stencil tương phản WCAG 2.1).

### PHA 4: TÁI CẤU TRÚC TAB 1 (§1.1) — 10 HỌ · 35 MÃ ISO + 8 KHỐI HÀNG DỰ ÁN
- [ ] **4.1** `app/index.html` & `src/ui/IsoContainerSelectorUi.js` + tách helper `src/ui/IsoFamilyTabsUi.js` (mỗi file `<= 230` dòng):
  - **§1.1A — Hệ Container Chuẩn Quốc Tế (10 Họ · 35 Mã ISO):** 10 thẻ họ gọn gàng (*Dry, Reefer, Open Top, Half-Height, Hard-Top, Flat Rack, ISO Tank, Platform, Bulk/Vent, OpenSide/PW*) → thanh chip mã ISO thuộc họ → nút biến thể ngữ cảnh (`WithTarp/NoTarp` cho OT & `28U1`; `ClosedRoof/OpenRoof` cho Hard-Top; `Erected/Collapsed` cho `P3`, tự ẩn với Fixed-End `P1`) → hàng chọn màu thông minh → 1 dòng thông số `Ext · Int · Deck · Tare/MGW` + nhãn `🔒 Khóa chuẩn ISO 668`.
  - **§1.1B — Hàng Dự Án & Cơ Giới (8 Khối 3D):** giữ đủ 8 khối phi-ISO (*Heavy Lift/OOG, Biến Áp, Pressure Vessel, Wind Turbine Nacelle, Excavator, Tugboat/Hull, Steel Pipe, Xe Cơ Giới*) cho phép chỉnh tự do `L × W × H`.
- [ ] **4.2** Cập nhật `src/sim/state.js` & `src/sim/session/presets/CargoAndOogCardsBinder.js` đồng bộ 2 chiều chọn họ/mã ISO/biến thể với thanh công cụ, Preset và Gear Inspector.

### PHA 5: ĐỒNG BỘ CẨM NANG (`/academy/` & `/vi/cam-nang/`), TRÌNH XEM 3D & CHỤP ẢNH TĨNH 3/4
- [ ] **5.1** Nâng cấp dữ liệu Cẩm nang phủ đủ **10 họ Container ISO (35 mã) + 8 khối Hàng Dự Án** (tách `src/content/academy/cargo_standards_iso.js` nếu chạm `250` dòng sang `cargo_standards_iso_a.js` + `cargo_standards_iso_b.js`, 0% thương hiệu thứ 3, gắn *Reference Specification*).
- [ ] **5.2** Tách `src/pages/academy_3d_viewer.js` (hiện 249L) thành 2 file `<= 220` dòng; hỗ trợ đủ **3 kiểu công tắc biến thể** (`WithTarp/NoTarp`, `ClosedRoof/OpenRoof`, `Erected/Collapsed`), giữ 0 KB WebGL khi mới mở trang và gọi `dispose()` + `forceContextLoss()` sạch sẽ khi đóng modal.
- [ ] **5.3** Mở rộng và chạy `scripts/capture-cargo-thumbs.mjs` chụp ảnh tĩnh 2D góc chéo 3/4 từ mô hình `.glb` thật vào `public/images/cargo-thumbs/*.png` cho toàn bộ các họ container mới (`12G1`, `28U1`, `22U6`, `22P1`, `29P0`, `22T8`, `42T6`, `22B0`, `22V0`, `22G2`, `22G3`, `4EG1`, `L5R1`...) — hiển thị ảnh tĩnh đẹp mắt ngay bên ngoài, bấm vào mới mở 3D tương tác.

### PHA 6: KIỂM THỬ TỰ ĐỘNG, BẢO TOÀN 3.1B/3.1C & NGHIỆM THU TRÌNH DUYỆT THẬT
- [ ] **6.1** Mở rộng `test/iso_containers_glb_upgrade.test.js`: kiểm chứng đủ **35 mã ISO / 46 `.glb` tồn tại trên đĩa**, **khóa cứng kích thước ISO 668** (không cho sửa `L/W/H` container), `4EG1/LEG1` (`ext.W=2.500m` vs `twistlockSpan.W=2.438m`), `28U1` bạt động, Hard-Top `OpenRoof/ClosedRoof`, `22T8/42T6` bảo vệ thân bồn trắng, `L5R1` khóa Reefer trắng, `dispose()` trình xem Cẩm nang.
- [ ] **6.2** Chạy đủ cổng chất lượng: `node scripts/audit-container-glbs.mjs`, `npm run architecture:gate`, `npx vitest run`, `npm run build`, `npm run check:dist`, `./scripts/auto_check.ps1`.
- [ ] **6.3** Kiểm thử thực tế Playwright Chromium trên cả **`/app/`** (10 họ · 35 mã ISO, khóa kích thước ISO, 42R1/L5R1, 28U1 bạt động, 42U6 mở/đóng nóc, 22P1/42P3 không xuyên OOG, 4EG1/LEG1, 22T8/42T6 thân bồn trắng, 12G1, Demo 60 FPS, Mặc định Ẩn Hết, CAD Edges) và **`/vi/cam-nang/`** (ảnh tĩnh 3/4 + xoay 3D + 0 lỗi console).
- [ ] **6.4** Chạy `./scripts/auto_log.ps1` + cập nhật `STATE.md`, commit sạch trên nhánh nháp `draft/safelift3d-3-0-phase5-dual-hook-143004122026` (KHÔNG tự `git push` / KHÔNG merge `main`).
