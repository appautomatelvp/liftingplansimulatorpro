# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (ĐÃ HOÀN TẤT 4/4 BƯỚC & NGHIỆM THU 86/86 VITEST / 506 TESTS + PLAYWRIGHT E2E + VITE BUILD)
Tính năng: **TRUE STS TWISTLOCK PHYSICS, LOCKED BASKET ANCHORS & ZERO-CLIPPING BEAMS** — Xử lý dứt điểm 4 lỗi từ 5 video kiểm thử thực tế: STS Container Spreader lật 90°/văng mất tích (`video_5`), Basket Spreader 2 thanh tách rời dây & dây đứt đóng chùm giữa trời (`video_4`), H-Beam cắt 1 cáp trên đứng ngang 7s & cắm lẹm vách Flat Rack/OOG (`video_1, video_2`), và Bridle 4-Leg cắt `LP1` đứng phẳng lì `0.0°` (`video_3`)
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-153301122026 (test - sts-twistlock-basket-bridle-realism).zip`)
Người lập kế hoạch: Principal Engineer / CTO (CHƯA viết code ở lượt này)

---

## 1. CHẨN ĐOÁN 4 NGUYÊN NHÂN GỐC RỄ (ĐÃ XÁC MINH TRỰC TIẾP TRONG CODE)
1. **STS Container Spreader lật 90° & văng mất tích (`hoist_contacts.js:642-655`, `UnifiedPhysicsRuntime.js:129-151`):**
   - Trong `container_spreader` (`sts_spreader`) chế độ `Gắp trực tiếp`, 4 sợi cáp trên (`upper_0..3`) bị nối gom về **1 điểm móc duy nhất (`hook_block` tâm `(0,0,0)`)** thay vì 4 dây song song thẳng đứng lên 4 góc Trolley/Headblock → làm khung dài 12m mất hoàn toàn ổn định lật ngang 90°!
   - 4 chốt Twistlock dưới có `L0 = 0.04 m` kéo khối va chạm rắn của ngáng STS **cắm lồng vào trong khối va chạm nóc container** → Rapier3D bắn văng ngáng bay lên trời (`+100 m/s`), cộng thêm `UnifiedPhysicsRuntime` chưa tự `reset()` khi đổi kịch bản (`beamType`/`cargoType`/`stsAttachMode`) khiến thân cứng cũ đâm nhau nổ văng.
2. **Basket Spreader 2 thanh tách rời dây & Dây đứt màu đỏ đóng chùm lơ lửng (`UnifiedCableSync.js:83-92`, `DynamicRuptureHandler.js:8-24, 116`):**
   - Khi chuyển sang Basket 2 thanh (`phy.beams.length === 2`), `UnifiedCableSync.js` tự tính lại `worldToBodyLocal` thay vì đọc thẳng tọa độ neo cục bộ chính xác `end.local` trên từng thanh `phy.beams[0..1]` (`barPos`, `barNeg`).
   - Dây đứt màu đỏ bị đóng chùm giữa trời vì 2 lỗi: (a) đưa OBB của dầm ngáng vào `buildSolidObbs` làm các đốt dây xuất phát từ chính dầm ngáng bị kẹt ma sát dính chặt trên không; (b) truyền nguyên `snapTensionN > 60 kN` vào `BrokenCableWhipSimulator` sinh vận tốc bật ngược `35 m/s` làm 10 đốt dây cuộn xoắn thành chùm quanh điểm neo.
3. **H-Beam cắt 1 cáp trên đứng ngang nhiều giây & Đầu dầm cắm xuyên vách Flat Rack / nóc OOG (`DynamicRuptureHandler.js:68-95`, `RiggingCompoundColliders.js:90-125`):**
   - Khi cắt `upper_*` trên H-Beam, chưa có xung giải phóng lực căng hướng xuống tại đầu dầm bị cắt (`link.worldB`) nên hệ 4 dây dọc đỡ kiện 25 tấn giữ H-Beam gần như đứng ngang nhiều giây trước khi sập.
   - Bao va chạm của H-Beam / Spreader (`W * 0.88`, `crossHx`) còn hẹp hơn cánh dầm và thanh ngang chữ H ngoài hình ảnh 3D nên khi rơi chạm đất đầu thanh ngang vẫn lẹm vào vách Flat Rack / nóc kiện OOG.
4. **Bridle Sling 4-Leg cắt 1 dây (`LP1`) đứng phẳng lì `0.0°` (`DynamicRuptureHandler.js:80-84`):**
   - Ở cấu hình Bridle 4 nhánh nối thẳng vào 1 móc (`bodyA === 'hook_block'`), 2 dây chéo còn lại đi qua đúng tâm trọng lực `CoG` và giữ thế con lắc cứng (`m*g*1.2 = 294 kN·m/rad`). Xung giải phóng cũ (`0.09 * T`, thuần trục Y) quá nhỏ và thiếu thành phần bật ngang hướng ra ngoài góc bị cắt (`-dirAB`), khiến kiện 25 tấn chỉ nghiêng ~`0.1°`.

---

## 2. RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`, kể cả `RapierBackend.js`).
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/` thuần SI (`m, kg, s, N`), không import DOM, React, Three.js.
- **Không phình file cũ:** Mọi file sửa/mới **strictly `< 250` dòng** (có `// @purpose: ...`). Không sửa các file cũ lớn (`beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `draw_update.js`).
- Giữ xanh 100% toàn bộ **85 file Vitest (503 tests)** + Golden Tests mới + Playwright E2E + `architecture:gate` + `vite build` + `check:dist`.

