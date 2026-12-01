# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (ĐÃ HOÀN TẤT 4/4 BƯỚC & NGHIỆM THU 85/85 VITEST / 503 TESTS + PLAYWRIGHT E2E + VITE BUILD)
Tính năng: **SOLID CONTAINMENT, DUAL-BAR BASKET & GRAVITY-FALLING STUBS** — Chấm dứt hoàn toàn 4 lỗi vật lý trên 5 video kiểm thử: Flat Rack ↔ OOG đâm chéo chữ X / tụt đáy, Spreader/H-Beam rơi xuyên nóc hàng & quay chong chóng, Basket 2 thanh bị lơ lửng thanh 2 / Lifting Beam đứng đơ, và dây đứt màu đỏ treo lơ lửng giữa trời
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-150401122026 (test - solid-containment-dual-basket-stubs).zip`)
Người lập kế hoạch: Principal Engineer / CTO (CHƯA viết code ở lượt này)

---

## 1. CHẨN ĐOÁN 4 NGUYÊN NHÂN GỐC RỄ (ĐÃ XÁC MINH TRỰC TIẾP TRONG CODE)
1. **Flat Rack ↔ Kiện gỗ OOG đâm xuyên chéo chữ X & tụt đáy (`UnifiedPhysicsRuntime.js:83, 93, 214-226` & `RiggingCompoundColliders.js:22-72, 174-219`):**
   - `containers_iso.js:994-1002` lưu chính xác mặt sàn `oogMeta.deckTopY`, độ dày sàn `deckH`, đáy kiện `cargoBottomY` và tâm hình học `centerY = cargoBottomY + cH/2` trong hệ tọa độ địa phương của `cargoRootGroup`.
   - Nhưng `UnifiedPhysicsRuntime.js` chưa truyền `deckTopLocalY = oogMeta.deckTopY` vào `buildFlatRackColliders` (nên collider sàn đáy dùng mặc định `-H/2 + 0.42` lệch hẳn với mặt sàn thật → kiện gỗ OOG sinh ra đã **cắm lồng vào trong sàn** nên Rapier3D bắn tung thành chữ X hoặc đẩy tụt qua đáy!), đồng thời không bật lashing ban đầu khi `oogState.status === 'secured'`, và đồng bộ `oogGroup` ngược lại chưa dùng đúng tâm hình học `oogVisualCenter = (offsetX, centerY, offsetZ)` với nghịch đảo `cargoQuat`.
2. **Spreader / H-Beam rơi xuyên kiện hàng, H-Beam quay chong chóng & Basket 2 thanh bị lơ lửng thanh 2 (`UnifiedPhysicsRuntime.js:90-103, 201-212`, `hoist_contacts.js:829-859`, `DynamicRuptureHandler.js:66-92`):**
   - `UnifiedPhysicsRuntime.js` chỉ tạo đúng **1 thân cứng** `'spreader_beam'` từ `phy.beams[0]` và bỏ mặc hoàn toàn `phy.beams[1]` → với Basket Spreader 2 thanh, thanh thứ 2 không có thân cứng nên bay lơ lửng mãi mãi; ngoài ra không đọc `b.axis` (`'z'` cho thanh Basket) và `b.length` nên collider dầm bị sai hướng/quá mỏng dễ rơi xuyên vào nóc kiện gỗ.
   - Khi cắt cáp dưới trên H-Beam, `angularDamping` bị hạ xuống tận `0.08` kết hợp xung `beamShift = 2146 N·s` (có thành phần chéo XZ) và `beamCouple = 675 N·s` khiến H-Beam nhẹ 1.4 tấn quay tít 360° như chong chóng.
   - Với `Lifting Beam` kiểu móc trực tiếp (`direct_hook`), độ dài khớp trên `L0 ≈ 0.14 m` bị `UnifiedCableSync.js:91` kẹp lên `>= 0.25 m` hoặc không truyền phản ứng nghiêng khi cắt cáp dưới nên dầm đứng đơ ngang giữa trời.
3. **Đoạn cáp đứt màu đỏ treo lơ lửng giữa không trung (`draw_update.js:318-336`, `RigidInertialDynamics.js:185`, `UnifiedCableSync.js:154-170`):**
   - `UnifiedCableSync.js` chỉ chép duy nhất 1 điểm đầu mút `tipU/tipL` (và bỏ qua nếu `simCable.break` chưa khởi tạo vì `step_engine.js` đã return sớm), không truyền mảng các đốt rơi theo trọng lực `upperPoints / lowerPoints` từ `BrokenCableWhipSimulator` sang `draw_update.js`.
   - Tầng vẽ `draw_update.js:326-336` lại gọi `RIG.stepBrokenWhipPath` cũ (tự ngắt tại `age >= 1.25 s`) rồi nội suy sang `end` đóng băng giữa trời → dây đỏ lơ lửng giữa không trung!

---

## 2. RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`, kể cả `RapierBackend.js`).
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/` thuần SI (`m, kg, s, N`), không import DOM, React, Three.js.
- **Không phình file cũ:** `draw_update.js` (`866` dòng) chỉ thêm `<= 6` dòng đọc mảng `unifiedWhipUpperPts / unifiedWhipLowerPts`. Nếu `UnifiedPhysicsRuntime.js` hoặc `RiggingMultibodyBridge.js` chạm 240 dòng, tách helper gọn sang module mới `src/rigging/UnifiedOogAndBeamSync.js` (`< 140` dòng) để **mọi file sửa/mới đều `< 250` dòng**.
- Giữ xanh 100% toàn bộ **84 file Vitest (500 tests)** + Golden Tests mới + Playwright E2E + `architecture:gate` + `vite build` + `check:dist`.

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Giữ tương thích ngược 100% với tất cả bài test đơn-dầm cũ:** Trong `RiggingMultibodyBridge.buildRiggingChain`, khi chỉ có 1 dầm (`beam` hoặc `beams.length === 1`), ID thân cứng vẫn là `'spreader_beam'`; chỉ khi `beams.length >= 2` (Basket Spreader 2 thanh) mới tạo `'spreader_beam_0'`, `'spreader_beam_1'`.
2. **Chống quay chong chóng mà vẫn giữ nghiêng thật `4°–15°`:** Không sửa `[LOCK-01]` — dùng bộ kẹp mô-men cản xoay mềm theo từng substep bằng `addForceAtPoint` (cặp lực triệt tiêu `|angvel| > 2.5 rad/s` trên dầm) kết hợp `angularDamping = 0.45` khi cắt cáp dưới (`leg_*`) và giữ `0.06` khi cắt cáp trên (`upper_*`) để giữ nguyên 100% bài test rơi con lắc `taut_cable_and_pendulum_drop.test.js` và `rupture_no_pop_and_beam_twist.test.js`!

---

## 4. LỘ TRÌNH 4 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Chống Xuyên Đáy & Đâm Chéo Chữ X Flat Rack ↔ Kiện Gỗ OOG (`RiggingCompoundColliders.js`, `UnifiedOogAndBeamSync.js`, `UnifiedPhysicsRuntime.js`)
- **Mục tiêu:** Khớp mặt trên collider sàn đáy Flat Rack 1:1 với `oogMeta.deckTopY` (độ dày sàn `>= 0.35 m`, 2 vách đầu đỏ `>= 0.25 m`, `ccdEnabled: true` cho cả `cargo` & `oog_payload`), không bao giờ sinh kiện OOG xuyên sàn/vách, và sửa công thức đổi tọa độ `world → local` khi đẩy `oog_payload` về `flatRackOogCargo`.
- **Tạo mới:**
  - `src/rigging/UnifiedOogAndBeamSync.js` (`~135` dòng `< 250`, `@purpose: Trích xuất cấu hình đa dầm (kể cả Basket 2 thanh) và OOG Flat Rack chính xác từ Three.js, đồng bộ ngược world -> local cho flatRackOogCargo và mọi phy.beams[k] từ Rapier3D`):
    - `extractOogAndFlatRackConfig({ state, activeCargoVisual, L, W, H })`: đọc đúng `oogMeta.deckTopY`, `deckThickness = Math.max(0.35, oogMeta.deckH || 0.42)`, `wallThickness = 0.28`, `oogVisualCenter = { x: offsetX, y: centerY, z: offsetZ }`, `lashSecured`.
    - `syncOogVisualFromBridge({ bridge, cTf, cargoQuat, oogVisualCenter, activeCargoVisual })`: dùng đúng `invCargoQ = cargoQuat.clone().invert()`, `pCenter = oogVisualCenter.clone().applyQuaternion(oogWorldQ)`, `oWorld = oogWorldPos - pCenter` → `oogGroup.position = (oWorld - cargoWorldPos).applyQuaternion(invCargoQ)`, `oogGroup.quaternion = invCargoQ.multiply(oogWorldQ)`.
    - `extractBeamSpecsFromSim({ state, phy, L, W })` và `syncBeamsVisualFromBridge({ bridge, phy, spreaderRootGroup })` (sẵn sàng cho Bước 2).
- **Sửa:**
  - `src/core/physics-world/RiggingCompoundColliders.js` (giữ `< 230` dòng):
    - Trong `buildFlatRackColliders`: nhận `deckTopLocalY`, ép `deckH = Math.max(0.35, deckThickness)`, `wallT = Math.max(0.25, wallThickness)`, đặt `offset.y = resolvedDeckTop - deckH * 0.5` để mặt trên collider sàn khớp **từng milimét** với `deckTopLocalY`.
    - Trong `buildOogPayloadBodySpec`: tính `minCenterY = resolvedDeckTop + pH * 0.5 + 0.015`, kẹp `pL` & `clampedX` nằm gọn tuyệt đối giữa 2 vách đầu (`innerSpanX = cL - wallT * 2 - 0.12`), trả về `localCenter` không xuyên.
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 235` dòng): gọi `UnifiedOogAndBeamSync.js` thay cho đoạn inline cũ.
- **Kiểm tra xong:** `npx vitest run test/solid_stacking_and_gravity.test.js test/hybrid_handover_hoist.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Va Chạm Rắn Dầm Ngáng ↔ Kiện Hàng, Chống Xoay Chong Chóng H-Beam, Hỗ Trợ Basket 2 Thanh & Lifting Beam (`RiggingCompoundColliders.js`, `RiggingMultibodyBridge.js`, `UnifiedCableSync.js`, `DynamicRuptureHandler.js`)
- **Mục tiêu:**
  1. Dầm ngáng (Spreader / H-Beam / Lifting Beam / Basket 2 thanh) có collider đúng trục (`axis: 'x' | 'z'`) và độ dày tối thiểu `>= 0.36 m`, `ccdEnabled: true`, va chạm rắn 100% với `cargo`, `oog_payload` và `floor` (`y = 0`).
  2. Chống xoay chong chóng H-Beam: thêm bộ giới hạn tốc độ góc mềm `|angvel| <= 2.5 rad/s` trong `RiggingMultibodyBridge`, giữ `angularDamping >= 0.40` trên dầm khi cắt `leg_*` (và `0.06` khi cắt `upper_*`), điều chỉnh xung phản ứng H-Beam chỉ nghiêng tự nhiên `4°–15°` (không quay 360° quanh trục Y).
  3. Hỗ trợ đầy đủ **Basket Spreader 2 thanh (`phy.beams.length === 2`)**: tạo 2 thân cứng `spreader_beam_0` & `spreader_beam_1`, ánh xạ chính xác từng dây `c.a.body / c.b.body` sang đúng thanh `0` hoặc `1` trong `UnifiedCableSync.js`, đồng bộ cả 2 thanh về `phy.beams[0]` & `phy.beams[1]`.
  4. Sửa `Lifting Beam` (`direct_hook`): cho phép `restLengthM >= 0.08 m` và đảm bảo khi cắt cáp dưới, `spreader_beam` nghiêng tự do quanh móc thay vì đứng đơ ngang giữa trời.
- **Sửa:**
  - `src/core/physics-world/RiggingCompoundColliders.js`: hỗ trợ `axis: 'z'` (cho thanh Basket) và nâng kích thước tối thiểu mặt cắt dầm `>= 0.36 m`.
  - `src/core/physics-world/RiggingMultibodyBridge.js` (giữ `< 245` dòng): nhận `beams` (mảng 1 hoặc 2 thanh) song song với `beam` cũ, lưu `this.beamBodyIds`, bổ sung `_clampBeamAngularSpeed(maxRadPerSec = 2.5)` bằng cặp lực `addForceAtPoint` không đụng `[LOCK-01]`.
  - `src/rigging/UnifiedCableSync.js` (giữ `< 215` dòng): ánh xạ `end.body` theo đúng `phy.beams.indexOf(end.body)` (`spreader_beam` hoặc `spreader_beam_0/1`), hạ ngưỡng `restLengthM` xuống `0.08 m` cho `direct_hook`.
  - `src/rigging/DynamicRuptureHandler.js` (giữ `< 220` dòng): wake & hạ damping cho **mọi** thanh trong `bridge.beamBodyIds`; khi cắt `leg_*` dùng `angularDamping = 0.42` + xung H-Beam vừa đủ nghiêng `4°–15°` (bỏ thành phần gây xoáy trục Y) để `|angvel.y| < 2.5 rad/s`.
- **Kiểm tra xong:** `npx vitest run test/rupture_no_pop_and_beam_twist.test.js test/taut_cable_and_pendulum_drop.test.js test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Ép 100% Dây Đứt Màu Đỏ Rơi Chạm Sàn / Nóc Hàng Theo Trọng Lực (`DynamicRuptureHandler.js`, `UnifiedCableSync.js`, `draw_update.js`)
- **Mục tiêu:** Khi cắt/đứt bất kỳ cáp nào trong chế độ `dynamic_event`, cả 2 nửa dây đứt (`upperHalf`, `lowerHalf`) chạy trọng lực `g = -9.81 m/s²` liên tục mỗi khung hình, va chạm rắn với `cargo`, `oog_payload`, `spreader_beam*` và `floor` (`y = 0`) cho tới khi rũ thẳng xuống dưới điểm treo hoặc nằm hẳn lên nóc kiện/sàn — tuyệt đối không bao giờ treo lơ lửng giữa trời.
- **Sửa:**
  - `src/rigging/DynamicRuptureHandler.js`: đưa toàn bộ `cargo`, `oog_payload` và `bridge.beamBodyIds` vào `buildSolidObbs(bridge)` khi bước `BrokenCableWhipSimulator` mỗi khung hình; đảm bảo khi một sợi cáp đứt có đầu tự do, trọng lực `g = -9.81 m/s²` kéo đầu tự do rơi thẳng xuống liên tục (không bị tắt theo thời gian).
  - `src/rigging/UnifiedCableSync.js`: gắn trực tiếp `simCable.unifiedWhipUpperPts = whip.upperPoints` và `simCable.unifiedWhipLowerPts = whip.lowerPoints` lên `simCable` (đồng thời khởi tạo & cập nhật `simCable.break` gồm `tipU`, `tipL`, `age`, `settleU`, `settleL` để ma ní và telemetry đồng bộ).
  - `src/sim/rigging/draw_update.js` (**chỉ thêm 6 dòng `<= 25` dòng** trong nhánh `if (isBrokenStub)`): khi `unifiedCtrl` đang bật và `cable.unifiedWhipUpperPts` / `cable.unifiedWhipLowerPts` tồn tại (`length >= 2`), vẽ trực tiếp mảng tọa độ rơi trọng lực thật thay cho `RIG.stepBrokenWhipPath` bị ngắt ở `1.25 s`.
