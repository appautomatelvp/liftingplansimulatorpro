# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 5/5 bước — 77/77 file Vitest / 482/482 tests + architecture:gate + vite build + check:dist + Playwright 4/4 xanh 100%)
Tính năng: **HYPER-REALISTIC UNIFIED PHYSICS ENGINE** — Rapier3D WASM + Two-Way Coupled XPBD Cables + Breakable Impulse Joints (chế độ `Unified Physics Mode` bật/tắt mượt mà, giữ tương thích ngược 100%)
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-... (test - unified-rapier-xpbd-physics).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 5/5 bước sau khi Founder duyệt mở khóa `[LOCK-01]` + ADR-004)

---

## 1. MỤC TIÊU
Nâng cấp tầng mô phỏng vật lý 3D của SafeLift3D sang kiến trúc **Đa vật thể thống nhất (Multibody Rigid-Body WASM + Cáp mềm XPBD hai chiều + Khớp nối dễ gãy kiểu BeamNG / Algoryx AGX)** dành riêng cho ngành Lifting & Rigging:
- Móc cẩu, Ma ní, Dầm ngáng, Kiện hàng (kèm trọng tâm CoG lệch tâm thật) và các chi tiết dễ gãy (gương ô tô, sứ biến áp, khối CAD `fragile`) đều là **Dynamic Rigid Body thật trong Rapier3D WASM** có CCD chống xuyên.
- Cáp/xích/cáp vải mềm (`CableDynamicsXPBD`) **truyền lực căng hai chiều** (`addForceAtPoint`) vào 2 vật thể ở hai đầu trong từng sub-step (`fixedDt = 1/60`, `substeps = 6`).
- Đứt cáp quá tải / cắt cáp → mất cân bằng, xoay văng / rơi tự do 6-DOF đập sàn thật + quật dây đàn hồi CCD (`BrokenCableWhipXPBD`).
- Chi tiết `fragile` gắn bằng **Breakable FixedJoint** tự ngắt gãy văng rơi và va chạm lẫn nhau khi vượt `F_break`; vỏ mỏng `thin_shell` bị móp lưới cục bộ (`local vertex denting`) tại đúng tọa độ va đập.
- Đồng bộ `position + quaternion` sang Three.js + nút bật/tắt **`⚡ Unified Physics Mode`** để so sánh trực tiếp và giữ xanh 100% 475+ tests cũ.

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **Physics Quarantine tuyệt đối:** Toàn bộ file trong `src/core/physics-world/` dùng đơn vị SI (`m, kg, s, N`), **TUYỆT ĐỐI KHÔNG** import DOM, React hay Three.js.
- **Mở khóa có kiểm soát (`[LOCK-01]` & `QUARANTINE.md`):** Cần sự đồng ý của Founder để mở rộng `src/core/physics-world/RapierBackend.js` (+45 dòng, giữ tổng ≤ 245 dòng) nhằm bổ sung `addForceAtPoint`, `setAdditionalMassProperties` (CoG lệch tâm), `createJoint` (`spherical`, `revolute`, `fixed`), `removeJoint`, damping; và cập nhật 1 ghi chú ADR-004 trong `QUARANTINE.md` cho phép khởi chạy Rapier3D khi người dùng bật `Unified Physics Mode`.
- **CẤM ĐỤNG (Bất khả xâm phạm):**
  - Toàn bộ `[LOCK-02]`, `[LOCK-03]`, `[LOCK-04]`, `[LOCK-05]`, `[LOCK-06]` (`src/core/standards/*`, `firestore.rules`, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`).
  - **CẤM nhồi code** vào các file cũ lớn: `src/sim/physics/beams_seed.js`, `src/sim/physics/hoist_contacts.js`, `src/sim/physics/cables_break.js`.
- **Giới hạn kích thước:** Mọi file mới ≤ **245 dòng** (cứng < 250 dòng), mở đầu bằng `// @purpose: ...`.

## 3. RỦI RO & BIỆN PHÁP PHÒNG NGỪA
1. **Ổn định số học khi tải nặng (20–100 tấn) nối cáp mềm độ cứng EA cao:** Dùng `substeps = 6` (`h = 1/360 s`), lực kéo đơn phương (unilateral tension-only, không đẩy nén), kẹp lực đàn hồi + giảm chấn vận tốc tương đối theo trục dây (`c_damp = 2·ζ·√(k·m_eff)`) để triệt tiêu rung nổ số.
2. **WASM init bất đồng bộ trên trình duyệt & Vitest Node:** Khởi tạo `RapierBackend.init()` lười (lazy async) có `try/catch` và giữ nguyên bộ giải cũ làm fallback an toàn nếu WebAssembly không khả dụng.
3. **Hiệu năng 60fps:** Không cấp phát `new THREE.Vector3` trong vòng lặp sub-step; chỉ đồng bộ transform ra Three.js 1 lần/khung hình sau khi xong 6 sub-step.

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Lưới biến dạng dẻo FEM toàn thân cho container thép lớn (đợt này dùng local vertex denting cục bộ trên bề mặt `thin_shell` tại vùng va chạm).
- Cẩu đôi 2 móc Rapier3D (Tandem Lift) và sóng xà lan 6-DOF.
- Chạy Rapier3D hoàn toàn bên trong Web Worker riêng (đợt này chạy trực tiếp trong `FixedStepLoop` để đồng bộ zero-copy với XPBD và test được tức thì trong Vitest).

---

## 5. MVP — LỘ TRÌNH 5 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Nâng cấp `RapierBackend.js` & Tạo `src/core/physics-world/RiggingMultibodyBridge.js`
- **Tạo mới:**
  - `src/core/physics-world/RiggingMultibodyBridge.js` (**~225 dòng**, thuần SI, không DOM/Three.js, `@purpose: Xây dựng chuỗi đa vật thể Rapier3D (Hook, Shackles, Spreader/Lifting Beam, Cargo có CoG lệch tâm, Sàn/Đà kê) với CCD, substeps=6 trong FixedStepLoop và quản lý Impulse Joints`):
    - Khởi chạy `RapierBackend` với `CCD` mặc định cho mọi thân động + `FixedStepLoop({ fixedDt: 1/60, substeps: 6 })`.
    - `buildRiggingChain({ hookPos, cargo, beam, shackles, floorY, dunnage })`: tạo Kinematic Hoist Anchor + Dynamic `Hook Block`, `Shackles`, `Spreader Beam`, `Cargo` (gắn `centerOfMass` lệch tâm thật & hộp va chạm + đà kê gỗ/sàn `y=0`).
    - Quản lý danh sách Impulse Joints (`spherical` cho ma ní/tai cẩu, `revolute` cho chốt pin, `fixed` có `breakForceN` cho chi tiết dễ vỡ) + `stepFrame(dt, onSubstep)` + `getSnapshot()`.
- **Sửa (cần duyệt `[LOCK-01]`):**
  - `src/core/physics-world/RapierBackend.js` (+45 dòng, tổng **~242 dòng**): thêm `addForceAtPoint(bodyId, force, worldPoint)`, `resetForces(bodyId)`, `setBodyDamping(bodyId, lin, ang)`, `setCenterOfMass(bodyId, massKg, comLocal, boxDims)`, `createImpulseJoint(desc)`, `removeImpulseJoint(jointId)`, `getContactForceMagnitude(bodyId)`.
  - `src/core/physics-world/QUARANTINE.md` (+4 dòng): ghi chú ADR-004 cho chế độ `Unified Physics Mode` opt-in.
- **CẤM đụng:** `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `[LOCK-02..06]`.
- **Kiểm tra xong:** `npx vitest run test/physics_world*.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Liên kết 2 Chiều Two-Way Coupling (`src/rigging/TwoWayCableCoupler.js`)
- **Tạo mới:**
  - `src/rigging/TwoWayCableCoupler.js` (**~220 dòng**, `@purpose: Khớp nối hai chiều trong từng sub-step giữa CableDynamicsXPBD và RiggingMultibodyBridge: đọc tọa độ thế giới 2 đầu neo trên Rigid Body, tính lực căng thực T từ độ giãn EA + giảm chấn trục dây và truyền ngược addForceAtPoint vào cả 2 vật thể`):
    - `registerCableLink({ id, cableXpbd, bodyA, localAnchorA, bodyB, localAnchorB, restLengthM, eaN, mblN, dampingRatio })`.
    - Trong mỗi sub-step (`onSubstep(h)`):
      1. Biến đổi `localAnchorA/B` qua `position + quaternion` hiện tại của `bodyA / bodyB` → `worldA, worldB`.
      2. Tính chiều dài hiện tại `dist = |worldB - worldA|`, độ giãn `ext = max(0, dist - restLengthM)`, vận tốc giãn dọc trục `vRel = (vB - vA) · dir`.
      3. Tính lực căng đơn phương thật: $T = \max(0,\; \frac{EA}{L_0}\cdot \text{ext} + c_{\text{damp}}\cdot v_{\text{rel}})$ (kẹp ổn định chống nổ số, `T = 0` khi dây chùng).
      4. Truyền ngược lực `+T·dir` tại `worldA` vào `bodyA` và `-T·dir` tại `worldB` vào `bodyB` qua `addForceAtPoint`.
      5. Đồng bộ 2 đầu dây `CableDynamicsXPBD` theo `worldA, worldB` để tính độ võng dây & va chạm vỏ kiện.
- **Sửa:** `src/rigging/index.js` (+1 dòng export).
- **CẤM đụng:** `CableDynamicsXPBD.js` (chỉ gọi API sẵn có), `beams_seed.js`, `[LOCK-02..06]`.
- **Kiểm tra xong:** `npx vitest run test/rigging_physics_and_alarms.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Mô Phỏng Đứt Cáp, Quật Dây & Rơi Tự Do 6-DOF (`src/rigging/DynamicRuptureHandler.js`)
- **Tạo mới:**
  - `src/rigging/DynamicRuptureHandler.js` (**~210 dòng**, `@purpose: Giám sát quá tải T >= MBL & lệnh cắt cáp thủ công: ngắt ràng buộc lực khỏi TwoWayCableCoupler tức thì để Rigid Body mất cân bằng rơi/lật 6-DOF theo trọng lực và kích hoạt BrokenCableWhipXPBD với đúng năng lượng đàn hồi tại thời điểm đứt`):
    - `evaluateRuptures({ coupler, bridge, simTime, manualCutIds })`: kiểm tra `link.tensionN >= link.mblN` hoặc `manualCutIds.has(link.id)`.
    - Khi đứt: gọi `coupler.detachCableLink(id)` (ngắt lực ngay lập tức!), tính xung giật giải phóng, khởi tạo 2 nửa dây quật tự do bằng `BrokenCableWhipXPBD` (`computeElasticSnapRecoil` + va chạm CCD với hộp kiện hàng & sàn `y=0`), ghi nhận DAF đỉnh của các nhánh cáp còn lại.
    - Theo dõi trạng thái chạm đất (`floorY`) và va đập nảy của `Cargo` & `Spreader` từ Rapier3D (không xuyên sàn).
- **Sửa:** `src/rigging/index.js` (+1 dòng export).
- **CẤM đụng:** `cables_break.js`, `BrokenCableWhipXPBD.js`, `[LOCK-02..06]`.
- **Kiểm tra xong:** `npx vitest run test/broken_cable_whip*.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Phá Hủy Va Chạm Kiểu Game & Móp Lưới Cục Bộ (`src/rigging/BreakableJointFracture.js`)
- **Tạo mới:**
  - `src/rigging/BreakableJointFracture.js` (**~235 dòng**, `@purpose: Gắn các chi tiết dễ gãy (fragile: gương ô tô, sứ biến áp, khối CAD) vào thân kiện hàng bằng Breakable FixedJoint trong Rapier3D, tự ngắt joint văng thành mảnh cứng va chạm nhau khi vượt F_break, và tạo vết móp cục bộ trên đỉnh lưới thin_shell tại điểm va chạm`):
    - `attachFragilePartsToBridge({ bridge, cargoBodyId, parts })`: tạo Dynamic Rigid Body + `FixedJoint` (lưu `breakForceN = breakForceT * 9810`) cho từng chi tiết `fragile`.
    - `evaluateBreakableJoints({ bridge, cableContacts, floorImpactN, onFracture })`: kết hợp `StructuralContactEngine` (lực ép cáp $2T\sin(\theta/2)$) và lực va đập từ Rapier3D (`getContactForceMagnitude`); vượt `breakForceN` → gọi `bridge.breakJoint(jointId)` + truyền vận tốc bật ra theo hướng lực ép để Rapier3D tự mô phỏng mảnh vỡ rơi, nảy, xoay lộn và va chạm nhau trên sàn!
    - `applyLocalVertexDenting(mesh, worldImpactPoint, forceDir, dentDepthM)`: móp lún cục bộ các đỉnh lưới trong bán kính ảnh hưởng cho các bề mặt `thin_shell` (kèm lưu bản sao `position` gốc để `↺ Reset` khôi phục 100%).
- **Sửa:** `src/rigging/index.js` (+1 dòng export).
- **CẤM đụng:** `StructuralContactEngine.js`, `FractureDebrisPhysics.js`, `[LOCK-02..06]`.
- **Kiểm tra xong:** `npx vitest run test/structural_contact_fracture.test.js` + `npm run architecture:gate`.

### [x] Bước 5: Đồng Bộ Hiển Thị Cơ Khí, Công Tắc `Unified Physics Mode` & Golden Tests (`test/unified_multibody_physics.test.js`)
- **Tạo mới:**
  - `src/rigging/UnifiedPhysicsRuntime.js` (**~235 dòng**, `@purpose: Điều phối viên chế độ Unified Physics Mode (bật/tắt mượt mà), đồng bộ position + quaternion từ Rapier3D sang Three.js (Hook, Ma ní xoay theo lực kéo, Spreader, Cargo, mảnh vỡ) và nút công tắc giao diện`):
    - Đọc snapshot từ `RiggingMultibodyBridge` & `TwoWayCableCoupler`, cập nhật mượt `position` + `quaternion` cho `cargoRootGroup`, `spreaderRootGroup`, `hwMeshes` (ma ní tự xoay đúng phương véc-tơ lực căng), các mảnh vỡ Rapier3D và tọa độ node XPBD cho dây/mắt xích.
    - Gắn nút công tắc 1 chạm **`⚡ Unified 3D`** (bên cạnh `💥 Va chạm`) để người dùng bật/tắt so sánh trực tiếp giữa chế độ tiêu chuẩn và chế độ Rapier3D đa vật thể.
  - `test/unified_multibody_physics.test.js` (**~195 dòng**, `@purpose: Bộ Golden Tests kiểm chứng Rapier3D WASM + Two-Way XPBD + Breakable Joints trên 3 kịch bản thực tế`):
    1. **Nâng kiện 20 tấn lệch tâm CoG (`cogX = 0.6m`):** chạy 240 khung hình → kiện tự nghiêng ổn định theo góc cân bằng tĩnh học, không NaN, không nổ vận tốc.
    2. **Đứt 1 trong 4 sợi cáp ở độ cao 5m:** 3 sợi còn lại tăng lực động (`DAF > 1.15`), kiện chúi đầu xoay đúng phía đứt cáp, và khi rơi chạm sàn `y = 0` không xuyên sàn (`y >= -0.05m`).
    3. **Kiện hàng rơi va đập mạnh xuống sàn:** chi tiết `fragile` (`0.08t`) gắn bằng `Breakable FixedJoint` tự ngắt joint tách thành mảnh Rigid Body độc lập rơi nảy trên sàn.
- **Sửa mỏng (≤ 15 dòng/file):**
  - `src/main.js` (+2 dòng): đăng ký `installUnifiedPhysicsRuntime()`.
  - `src/sim/physics/step_engine.js` (+10 dòng): khi `window.SafeLiftUnifiedPhysics?.enabled` thì bước qua `UnifiedPhysicsRuntime.stepFrame(...)` và đồng bộ `phy.cargoPos / cargoQuat / legTensions`.
  - `src/i18n/sim_ui_phrases.js` (+2 dòng): thêm nhãn EN cho nút `⚡ Unified 3D`.
- **CẤM đụng:** `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `[LOCK-02..06]`.
- **Kiểm tra xong:** `npx vitest run` (toàn bộ 75+ file test xanh 100%) + `npm run architecture:gate` + `npm run build` + `npm run check:dist` + `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`.