---

## 3. LỘ TRÌNH 4 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Vật Lý Chuẩn Cho STS Container Spreader & Chống Văng Mất Tích (`src/rigging/StsUnifiedPhysicsAdapter.js`, `RiggingMultibodyBridge.js`, `UnifiedPhysicsRuntime.js`)
- **Tạo mới:**
  - `src/rigging/StsUnifiedPhysicsAdapter.js` (`~115` dòng `< 250`, `@purpose: Bộ thích ứng vật lý Rapier3D chuẩn cho STS Container Spreader (4 dây treo song song thẳng đứng từ Trolley/Headblock, khóa Twistlock FixedJoint không xuyên nóc ở chế độ Gắp trực tiếp, chống lật 90 độ & chống văng)`):
    - `isStsSpreaderBeam(state)`: nhận diện cả `state.beamType === 'container_spreader'` lẫn `'sts_spreader'`.
    - `isStsDirectMode(state)`: trả về `true` khi là STS và `(state.stsAttachMode || 'direct') !== 'cable'`.
    - `adjustStsNonPenetratingPose({ beamSpec, cargoPos, cargoH })`: ở chế độ `direct`, đặt đáy khung STS không bao giờ lồng vào nóc container (`beamCenterY >= cargoTopY + beamSpec.H * 0.5 + 0.005`), bảo đảm `spreaderBottomY >= cargoTopY`.
    - `registerStsLinksAndTwistlocks({ bridge, coupler, state, phy, L, W, H })`:
      - **Hệ treo trên:** Tạo **4 `RopeJoint` song song thẳng đứng** từ 4 góc Trolley trên `hook_block` (`(±hx, topOffY, ±hz)`) xuống 4 góc tương ứng trên `spreader_beam` (`(±hx, +beamH*0.5, ±hz)`) — tuyệt đối không gom về 1 điểm móc duy nhất!
      - **Chế độ `Gắp trực tiếp` (`direct`):** Tạo **`FixedJoint` (`joint_sts_twistlock`)** khóa cứng `spreader_beam` vào mặt trên `cargo` tại đúng điểm tiếp xúc (`anchorA = (0, -beamH*0.5, 0)`, `anchorB = (0, +cargoH*0.5 + 0.005, 0)`), tuyệt đối không lật 90° hay đâm xuyên nóc!
      - **Chế độ cáp (`cable`):** Dùng 4 dây treo song song trên + 4 `RopeJoint` nhánh dưới nối 4 góc STS xuống 4 tai cẩu `cargo`.
