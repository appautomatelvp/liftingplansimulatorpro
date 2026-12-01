# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 4/4 bước — 78/78 file Vitest / 485/485 tests + architecture:gate + vite build + check:dist + Playwright 5/5 xanh 100%)
Tính năng: **FULL SOLID-BODY COLLISION & STRICT GRAVITY** — Khắc phục triệt để 3 lỗi Xuyên vật thể (Clipping), Bay lơ lửng (Anti-Gravity) và Xung đột bộ giải (Split-Brain) cho Unified Physics Engine
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-123601122026 (test - solid-collision-strict-gravity).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 4/4 bước sau khi Founder duyệt)

---

## 1. CHẨN ĐOÁN NGUYÊN NHÂN GỐC RỄ (ĐÃ XÁC MINH TRONG CODE & ẢNH CHỤP)
1. **Lỗi Split-Brain & Nút `⚡ Unified 3D` tàng hình trên thanh công cụ:**
   - Trong `src/sim/physics/step_engine.js:207`, hàm `SafeLiftUnifiedPhysics.stepFrame(...)` chỉ được gọi **khi `enabled === true`**, trong khi nút `⚡ Vật lý Rapier3D` (`ensureToggleBtn()`) lại nằm bên trong `stepFrame()` và `enabled` mặc định là `false` → **nút chưa bao giờ được gắn ra màn hình** (đúng như ảnh chụp thực tế ở thanh dưới cùng chỉ có tới nút `💥 Fracture`), nên trình duyệt thực tế vẫn chạy bộ giải cũ!
   - Ngay cả khi bật Unified Physics, nhánh `if (state.poseLock)` ở `step_engine.js:116-205` (gọi `applyLockedPose`, `seedBeamsFromKinematic`, `clampBeamAboveCargoRoof`, `resetFlatRackPayloadState`) và `src/sim/telemetry.js:184-186` (`spreaderRootGroup.position.copy(...)`) vẫn có thể ghi đè tọa độ Spreader/Payload nếu không khóa quyền kiểm soát tuyệt đối (Single Source of Truth).
2. **Lỗi Xuyên Vật Thể (Clipping) giữa Spreader, Flat Rack và Kiện gỗ OOG:**
   - `RiggingMultibodyBridge.js` hiện mới dựng `cargo` bằng **1 khối hộp đặc duy nhất**, chưa ghép Compound Collider hình chữ U (1 sàn đáy + 2 vách đỏ đầu/cuối) cho Flat Rack, chưa tách **Kiện gỗ OOG (`oog_payload`)** thành Dynamic Rigid Body độc lập nằm trên sàn Flat Rack, và chưa khớp đúng hình học dầm Spreader/H-Beam để các khối tự tì, cấn góc, trượt và chồng đè lên nhau.
