# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (ĐÃ HOÀN TẤT 4/4 BƯỚC & NGHIỆM THU 87/87 VITEST / 509 TESTS + PLAYWRIGHT E2E + VITE BUILD)
Tính năng: **STS ZERO-CLIPPING CONTAINMENT, ZERO-WOBBLE HOISTING & BROMMA/ZPMC INDUSTRIAL REALISM** — Xử lý dứt điểm 4 lỗi từ video 93 giây trên Ngáng STS Container Spreader: chặn 100% hạ xuyên vào trong lòng Container (`01:05–01:20`), xóa sạch nghiêng lắc `2.4°–2.6°` khi Kéo/Hạ thẳng đứng (`00:05–00:37`), chống 4 cáp chùng bẻ khúc/xuyên mép container (`00:42–01:02`), và nâng cấp thiết kế 3D 4 cụm puly Headblock + màu sắc Bromma/ZPMC chuẩn cảng
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-154901122026 (test - sts-zero-clipping-bromma-realism).zip`)
Người lập kế hoạch: Principal Engineer / CTO (CHƯA viết code ở lượt này)

---

## 1. CHẨN ĐOÁN 4 NGUYÊN NHÂN GỐC RỄ (ĐÃ XÁC MINH TRỰC TIẾP TRONG CODE)
1. **STS Spreader hạ xuyên hơn nửa thân vào trong lòng Container (`beams_seed.js:2762-2777`):**
   - Trong `beams_seed.js:2766`, cờ `stsBusy` bật `true` ngay khi `phy.hoistSpeed < -0.01` (lúc bấm **Hạ**!) → làm bộ giải **tắt luôn `depenetrateBeamFromCargo(b)`** trong suốt lúc hạ tời! Khi container đã chạm đất mà người dùng bấm Hạ tiếp, khung STS lao thẳng xuyên qua nóc vào giữa lòng container mà không có tường chắn cứng ở cả `normal_hoist` lẫn `dynamic_event`.
2. **Nghiêng `2.4°–2.6°` & giật lắc khi Kéo/Hạ thẳng đứng (`hoist_contacts.js:659-660`, `beams_seed.js:1687-1725`):**
   - Ở chế độ `cable`, khung STS dài 12 m trong pha `normal_hoist` chỉ được treo bằng 2 cáp trên trục `z = 0` và chịu sai số lặp XPBD gây nghiêng lắc `2.4°–2.6°` dù `CoG = 0`; ở chế độ `direct`, `enforceStsDirectTwistlockCouple` chỉ kéo mềm sau khi XPBD đã làm lệch tư thế.
3. **Cáp 4 nhánh chùng bẻ khúc & xuyên vỏ Container (`SlackCatenaryArc.js:106-117`, `draw_update.js:343-348`):**
   - Với 4 sợi cáp dưới gần thẳng đứng ở 4 góc container, vector đẩy ngang `sideAxis` trong `SlackCatenaryArc.js` mặc định sang `(1, 0, 0)` (đẩy 2 nhánh vào **bên trong** vỏ container!) rồi mới bị ép bật ngược ra ngoài → tạo vết gãy khúc và cắt lẹm vào mép container.
4. **8 sợi cáp tời chụm 1 bó ở giữa & Thiết kế STS chưa chuẩn Bromma/ZPMC (`specialty_meshes.js:1545-1574`, `StsSpreaderRealism.js:118`):**
   - `STS_HB_VIS_LOCALS` đặt cả 8 sợi trong vùng hẹp `±0.42 m`, rồi `StsSpreaderRealism.js:118` còn nhân tiếp **`* 0.35`** khiến 8 sợi cáp tời chụm sát thành 1 bó ở giữa thay vì tách thành **4 cụm puly đôi ở 4 góc Headblock** đi thẳng đứng lên Trolley; thân khung thiếu phân mảng màu chuẩn Bromma/ZPMC (vàng nhám `#D99B16` + thanh ống lồng xám than chì `#2B3038` + vạch cảnh báo đen-vàng + 4 cụm Twistlock & 4 cánh Flipper cam/vàng gọn gàng).

---