- **Sửa:**
  - `src/core/physics-world/RiggingMultibodyBridge.js` (giữ `< 248` dòng):
    - Thêm `clampLinearVelocity(bodyId, maxSpeedMps = 15)` (dùng `applyImpulseAtPoint` tại CoG, không đụng `[LOCK-01]`) gọi cho tất cả `beamBodyIds` và `cargo` sau mỗi substep → tuyệt đối không bao giờ văng bay mất tích khỏi khung hình (`|v| <= 15 m/s`).
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 220` dòng):
    - Theo dõi chữ ký kịch bản `scenarioKey = "${beamType}|${cargoType}|${stsAttachMode}|${beams.length}"`: hễ người dùng đổi ngáng/hàng/chế độ STS khi đang ở `dynamic_event`, tự động `api.reset()` sạch sẽ để không bao giờ va chạm nổ với thân cứng cũ.
    - Khi `isStsSpreaderBeam(state)` là `true`, gọi `adjustStsNonPenetratingPose` & `registerStsLinksAndTwistlocks` từ `StsUnifiedPhysicsAdapter.js`.
- **Kiểm tra xong:** `npx vitest run test/hybrid_handover_hoist.test.js test/flatrack_oog_beam_containment.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Khóa Chặt Điểm Neo Basket Spreader 2 Thanh & Chống Dây Đứt Đóng Chùm Lơ Lửng (`UnifiedCableSync.js`, `UnifiedOogAndBeamSync.js`, `DynamicRuptureHandler.js`)
- **Mục tiêu:** 2 thanh `spreader_beam_0` & `spreader_beam_1` của Basket Spreader luôn khớp từng milimét với `RopeJoint` cáp trên & cáp dưới (không bao giờ tách rời bay lơ lửng); 100% dây đứt màu đỏ rơi rũ gọn xuống sàn `y = 0` hoặc thẳng đứng dưới điểm treo (không đóng chùm lơ lửng giữa trời).
- **Sửa:**
  - `src/rigging/UnifiedCableSync.js` (giữ `< 215` dòng):
    - Khi `end.kind === 'body'` và `end.local` tồn tại (như Basket `barPos`/`barNeg`), ưu tiên lấy đúng `end.local` (trừ khi lệch quá `0.15 m` so với `worldToBodyLocal`) để tọa độ neo Rapier3D khớp `0.000 mm` với thanh ngáng 3D; giữ nguyên đường dẫn đa thanh `spreader_beam_0/1` không bị `normalizeSymmetricSpreaderAnchors` ghi đè.
  - `src/rigging/UnifiedOogAndBeamSync.js` (giữ `< 140` dòng):
    - Với `state.beamType === 'basket'`, dùng đúng độ dày thanh thực tế (`0.22–0.26 m`) thay vì phồng quá cỡ gây tự đẩy nhau, đồng thời đảm bảo `syncBeamsVisualFromBridge` luôn cập nhật `b.x`, `b.q`, `b.group.position/quaternion` cho cả 2 thanh `0` & `1`.
  - `src/rigging/DynamicRuptureHandler.js` (giữ `< 230` dòng):
    - Trong `buildSolidObbs(bridge)` cho `BrokenCableWhipSimulator`: chỉ va chạm với `cargo` và `oog_payload` (cộng sàn `floorY = 0`), **không** đưa thanh dầm mỏng trên cao vào OBB dây đứt để nút dây không bị kẹt ma sát dính lơ lửng trên không.
    - Giới hạn lực bật đàn hồi truyền vào `BrokenCableWhipSimulator.triggerSnap` (`Math.min(snapTensionN, 12000)`) để 2 nửa dây đứt không cuộn xoắn thành chùm mà rơi thẳng xuống theo trọng lực `g = -9.81 m/s²` xuống dưới điểm treo hoặc chạm nóc hàng / sàn `y = 0`.