3. **Lỗi Bay Lơ Lửng (Anti-Gravity) & Xích Dựng Đứng:**
   - Ở bộ giải cũ, `beams_seed.js` / `hoist_contacts.js` ép Spreader dừng trên không khi cáp trên bị cắt hoặc chùng.
   - Ở tầng Unified Physics mới, cần khóa cứng `gravityScale = 1.0`, kiểm chứng chặt lực cáp **tuyệt đối chỉ chịu kéo** (`dist <= restLengthM` ⇒ `T = 0`), đồng bộ lệnh cắt cáp (`state.gear.uppers/legs[i].broken`) từ UI sang `DynamicRuptureHandler`, và bơm ngược đường cong dây chùng XPBD (có va chạm mặt kiện & sàn `y=0`) sang lưới hiển thị `phy.cables` để dây/xích luôn rũ xuống tự nhiên, không bao giờ dựng đứng.

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **KHÔNG ĐỤNG BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`: kể cả `RapierBackend.js` vì `RapierBackend.addCollider` đã hỗ trợ gắn nhiều collider lên 1 thân cứng và Rapier3D mặc định `gravityScale = 1.0` + va chạm rắn toàn phần giữa mọi thân động).
- **Physics Quarantine tuyệt đối:** Toàn bộ file mới trong `src/core/physics-world/` dùng đơn vị SI (`m, kg, s, N`), **CẤM** import DOM, React, Three.js.
- **KHÔNG nhồi code vào file cũ phình to:** Cấm nhồi thêm > 20 dòng vào `step_engine.js` hay `telemetry.js`; **TUYỆT ĐỐI KHÔNG ĐỤNG** `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Mọi file mới `< 250` dòng**, mở đầu bằng `// @purpose: ...`.
- **Tương thích ngược 100%:** Ở trình duyệt (`/app/`), Unified Physics **bật mặc định** kèm nút công tắc rõ ràng **`⚡ Unified 3D` / `⚡ Vật lý Rapier3D`** ngay cạnh `💥 Va chạm` (`💥 Fracture`) để bật/tắt so sánh bất cứ lúc nào. Ở môi trường headless Node Vitest (không có `window`), toàn bộ **482+ tests cũ** chạy bình thường và xanh 100%.

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Rơi khởi tạo bị nảy/kẹt giữa Flat Rack và Kiện gỗ OOG:** Khi đặt `oog_payload` lên sàn Flat Rack, tính đúng độ dày sàn đáy `deckThickness` + khe hở tiếp xúc `0.005 m` để 2 collider không giao cắt ngay khung hình 0 (tránh bật văng giả).
2. **Nút `⚡ Unified 3D` bị tràn khỏi thanh dưới cùng trên màn hình hẹp:** Gắn nút ngắn gọn (`⚡ 3D` / `⚡ Rapier3D`) cạnh `💥 Va chạm`, đảm bảo `flex-shrink: 0` và gắn ngay khi `installUnifiedPhysicsRuntime()` khởi chạy (kèm `MutationObserver` nhẹ hoặc gọi `ensureUI()` mỗi khung hình trước mọi nhánh `return`), không phụ thuộc vào `enabled`.
3. **Đồng bộ hình ảnh Spreader & OOG Payload sang Three.js:** `UnifiedPhysicsRuntime` phải ghi trực tiếp vào `phy.beams[0].x / .q` lẫn `phy.beams[0].group` (`spreaderRootGroup`), đồng thời cập nhật `flatRackOogCargo` (`worldPos → local của cargoRootGroup`) khi `state.cargoType === 'flatrack'`, và cập nhật `phy.oogState` để HUD/telemetry khớp 100%.

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Lưới va chạm lõm tùy ý (trimesh) cho mọi mô hình `.OBJ/.GLB` người dùng tự tải lên (đợt này dùng Compound Cuboids chuẩn hình học cho Flat Rack chữ U, OOG Crate, Container và Spreader/H-Beam).
- Mô phỏng ma sát xích quấn trực tiếp quanh thành thép có biến dạng dẻo thành container.

---

## 5. MVP — LỘ TRÌNH 4 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Quyền Kiểm Soát Tuyệt Đối (Single Source of Truth) & Bật Mặc Định Unified Physics
- **Mục tiêu:** Chấm dứt hoàn toàn tình trạng Split-Brain; đảm bảo nút `⚡ Unified 3D` luôn hiển thị rõ cạnh `💥 Va chạm` và **bật mặc định** trên trình duyệt; khi Unified Physics đang bật & sẵn sàng, mọi tọa độ của `Spreader`, `Cargo`, `FlatRack OOG Payload` và `Shackles` chỉ đọc duy nhất từ `RiggingMultibodyBridge` (Rapier3D), ngắt toàn bộ ghi đè kinematic cũ.
- **Sửa (≤ 25 dòng/file):**
  - `src/rigging/UnifiedPhysicsRuntime.js` (tổng **~238 dòng**, giữ `< 250` dòng):
    - Đổi mặc định trên trình duyệt `enabled = true` (vẫn cho bấm nút để bật/tắt so sánh).
    - Gắn nút `#btn-toggle-unified-physics` ngay khi khởi tạo DOM + trong `ensureUI()` (không phụ thuộc `enabled`).
    - Đồng bộ đầy đủ trạng thái cắt cáp từ UI (`state.gear.uppers[i].broken`, `state.gear.legs[i].broken`, `phy.cables[i].broken`) vào `DynamicRuptureHandler`.
    - Khi chạy `stepFrame(...)`, ghi trực tiếp transform từ Rapier3D ra `phy.cargoPos/cargoQuat`, `phy.hookPos`, `phy.beams[0].x/.q` + `spreaderRootGroup`, `flatRackOogCargo` (tọa độ world từ thân cứng `oog_payload` đổi về local của `cargoRootGroup`), và `phy.cables[i].xpbdNodes / tensionT / slack`.
  - `src/sim/physics/step_engine.js` (+12 dòng mỏng):
    - Gọi `window.SafeLiftUnifiedPhysics?.ensureUI?.()` ngay đầu `stepPhysicsEngine()` (trước cả `if (state.poseLock)`!).
    - Khi `window.SafeLiftUnifiedPhysics?.enabled` và không ở trạng thái khóa đặt phẳng ban đầu (hoặc khi có lệnh nâng/hạ/cắt cáp/nghiêng), trao quyền kiểm soát **trước** các hàm ghi đè cũ (`seedBeamsFromKinematic`, `runXpbdFrame`, `separateCargoFromBeam`, `stepFlatRackPayloadPhysics`) để ngắt hoàn toàn Split-Brain.
  - `src/sim/telemetry.js` (+4 dòng mỏng):
    - Bảo vệ đoạn ghi đè `spreaderRootGroup.position.copy(...)` (`line 184-186`) và `alignLinkedHardware`: bỏ qua ghi đè vị trí Spreader nếu `window.SafeLiftUnifiedPhysics?.isControlling?.()` đang nắm quyền.