## 2. RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`, kể cả `RapierBackend.js`).
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/` thuần SI (`m, kg, s, N`), không DOM/Three.js.
- **Không nhồi code vào file cũ lớn:** **KHÔNG sửa** `beams_seed.js` và `hoist_contacts.js`; chỉ gắn hook mỏng (`<= 6` dòng) ở `step_engine.js`, `draw_update.js`, và `specialty_meshes.js`.
- **Mọi file mới/sửa `< 250` dòng** (có `// @purpose: ...`). Giữ xanh 100% toàn bộ **86 file Vitest (506 tests)** + Golden Tests mới + Playwright E2E + `architecture:gate` + `vite build` + `check:dist`.

---

## 3. LỘ TRÌNH 4 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Chặn Tuyệt Đối STS Spreader Xuyên Nóc Container Ở Mọi Chế Độ (`StsUnifiedPhysicsAdapter.js`, `UnifiedPhysicsRuntime.js`, `step_engine.js`)
- **Mục tiêu:** Bảo đảm ở cả `normal_hoist` lẫn `dynamic_event`, chế độ `direct` lẫn `cable`, dù người dùng bấm **Hạ** quá thấp (`hookTarget.y = 0.5 m`), đáy khung STS Spreader **tuyệt đối không bao giờ thấp hơn mặt nóc container** (`spreaderBottomY >= cargoRoofY`, khe hở xuyên = `0.000 m`), đứng cứng trên nóc container và không đâm xuyên xuống lòng container.
- **Sửa:**
  - `src/rigging/StsUnifiedPhysicsAdapter.js` (giữ `< 195` dòng):
    - Thêm `enforceStsRoofContainment({ state, phy, cargoRoofY = null, stsHalfH = 0.34 })`:
      - Tính chính xác `roofY = cargoRoofY ?? ((phy.cargoPos?.y || 0) + (state.H || 2.591) * 0.5)` và `minBeamCenterY = roofY + stsHalfH`.
      - Nếu chưa có cáp nào đứt trên STS (hoặc khi hạ tời chạm nóc): kẹp cứng `b.x.y = Math.max(b.x.y, minBeamCenterY)`, triệt tiêu vận tốc đi xuống `if (b.v && b.v.y < 0) b.v.y = 0`, đánh dấu `b.isRestingOnCargo = true`, đồng thời cập nhật `b.group.position.y` khớp `b.x.y` (ngáng đậu cứng trên nóc container, chỉ cáp tời phía trên chùng lại).
    - Trong `adjustStsNonPenetratingPose` & `registerStsLinksAndTwistlocks`: đảm bảo mọi thân cứng STS trong Rapier3D dùng `stsHalfH >= 0.34` khớp khít `endBeamBottomY = -0.34` để va chạm rắn 0 mm xuyên trong `dynamic_event`.
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 215` dòng): sau `syncBeamsVisualFromBridge`, gọi `enforceStsRoofContainment({ state, phy })` khi là STS chưa đứt toàn bộ để khóa kép chống xuyên cả trong `dynamic_event`.
  - `src/sim/physics/step_engine.js` (**hook mỏng `<= 5` dòng** sau `runXpbdFrame(frameDt)`): gọi `RIG.enforceStsRoofContainment` + `RIG.stabilizeStsVerticalHoist` (xuất qua `src/rigging/index.js`) khi `state.beamType === 'container_spreader'`.
- **Kiểm tra xong:** `npx vitest run test/sts_basket_bridle_realism.test.js test/hybrid_handover_hoist.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Triệt Tiêu 100% Rung Lắc `2.5°` Khi Kéo/Hạ STS & Chống Cáp 4 Nhánh Chùng Xuyên Vỏ Container (`StsUnifiedPhysicsAdapter.js`, `SlackCatenaryArc.js`, `draw_update.js`)
- **Mục tiêu:**
  1. Ở cả `direct` lẫn `cable` khi Kéo/Hạ thẳng đứng bình thường (chưa đứt cáp, `|cogX| < 0.05 && |cogZ| < 0.05`), container và khung STS giữ **thẳng tuyệt đối `< 0.2°`** (xóa sạch nghiêng `2.4°–2.6°` và giật lắc).
  2. Khi hạ STS làm chùng 4 sợi cáp dưới ở chế độ `cable`, mọi điểm trung gian của đường cong cáp chùng đều cong **hướng ra ngoài** thành container và nằm tuyệt đối ngoài hộp bao container (`|x| >= halfL + 0.03` hoặc `|z| >= halfW + 0.03` hoặc `y >= cargoRoofY + 0.02`), **0 điểm xuyên vỏ container**, không bẻ khúc gãy góc.
