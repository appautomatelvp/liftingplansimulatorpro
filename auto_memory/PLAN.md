# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D 3.4 (FLAT RACK 20FT ĐÚNG ĐỘ DÀY + CẤN HÀNG BẬT NGƯỢC · DEMO 60 FPS KHÔNG GIẬT · DỌN CODE/ASSET CHẾT · PHÂN LOẠI CẨM NANG 10 HỌ)

- **STATUS:** `COMPLETED` (Đã hoàn tất 5/5 Phase · 32/32 Golden & regression Vitest + Build + `check:dist` + Playwright Chromium E2E `2/2 passed` · 0 lỗi console)
- **Nhánh làm việc:** `draft/safelift3d-3-0-phase5-dual-hook-143004122026`
- **Khóa `[LOCK-01..06]`:** **0 file khóa bị đụng tới** (giữ nguyên `manifest.js` và Physics Quarantine; mọi file mới/sửa `<= 250` dòng kèm `// @purpose:`).

---

## PHASE 1 — FLAT RACK 20FT ĐÚNG ĐỘ DÀY THỚT ĐÁY + HIỆU ỨNG CẤN HÀNG BẬT NGƯỢC (CẨM NANG 3D & XƯỞNG 3D)
1. **Giữ nguyên thớt đáy đúng ISO 668 khi gập vách (`22P3` 20ft mỏng `0.362m`, `42P3/45P3/L5P3` 40/45ft dày `0.620m`):**
   - Nguyên nhân gốc đã xác minh: file `22P3_Collapsed.glb` có chiều cao `0.648m` (cỡ thớt 40ft), khiến thớt 20ft bị phình dày gấp đôi khi chuyển từ Erected → Collapsed.
   - Giải pháp: **KHÔNG tráo sang file `*_Collapsed.glb`** — giữ nguyên `*_Erected.glb` chuẩn và gập 2 khớp bản lề thật `EndWall_Front_Pivot` / `EndWall_Rear_Pivot` (`±90°`) nằm lọt khít trên thớt đáy nguyên bản (`0%` đổi độ dày, `0%` chớp khung hình). Cập nhật thông số tham chiếu `collapsedH` của `22P3` trong `IsoSpecsSpecial.js` về `0.400 m` (chuẩn ISO 20ft Flat Rack).
2. **Hiệu ứng va cấn hàng bật ngược (Bounce-Back Collision) trong `FlatRackWallAnimator.js`:**
   - Thêm hàm `animateFlatRackWallBlockedBounce(root, { hitProgress: 0.24, onComplete })`: khi Flat Rack đang dựng vách (`erected`) và **ĐANG CÓ HÀNG** (`oogEnabled` / `oogHasCargo === true`) mà người dùng bấm **Gập vách**:
     - Hai cánh vách gập vào ~20° → **đụng cấn vào kiện hàng** → khựng & rung phản lực rồi **bật ngược trở lại vị trí dựng đứng `0°`**!
     - Hiện thông báo rõ bằng tiếng Việt/Anh ở cả Cẩm nang 3D lẫn Xưởng 3D: *"⚠️ Đang có hàng trên sàn nên vách bị cấn — không thể gập! Hãy chuyển sang 'Cont rỗng', gập vách trước rồi mới bật lại hàng."*
   - Khi đang ở trạng thái **Cont rỗng** → gập vách phẳng mượt mà; sau khi đã gập vách phẳng → cho phép bật lại **Có hàng** bình thường!

## PHASE 2 — NÂNG CẤP SHOWREEL DEMO 3D MƯỢT 60 FPS (0 GIẬT X-RAY · NỀN DỐC 3D TỨC THÌ · BAO QUÁT TOÀN CẢNH + RUNG ĐỨT CÁP · 0 TRỄ PHA)
1. **Triệt tiêu hoàn toàn giật khi bật/tắt X-Ray (`IndustrialCargoBuilder.js`, `shell_rebuild.js`):**
   - Bỏ `state.xrayCargo` khỏi `meshKey` trong `shell_rebuild.js` để bật/tắt X-Ray **KHÔNG phá hủy & dựng lại 3D container**.
   - Trong `applyXRayToCargo`: KHÔNG gán `mat.needsUpdate = true` mỗi lần đổi `opacity` (tránh ép WebGL biên dịch lại toàn bộ PBR shader trên luồng chính gây đứng hình 500ms).
2. **Nền dốc 3D hiện khối đầy đủ tức thì từ khung hình 1, không giật (`SmoothGroundSlope.js`, `DemoSceneActions.js`):**
   - Nguyên nhân gốc: `SmoothGroundSlope.js` ẩn khối nêm đất cũ ngay khi `slopeDeg` bắt đầu nghiêng, khiến sàn chỉ còn tấm phẳng lơ lửng không có khối đất 3D bên dưới; đồng thời `DemoSceneActions` gọi đổi `dunnageQty`/`dunnageSection` gây 2 lần dựng lại hình học đúng lúc nâng dốc.
   - Giải pháp: tạo sẵn 1 khối nêm nền 3D động (`DynamicSlopeWedge3D`) ngay trong `dunnageGroup` co giãn chiều cao theo `sin(slopeRad)` trực tiếp ở 60 FPS (0 rebuild, hiện khối 3D đầy đủ tức thì ngay khi bắt đầu nghiêng!) và gom bước đặt dunnage trước khi bắt đầu nghiêng.