- **CẤM đụng:** `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, toàn bộ `[LOCK-01..06]`.
- **Kiểm tra xong:** `npx vitest run test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Compound Colliders & Va Chạm Chồng Đè Giữa Mọi Vật Thể (`src/core/physics-world/RiggingCompoundColliders.js`)
- **Mục tiêu:** Mọi vật thể rắn trong cảnh đều có hình học va chạm thật để tì, cấn góc, trượt và chồng đè lên nhau không bao giờ xuyên.
- **Tạo mới:**
  - `src/core/physics-world/RiggingCompoundColliders.js` (**~215 dòng**, thuần SI trong Physics Quarantine, KHÔNG import DOM/Three.js, `@purpose: Xây dựng Compound Collider chuẩn hình học trong Rapier3D cho Flat Rack chữ U (sàn + 2 vách đầu), kiện gỗ OOG độc lập và dầm Spreader/H-Beam với ma sát thép-gỗ thật để chống xuyên và chồng đè chính xác`):
    - `buildFlatRackColliders({ L, W, H, deckThickness, wallThickness, wallHeight })`: trả về mảng 3 collider ghép hình chữ U (1 sàn đáy + 2 vách đầu `-X/+X`, `friction = 0.55`, `restitution = 0.08`).
    - `buildSpreaderColliders({ type, L, W, H })`: trả về Compound Collider đúng tiết diện dầm ống/chữ H (`main beam` + 2 `crossbars` đầu nếu là `lifting_beam` / `h_beam`, `friction = 0.45`, `restitution = 0.08`).
    - `buildOogPayloadBodySpec({ flatRack, oog })`: tính tọa độ đặt sạch trên mặt sàn đáy Flat Rack (không kẹt giao cắt khung 0), kích thước hộp va chạm, khối lượng thật và vị trí neo lashing dễ gãy (`breakForceN`) nếu có chằng buộc.
- **Sửa:**
  - `src/core/physics-world/RiggingMultibodyBridge.js` (+20 dòng, giữ `< 250` dòng — tách helper nếu chạm 245 dòng):
    - Hỗ trợ gắn **mảng Compound Colliders** (`Array.isArray(colliderDesc)`) trong `_registerBody`.
    - Trong `buildRiggingChain({ ..., cargo, oogPayload, beam })`:
      - Nếu `cargo.shape === 'flatrack'`, gắn 3 collider chữ U từ `buildFlatRackColliders`.
      - Nếu có `oogPayload`, tạo **Dynamic Rigid Body độc lập `oog_payload`** (`ccdEnabled: true`, `friction = 0.55`, `restitution = 0.08`, tùy chọn `FixedJoint` lashing có `breakForceN`).
      - Dầm `spreader_beam` dùng `buildSpreaderColliders` để va chạm rắn thật với cả Flat Rack, `oog_payload` và `floor` (`y = 0`).
  - `src/core/physics-world/index.js` (+1 dòng export helper).