- **Sửa:**
  - `src/rigging/StsUnifiedPhysicsAdapter.js`:
    - Thêm `stabilizeStsVerticalHoist({ state, phy })`: khi là STS, không có cáp đứt và CoG cân bằng (`|cogX| < 0.05 && |cogZ| < 0.05`), giữ thuần góc xoay ngang `yaw` cho cả `phy.cargoQuat` và `phy.beams[0].q`, triệt tiêu `omega.x / omega.z` để độ nghiêng giữ `< 0.1°` suốt quá trình Kéo/Hạ thẳng đứng.
  - `src/rigging/SlackCatenaryArc.js` (giữ `< 215` dòng):
    - Thêm hàm thuần `pushPointsOutsideCargoBox(pts, cargoCenter, cargoQuat, { hx, hy, hz, pad = 0.03 })` đẩy mượt mọi điểm trung gian ra mặt gần nhất bên ngoài hộp bao container (kể cả khi container xoay yaw bất kỳ) với ưu tiên vồng ra ngoài theo hướng bán kính góc `radialOut` (không bao giờ đẩy vào giữa nóc/lòng container!).
    - Nâng cấp `solveArcConservedSlackCurve(..., { outwardOrigin = null, cargoBox = null })`: khi có `outwardOrigin` (tâm container), chọn trục vồng `sideAxis` hướng **ra phía ngoài** container thay vì mặc định `(1, 0, 0)`, rồi áp `pushPointsOutsideCargoBox` trước và sau PBD để giữ tổng cung dây `L0` mượt mà không bẻ khúc và `0` điểm xuyên vỏ.
  - `src/rigging/TwoWayCableCoupler.js` (giữ `<= 249` dòng): truyền `outwardOrigin` (`cargo` position) khi gọi `solveArcConservedSlackCurve`.
  - `src/sim/rigging/draw_update.js` (**hook mỏng `<= 5` dòng** trước `resampleSlingPath`): khi cáp `leg` đang chùng trên `container_spreader`, áp `RIG.pushPointsOutsideCargoBox(rawPts, phy.cargoPos, phy.cargoQuat, { hx: state.L * 0.5, hy: state.H * 0.5, hz: state.W * 0.5, pad: 0.03 })` để 100% điểm vẽ nằm ngoài hộp bao container.