3. **Bao quát toàn bộ Hook + Spreader + Kiện hàng & Rung chấn nhẹ khi đứt cáp (`DemoCameraRig.js`, `DemoTimelineScript.js`, `DemoDirector.js`):**
   - Khóa toàn bộ góc quay Demo ở `focusMode: 'rig'` với `distMult >= 1.12` (bỏ góc zoom chặt `0.68` cắt mất spreader/hook), mở rộng `computeRigFrustumFit` bao trọn từ đáy sàn đến đỉnh móc + hai đầu spreader.
   - Thêm hiệu ứng **rung chấn camera vi chấn mượt** (`triggerImpactShake`) ngay tại pha cắt cáp đứt để người xem cảm nhận rõ xung lực đứt cáp & vật lý 6-DOF trong khi vẫn nhìn trọn cả spreader lẫn kiện hàng.
4. **Triệt tiêu trễ 1–2 giây khi chuyển pha camera & hiệu ứng (`DemoCameraRig.js`, `DemoTimeLapseSky.js`, `DemoSceneActions.js`):**
   - Pre-warm đủ cả **5 preset ánh sáng Demo** (`dark_studio`, `print_plan`, `industrial_daylight`, `sunset`, `night`) rải nhẹ ở đầu Demo (trước đây thiếu `print_plan` & `dark_studio` nên lúc chuyển bản vẽ 2D bị khựng).
   - Rút gọn độ trễ chuyển pha `cueBlendTimer` từ `0.85s → 0.25s`, tăng độ bám mượt của camera (`lambda` 2.1 → 4.5) và rút thời gian chuyển sáng từ `0.75s → 0.38s` để mọi chuyển cảnh bắt nhịp tức thì, dứt khoát.

## PHASE 3 — PHÂN LOẠI CONTAINER TAB 2 CẨM NANG ĐỒNG BỘ 100% VỚI XƯỞNG 3D
1. Trong `src/academy/academy_renderer.js` và `src/academy/cargo_standards_data.js` (và `cargo_standards_iso_a.js` / `b.js`):
   - Gắn `familyId` đúng 10 Họ ISO của Xưởng 3D (`dry`, `reefer`, `opentop`, `halfheight`, `hardtop`, `flatrack`, `tank`, `platform`, `bulk_vent`, `openside_pw`) và `project` cho 8 Hàng Dự Án.
   - Thêm thanh lọc nhanh 12 nút ngay đầu Tab 2 (**Tất cả (23)** · **10 Họ Container ISO** · **⚡ Hàng Dự Án & Cơ Giới (8)**), đồng thời khi xem "Tất cả" phân chia rõ 2 khu vực **1.1A Hệ Container ISO (10 Họ)** và **1.1B Hàng Dự Án & Cơ Giới (8 Khối 3D)** y hệt Xưởng 3D!

## PHASE 4 — DỌN SẠCH 27 FILE CODE/ASSET CHẾT (~27 MB, 0 NƠI SỬ DỤNG)
Xóa đúng 27 file đã kiểm toán xác nhận 0 nơi import/tham chiếu:
1. Code JS chết: `src/ui/custom_cargo_composer.js` (219 dòng, không có nơi nào import).
2. 26 file mô hình container `.obj`/`.mtl` cũ ở `public/assets/models/` (~26.5 MB, đã thay thế hoàn toàn bởi 46 `.glb` chuẩn ISO v8 tại `public/models/containers/` — gồm cả file `container_reefer_40hc_thermoking.obj` mang tên hãng cũ):
   - `container_22g1_20ft.obj`, `Container_high.mtl`, `Container_Reefer_40HC_Real-v2.mtl`, `container_reefer_40hc_real_v2.obj`, `container_reefer_40hc_thermoking.obj`, `conts20ft.obj`, `reefer_40hc.obj`, `ISO_Containers_Realistic_HighDetail.mtl`, và 18 file `iso_*.obj`.
   - **GIỮ NGUYÊN** mọi file đang dùng (`bus.obj`, `container_20ft.glb`, `container_40ft.glb`, `crosby_shackle.glb`, `modulift_spreader.glb`, `sts_crane.glb`, `STS_Spreader_*.obj`, `STS_Spreader.mtl`).

## PHASE 5 — KIỂM THỬ TOÀN DIỆN (VITEST + ARCHITECTURE GATE + BUILD + PLAYWRIGHT CHROMIUM)
- Cập nhật & chạy Golden Tests (Flat Rack 20ft `0.400m` & giữ thớt đáy, bounce-back khi cấn hàng, Demo zero-rebuild X-Ray + DynamicSlopeWedge3D + framing + impact shake, phân loại 10 họ Tab 2 Cẩm nang).
- Chạy `npm run architecture:gate`, `npx vitest run`, `npm run build`, `npm run check:dist`, và Playwright Chromium E2E (`0` lỗi console).