- **CẤM đụng:** `RapierBackend.js` (`[LOCK-01]`), `[LOCK-02..06]`, `beams_seed.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Trọng Lực Tuyệt Đối & Cáp Chỉ Chịu Kéo (`Strict Gravity & Unilateral Tension`)
- **Mục tiêu:** Xóa triệt để hiện tượng Spreader lơ lửng trên không hoặc xích dựng đứng lên trời khi chùng/đứt cáp.
- **Sửa:**
  - `src/rigging/TwoWayCableCoupler.js` (+18 dòng, giữ `< 225` dòng):
    - Khóa cứng quy tắc **Unilateral Tension-Only**: khi `dist <= restLengthM` thì `tensionN = 0`, `slack = true`, tuyệt đối không gọi `addForceAtPoint` (không bao giờ sinh lực đẩy nén chống ngược Spreader lên trời!).
    - Khi `dist > restLengthM`, tính lực kéo `rawTension = kEff * ext + cDamp * vRel` và kẹp cứng `Math.max(0, ...)` — đảm bảo chiều lực trên `bodyA` luôn hướng vào `bodyB` và trên `bodyB` luôn hướng vào `bodyA`.
    - Bổ sung hàm `buildGravityDrapeCollider(bridge)` truyền vào `syncXpbdVisuals(..., { collide })` để mọi node dây/xích chùng của `CableDynamicsXPBD` chịu trọng lực thật, tự đổ rũ xuống sàn `y = 0` và vắt lên bề mặt kiện hàng/Flat Rack/Spreader thay vì dựng đứng.
  - `src/rigging/DynamicRuptureHandler.js` (+15 dòng, giữ `< 175` dòng):
    - Khi cáp trên (`upper_*`) bị cắt hoặc đứt quá tải, ngắt tức thì lực kéo khỏi `spreader_beam` để dầm nặng rơi tự do thật dưới trọng lực `g = 9.81 m/s²` cho tới khi đập tì lên kiện hàng/vách Flat Rack/sàn `y = 0`, đồng thời kích hoạt dây quật rơi tự do cho 2 nửa cáp đứt.
  - `src/rigging/UnifiedPhysicsRuntime.js` (trong giới hạn `< 250` dòng):
    - Truyền đủ thông số `cargo.shape = 'flatrack'`, `oogPayload` (từ `oogGroup.userData.oogMeta`), và ghi ngược mảng điểm dây XPBD chùng (`worldPts`) về các đối tượng `phy.cables` để tầng vẽ Three.js hiển thị xích đổ rũ chính xác.
- **CẤM đụng:** `RapierBackend.js` (`[LOCK-01]`), `CableDynamicsXPBD.js`, `[LOCK-02..06]`, `beams_seed.js`, `hoist_contacts.js`.
- **Kiểm tra xong:** `npx vitest run test/rigging_physics_and_alarms.test.js test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Golden Tests Chống Xuyên / Chống Bay & E2E Chromium (`test/solid_stacking_and_gravity.test.js`)
- **Tạo mới:**
  - `test/solid_stacking_and_gravity.test.js` (**~185 dòng**, `@purpose: Bộ Golden Tests kiểm chứng Full Solid-Body Collision & Strict Gravity: thả rơi Spreader 1.5t không xuyên/không bay, nghiêng Flat Rack 35° cho kiện gỗ OOG trượt cấn vách & chồng đè không xuyên, và xác nhận cáp chùng lực kéo = 0 tuyệt đối`):
    1. **Test 1 — Thả rơi Spreader 1.5 tấn khi cáp trên chùng/đứt:** Tạo chuỗi có Spreader 1,500 kg treo phía trên kiện hàng → cắt cả 2 cáp trên (hoặc hạ móc làm chùng cáp trên) → bước 240 khung hình → xác nhận Spreader rơi tự do theo trọng lực, dừng nghỉ trên nóc kiện hàng hoặc sàn (`spreaderY >= cargoTopY - 0.05` và `spreaderY < startY - 0.5`), **không lơ lửng trên không** và **không xuyên vào lòng kiện hàng**; lực cáp chùng = `0 N` tuyệt đối.
    2. **Test 2 — Flat Rack chữ U + Kiện gỗ OOG chồng đè khi nghiêng 35°:** Tạo Flat Rack 3-collider chữ U + Kiện gỗ OOG độc lập 12 tấn nằm trên sàn Flat Rack → nghiêng Flat Rack 35° (bằng lực cáp lệch / cắt 1 phía) → xác nhận kiện gỗ OOG trượt thật dọc mặt sàn, cấn vào vách đỏ đầu Flat Rack hoặc lật nhào rơi chạm sàn `y = 0`, **không xuyên qua sàn đáy Flat Rack**, **không xuyên qua vách đầu**, và **không xuyên sàn `y = 0`**.
    3. **Test 3 — Cáp chùng chỉ chịu kéo & dây rũ xuống dưới trọng lực:** Hạ 2 đầu neo gần nhau hơn `restLengthM` → xác nhận `tensionN === 0` (tuyệt đối không có lực đẩy chống ngược) và điểm giữa dây XPBD võng thấp hơn cả 2 đầu neo dưới trọng lực.
  - `e2e/unified-physics.spec.js` (**~75 dòng**, `@purpose: Kiểm thử trình duyệt Chromium xác nhận nút ⚡ Unified 3D hiển thị rõ cạnh 💥 Va chạm, bật mặc định chạy ổn không lỗi console và chuyển đổi ngôn ngữ VI/EN sạch`):
    - Mở `/app/` trên Chromium `fhd-1080p`, xác nhận `#btn-toggle-unified-physics` hiển thị (`visible`) trong viewport, bật mặc định không phát sinh `pageerror` / `console.error`, bấm tắt/bật mượt mà và chạy xanh toàn bộ suite cũ.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **78+ file test / 485+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js e2e/saas-accessibility.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