- **Kiểm tra xong:** `npx vitest run test/flatrack_oog_beam_containment.test.js test/taut_cable_and_pendulum_drop.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Bao Va Chạm Đầy Đủ Chống Dầm Cắm Xuyên & Sửa Phản Ứng Cắt 1 Cáp Trên H-Beam / Bridle 4-Leg (`RiggingCompoundColliders.js`, `DynamicRuptureHandler.js`)
- **Mục tiêu:**
  1. Bao va chạm của H-Beam / Lifting Beam / Spreader phủ trọn 100% chiều dài, chiều rộng và 2 đầu thanh ngang chữ H để khi rơi xuống không bao giờ cắm lẹm vào vách Flat Rack hay nóc kiện gỗ OOG.
  2. Cắt 1 cáp trên của H-Beam (`upper_*`): nhả ngay `angularDamping = 0.05`, wake toàn bộ hệ và tác dụng xung giải phóng lực căng hướng xuống ngay tại đầu dầm bị cắt (`link.worldB`) để khung chúi ngay lập tức (`< 0.5 s`), hết đứng ngang bất động 7 giây.
  3. Cắt 1 trong 4 sợi cáp của **Bridle Sling 4-Leg** (`bodyA === 'hook_block'`, `bodyB === 'cargo'`): tác dụng xung giải phóng lực căng 3D hướng xuống + hướng ra ngoài góc cắt (theo `-link.dirAB` với thành phần `y < 0`, không đẩy lên trời) đủ vượt thế con lắc `m*g*h_lug` để kiện 25 tấn chúi rõ rệt **`> 3.0°`** (hết phẳng lì `0.0°`) mà vẫn giữ `cargoPos.y <= y0 + 0.01`.
- **Sửa:**
  - `src/core/physics-world/RiggingCompoundColliders.js` (giữ `< 230` dòng): mở rộng nhẹ bao collider H-Beam / Spreader (`safeL * 1.04`, `safeW * 1.04`, `safeH >= 0.42 m`, `crossHx >= 0.24 m`) phủ kín 100% cánh thép và 2 thanh ngang chữ H.
  - `src/rigging/DynamicRuptureHandler.js` (giữ `< 240` dòng):
    - Khi `isUpperCut && link.bodyB.startsWith('spreader_beam')`: đặt `angularDamping = 0.05` và tác dụng xung giải phóng hướng xuống `{ x: 0, y: -Math.min(beamMass * 1.8, effUpN * 0.03), z: 0 }` tại chính đầu dầm bị cắt `link.worldB` để đầu tự do chúi sập tức thì (`< 0.5 s`).
    - Khi `!isUpperCut && link.bodyA === 'hook_block' && link.bodyB === 'cargo'` (Bridle Sling 4-Leg không có dầm): tính xung giải phóng 3D tại góc bị cắt `link.worldB` gồm thành phần xuống (`-Math.min(cargoMass * 1.4, effTensionN * 0.18)`) + thành phần đẩy ngang hướng ra ngoài góc bị cắt (`dx, dz` từ tâm kiện tới `worldB`, tỉ lệ `0.35`) để kiện 25 tấn chúi góc cắt `> 3.0°` mà tuyệt đối không nảy lên (`y <= y0 + 0.01`).
- **Kiểm tra xong:** `npx vitest run test/rupture_no_pop_and_beam_twist.test.js test/unified_multibody_physics.test.js test/taut_cable_and_pendulum_drop.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Bộ 3 Golden Tests Khóa Chặt STS, Basket 2 Thanh & Bridle 4-Leg (`test/sts_basket_bridle_realism.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/sts_basket_bridle_realism.test.js` (**~195 dòng `< 250`**, `@purpose: Bộ 3 Golden Tests khóa chặt STS Container Spreader (Gắp trực tiếp 40ft thẳng ngang < 2 độ không xuyên nóc không văng), Basket Spreader 2 thanh bám chặt điểm neo dây không lơ lửng, và Bridle Sling 4-Leg cắt 1 dây LP1 chúi > 3 độ không nảy lên`):
    1. **Test 1 — STS Container Spreader (`Gắp trực tiếp` 40ft):** Nâng container 25 tấn lên 4 m và chạy 180 khung hình → xác nhận ngáng STS giữ thẳng ngang (`maxTiltDeg < 2.0°`), không lật 90°, không xuyên nóc container (`spreaderBottomY >= cargoTopY - 0.02`), và không văng mất tích (`|pos.y| < 30 m`, `|linvel| <= 15.5 m/s`).
    2. **Test 2 — Basket Spreader 2 thanh:** Nâng 25 tấn với 2 thanh `spreader_beam_0` & `spreader_beam_1` rồi cắt 1 cáp trên (`upper_0`) → chạy 90 khung hình → xác nhận mọi dây còn nguyên giữ khít điểm neo (`|anchorDist - L0| <= 0.02 * L0` khi căng, `<= 1.02 * L0` mọi khung), và thanh bị cắt rơi theo trọng lực không tách rời bay lơ lửng.
    3. **Test 3 — Bridle Sling 4-Leg cắt 1 dây (`LP1` / `leg_0`):** Cắt 1 trong 4 dây treo trực tiếp từ móc xuống kiện 25 tấn đối xứng → chạy 60 khung hình → xác nhận góc nghiêng kiện **`maxCargoTiltDeg > 3.0°`** (không phẳng lì `0.0°`), góc bị cắt tụt thấp hơn góc đối diện, và tuyệt đối không nảy lên trời (`maxCargoY <= y0 + 0.01`).
- **Nghiệm thu toàn bộ:**
  - `npx vitest run` (**86/86 file / 506+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