- **Kiểm tra xong:** `npx vitest run test/arc_length_invariance.test.js test/sts_basket_bridle_realism.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Nâng Cấp Thiết Kế 3D & Màu Sắc STS Spreader Chuẩn Cảng Quốc Tế Bromma / ZPMC (`src/rigging/StsBrommaVisualBuilder.js`, `StsSpreaderRealism.js`, `specialty_meshes.js`)
- **Tạo mới:**
  - `src/rigging/StsBrommaVisualBuilder.js` (`~165` dòng `< 250`, `@purpose: Dựng cụm Headblock 4 cụm puly đôi chuẩn Bromma/ZPMC (tách 8 cáp tời thành 4 cặp song song thẳng đứng) và nâng cấp màu sắc/chi tiết cơ khí STS Spreader (thân vàng nhám #D99B16, thanh ống lồng xám thép #2B3038, vạch cảnh báo đen-vàng, 4 cụm Twistlock & 4 cánh Flipper cam/vàng thủy lực)`):
    - `BROMMA_SHEAVE_LOCALS`: 8 điểm neo tách rõ thành **4 cụm puly đôi ở 4 góc Headblock** (`(±1.15 ± 0.07, 0.48, ±0.82)`) rộng chuẩn cảng quốc tế (hết chụm 1 bó ở giữa!).
    - `buildBrommaHeadblockVisual(THREE)`: dựng khung Headblock thép xám than chì (`#2B3038`) rộng `2.55 × 0.34 × 1.85 m` kèm **4 cụm bánh puly đôi bằng thép** (8 bánh xe puly có gờ rãnh) + 8 sợi cáp tời đứng màu thép tối.
    - `applyBrommaStsChassisFinish(THREE, rootGroup, { outerL, outerW, halfX, halfZ, isTwin })`:
      - Thân chính (Main Frame): sơn vàng công nghiệp nhám chuẩn Bromma/ZPMC (`#D99B16`, roughness `0.48`, metalness `0.28`).
      - Thanh trượt ống lồng (Telescopic Beams): màu xám thép/đen than chì (`#2B3038`, roughness `0.42`, metalness `0.65`) kèm **vạch sọc cảnh báo đen-vàng (`CanvasTexture`)** ở 2 đầu End-Beam.
      - 4 cụm Twistlock góc sắc nét (thép tối màu `#1E242B` + chốt khóa) và 4 cánh dẫn hướng Flipper gọn gàng đúng tỷ lệ thực tế màu cam/vàng cảnh báo (`#F59E0B`) có xi-lanh thủy lực nhỏ (thay thế hoàn toàn cánh đỏ chói dựng ngược thô).
- **Sửa:**
  - `src/rigging/StsSpreaderRealism.js` (giữ `< 190` dòng): trong `syncStsHeadblockHoistRopes`, bỏ hệ số bóp **`* 0.35`** — giữ nguyên tọa độ `(loc[0], -0.14, loc[2])` trên `vis.block` để **8 sợi cáp tời chia đúng 4 cặp song song thẳng đứng** nối từ 4 cụm puly trên thân STS thẳng lên 4 cụm puly trên Headblock/Trolley!
  - `src/rigging/index.js`: export thêm `enforceStsRoofContainment`, `stabilizeStsVerticalHoist`, `pushPointsOutsideCargoBox`, `BROMMA_SHEAVE_LOCALS`, `buildBrommaHeadblockVisual`, `applyBrommaStsChassisFinish`.
  - `src/sim/cargo/specialty_meshes.js` (**chỉ 2 hook mỏng tổng `<= 8` dòng**): gọi `RIG.buildBrommaHeadblockVisual(THREE)` trong `ensureStsHeadblockVisual`, dùng `RIG.BROMMA_SHEAVE_LOCALS` trong `updateStsHeadblockVisual`, và gọi `RIG.applyBrommaStsChassisFinish(...)` sau khi lắp khung `container_spreader`.
- **Kiểm tra xong:** `npx vitest run test/rigging.test.js test/graphics.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Bộ 3 Golden Tests Khóa Chặt STS Zero-Clipping & Realism (`test/sts_zero_clipping_and_realism.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/sts_zero_clipping_and_realism.test.js` (**~195 dòng `< 250`**, `@purpose: Bộ 3 Golden Tests khóa chặt STS Spreader: hạ quá thấp y=0.5m ở cả direct & cable không bao giờ xuyên nóc container (spreaderBottomY >= cargoRoofY - 0.005), Kéo/Hạ 180 khung giữ thẳng < 0.3° không giật lắc, và 4 sợi cáp dưới chùng ở chế độ cable có 0 điểm xuyên vào vỏ container + kiểm chứng 4 cụm puly Bromma 8 cáp đứng song song`):
    1. **Test 1 — Hạ STS Spreader quá thấp (`y = 0.5 m`) ở cả `cable` & `direct`:** Đặt container 40ft trên sàn `y = 0`, hạ móc xuống sát đất `y = 0.5 m` → chạy 120 khung hình ở cả `normal_hoist` (enforceStsRoofContainment) lẫn `dynamic_event` (Rapier3D) → xác nhận tại **100% khung hình**: `spreaderBottomY >= cargoRoofY - 0.005` (`0.000 m` xuyên vào lòng container!).
    2. **Test 2 — Kéo lên 4 m & Hạ xuống 0 m thẳng đứng STS (`direct` & `cable`):** Chạy 180 khung hình Kéo lên 4 m rồi Hạ xuống 0 m → xác nhận độ nghiêng của cả container lẫn khung STS **`< 0.3°`** (xóa sạch nghiêng `2.4°–2.6°` & giật lắc!).
    3. **Test 3 — Cáp 4 nhánh chùng không xuyên vỏ container & 4 cụm puly Headblock tách chuẩn:** Hạ STS sát nóc container ở chế độ `cable` → giải đường cong chùng cho cả 4 nhánh `leg_0..3` bằng `solveArcConservedSlackCurve(..., { outwardOrigin, cargoBox })` → kiểm tra **tất cả các điểm nội suy của 4 sợi cáp** đều nằm ngoài hộp bao container (`0` điểm xuyên vào trong), đồng thời kiểm tra 8 sợi cáp Headblock Bromma tách đúng 4 cụm góc (`x = ±1.15 m`, `z = ±0.82 m`, song song thẳng đứng).
- **Nghiệm thu toàn bộ:**
  - `npx vitest run` (**87/87 file / 509+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