- **Kiểm tra xong:** `npx vitest run test/taut_cable_and_pendulum_drop.test.js test/hybrid_handover_hoist.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Golden Tests Khóa Chặt 4 Lỗi (`test/flatrack_oog_beam_containment.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/flatrack_oog_beam_containment.test.js` (**~195 dòng `< 250`**, `@purpose: Bộ 3 Golden Tests khóa chặt 4 lỗi kiểm thử thực tế: Flat Rack + OOG không xuyên đáy/đâm chéo chữ X, Spreader/H-Beam/Basket 2 thanh không rơi xuyên nóc hàng & không quay chong chóng (|angvel.y| < 3 rad/s), và dây đứt màu đỏ rơi thật theo trọng lực xuống dưới điểm treo/sàn`):
    1. **Test 1 — Flat Rack + OOG không xuyên đáy / không đâm chéo:** Nâng Flat Rack + OOG 12 tấn lên 3 m (khớp `deckTopLocalY`), cắt 2 cáp một bên cho nghiêng & rơi → xác nhận tại **mọi khung hình**, `localOogBottomY >= deckTopLocalY - 0.05` (khi còn trên sàn) và `oogBottomWorldY >= -0.05` (không bao giờ tụt xuyên sàn đáy Flat Rack hay sàn `y = 0`).
    2. **Test 2 — Spreader / H-Beam / Basket 2 thanh không rơi xuyên kiện & không quay chong chóng:**
       - (a) Cắt hết cáp trên → Spreader rơi xuống dừng vững trên nóc kiện (`spreaderBottomY >= cargoTopY - 0.05`).
       - (b) Cắt 1 cáp dưới trên H-Beam → H-Beam nghiêng thực tế (`3° <= maxBeamTiltDeg <= 22°`) và `max(|angvel.y|) < 3.0 rad/s` (hết quay chong chóng!).
       - (c) Dựng Basket Spreader 2 thanh (`beams.length === 2`) → cắt cáp trên → **CẢ 2 thanh** `spreader_beam_0` & `spreader_beam_1` đều rơi thật theo trọng lực xuống nóc kiện/sàn (không thanh nào lơ lửng!).
    3. **Test 3 — Dây đứt rơi thật theo trọng lực:** Cắt cáp ở độ cao 8 m → chạy 90 khung hình → xác nhận đầu tự do nửa trên rũ thẳng xuống dưới điểm treo (`upperTip.y < anchorA.y - 0.5 * halfLen`) và nửa dưới rơi sát xuống kiện/sàn (`lowerTip.y < anchorB.y + 0.15` hoặc `<= cargoTopY + 0.25`), không lơ lửng ngang giữa trời.
- **Nghiệm thu toàn bộ:**
  - `npx vitest run` (**85/85 file / 503+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
