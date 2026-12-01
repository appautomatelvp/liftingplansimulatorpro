# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 4/4 bước — 80/80 file Vitest / 491/491 tests + architecture:gate + vite build + check:dist + Playwright xanh 100%)
Tính năng: **ZERO-JITTER TAUT CABLES & TRUE PENDULUM GRAVITY** — Khắc phục triệt để 3 lỗi Cáp rung rinh khi dừng tời, Đứt 1 cáp trên làm Spreader chổng ngược lên trời + đoạn dây đỏ lơ lửng, và Cáp vẽ dài hơn `L0` khi kiện nghiêng/rơi
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-13225701122026 (test - zero-jitter-pendulum-fix).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 4/4 bước sau khi Founder duyệt)

---

## 1. CHẨN ĐOÁN CHÍNH XÁC 3 NGUYÊN NHÂN GỐC RỄ (ĐÃ BẮT TẬN TAY TRONG CODE)
1. **Lỗi #1 — Cáp rung rinh khi dừng tời:**
   - Do `UnifiedPhysicsRuntime.js` tự đoán chiều dài cáp (`4.0m / 4.5m`) khác với chiều dài thực `c.L0` của `phy.cables` (`2.0m / 8.0m`), nên bộ vẽ 3D `src/sim/rigging/draw_update.js` tưởng cáp đang chùng (`chord < c.L0`) và liên tục chạy chuỗi mềm `simulateSlackRope` gây rung rinh dù cáp đang kéo căng 25 tấn.
2. **Lỗi #2 — Đứt 1 cáp trên nhưng đầu tự do của Spreader lại chổng ngược lên trời & dây đứt màu đỏ lơ lửng:**
   - **Ngược bên trái/phải (`upper_0` ↔ `upper_1`):** Trong cảnh 3D thật (`telemetry.js:189-190`), `upper 0` gắn ở đầu **TRÁI (`-X`)** và `upper 1` gắn ở đầu **PHẢI (`+X`)**, nhưng `UnifiedPhysicsRuntime.js` đang gắn ngược `upper_0` ở **`+halfB` (`+X`)** và `upper_1` ở **`-halfB` (`-X`)**! Vì vậy khi cắt `upper_0` (bên trái), Rapier3D lại cắt mất khớp bên phải → đầu bên phải rơi xuống còn đầu bên trái (đầu vừa cắt) bị kéo chổng ngược lên trời!
   - **Đoạn dây đứt màu đỏ lơ lửng hình chữ V:** Khi `UnifiedPhysicsRuntime` nhận quyền và `return` sớm trong `step_engine.js`, vòng cập nhật `c.break.tipU / tipL` không chạy nữa nên 2 đầu dây đứt đứng im giữa không trung.
   - **Độ giảm chấn Spreader khi đứt cáp trên:** Cần hạ `linearDamping = 0.05`, `angularDamping = 0.05` ngay khi đứt bất kỳ `upper_*` nào để thanh ngáng 1.5 tấn rơi/xoay con lắc tự do tuyệt đối theo trọng lực (`freeEndY < suspendedEndY`).
3. **Lỗi #3 — Cáp vẽ 3D dài thò ra hơn `L0` khi kiện nghiêng/rơi:**
   - Do `UnifiedPhysicsRuntime.js` chưa đọc 1:1 từ `phy.cables` (`c.L0` + tọa độ neo thật `attachWorld(c.a)` / `attachWorld(c.b)`), nên `RopeJoint` khóa 1 chiều dài khác trong khi Three.js vẽ theo padeye & `c.L0` thật.

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`: kể cả `RapierBackend.js` giữ nguyên 100%).
- **Physics Quarantine tuyệt đối:** Không sửa `src/core/physics-world/` (hoặc chỉ giữ thuần SI, không DOM/Three.js).
- **KHÔNG nhồi code vào file cũ lớn:** Không đụng `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`; chỉ sửa rất mỏng (`<= 6` dòng) ở `src/sim/rigging/draw_update.js` và `src/sim/physics/step_engine.js`.
- **Mọi file mới/sửa `< 250` dòng:** Tách helper đồng bộ cáp 1:1 (`src/rigging/UnifiedCableSync.js`, ~120 dòng) để `UnifiedPhysicsRuntime.js` gọn dưới 190 dòng!

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Sai số đổi tọa độ world → local khi đọc neo thật từ `phy.cables`:** Chuyển tọa độ `attachWorld(c.a)` và `attachWorld(c.b)` sang hệ tọa độ cục bộ của `bodyA`/`bodyB` bằng nghịch đảo quaternion hiện tại của từng thân cứng tại thời điểm dựng `bridge`, đảm bảo khớp 1:1 tới từng milimet với padeye/ma ní 3D.
2. **Đứt cáp trên khi đang treo kiện nặng 25 tấn:** Nếu các dây dưới (`leg_*`) vẫn nối chặt Spreader với kiện hàng bên dưới, đầu tự do của Spreader vẫn chịu trọng lực bản thân + lực kéo xuống từ kiện hàng ở đầu tự do → phải chúi xuống thấp hơn đầu đang treo (`freeEndY < suspendedEndY`), không bao giờ được chổng ngược lên trời.

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Mô phỏng tự cuộn dây trên tang tời cần cẩu và ma sát trượt cáp quanh puly đa nhánh.

---

## 5. MVP — LỘ TRÌNH 4 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Khóa Thẳng Tuyệt Đối Cho Cáp Đang Căng (`Zero-Jitter Taut Rendering`)
- **Mục tiêu:** Khi cáp đang chịu tải (`!link.slack && !link.broken && link.tensionT > 0.05`), 100% điểm `worldPts` nằm trên **đường thẳng tuyệt đối** nối `worldAnchorA → worldAnchorB` (độ lệch ngang = `0.000 m`, không chạy XPBD rung rinh).
- **Sửa:**
  - `src/rigging/TwoWayCableCoupler.js` (giữ `< 240` dòng):
    - Trong `syncXpbdVisuals(...)`: với mọi nhánh cáp căng (`!link.broken && !link.slack && link.tensionT > 0.05`), nội suy thẳng tuyệt đối `N + 1` điểm collinear nối `worldA → worldB` (khóa sai số lệch ngang `= 0.000 m`), không cho node XPBD dao động; chỉ chạy `cableXpbd.step(...)` khi `link.slack === true` hoặc `link.broken === true`.
  - `src/sim/rigging/draw_update.js` (+6 dòng mỏng tại nhánh vẽ căng `line 338`):
    - Khi `window.SafeLiftUnifiedPhysics?.isControlling?.()` và `cable && !cable.slack && !cable.broken && (cable.tensionT || 0) > 0.05`: ép `physicallyTaut = true`, bỏ qua `simulateSlackRope` và vẽ đường thẳng tuyệt đối `[pointA.clone(), end.clone()]` (0 mm rung rinh khi dừng tời).
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/inextensible_cable_lift.test.js test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Sửa Triệt Để Lỗi Spreader Chổng Ngược & Dây Đứt Lơ Lửng (`True Pendulum Drop`)
- **Mục tiêu:** Cắt đúng `upper_0` (đầu trái) hoặc `upper_1` (đầu phải) khớp 100% với cảnh 3D; hạ damping của `spreader_beam` xuống `0.05 / 0.05` ngay khi đứt bất kỳ cáp trên nào để đầu tự do chúi hẳn xuống đất/kiện hàng như con lắc thật; cập nhật 2 nửa dây đứt màu đỏ (`c.break.tipU`, `c.break.tipL`) rơi thật theo trọng lực `g = -9.81 m/s²` từ `BrokenCableWhipSimulator`.
- **Sửa:**
  - `src/rigging/DynamicRuptureHandler.js` (giữ `< 185` dòng):
    - Khi bất kỳ nhánh `upper_*` nào bị đứt/cắt: gọi `this.bridge.setBodyDamping('spreader_beam', 0.05, 0.05)` lập tức (cho phép xoay con lắc tự do tối đa không bị kìm hãm!) và đánh thức cả `spreader_beam`, `cargo`, `oog_payload`.
    - Đảm bảo `BrokenCableWhipSimulator` luôn chịu trọng lực thật `g = -9.81 m/s²` và chạm sàn `y = floorY` / mặt kiện hàng (không bao giờ treo lơ lửng).
  - `src/rigging/UnifiedCableSync.js` (tạo mới, **~125 dòng < 250 dòng**, `@purpose: Đồng bộ 1:1 chiều dài L0, điểm neo localAnchorA/B từ phy.cables vào Rapier3D RopeJoint và cập nhật dây căng/chùng/đứt (tipU/tipL rơi theo trọng lực) trở lại Three.js`):
    - Ánh xạ chính xác từng `phy.cables` (`upper`, `leg`, `hanger`) sang `coupler.registerCableLink(...)` bằng đúng `c.L0` và đúng đầu trái/phải thực tế (`attachWorld(c.a)` / `attachWorld(c.b)` chuyển về local của `hook_block`, `spreader_beam`, `cargo`) → triệt tiêu 100% lỗi đảo ngược `upper_0 ↔ upper_1`!
    - Mỗi khung hình, đồng bộ `rupture.getWhipPoints(linkId)` ngược vào `simCable.break.tipU` / `simCable.break.tipL` + `settleU/settleL` để đoạn dây đỏ đứt rớt rũ xuống sàn/kiện hàng thật!
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/inextensible_cable_lift.test.js test/solid_stacking_and_gravity.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Đồng Bộ 1:1 Chiều Dài `L0` & Khóa Cứng Chiều Dài Vẽ 3D (`No Stretching Ever`)
- **Mục tiêu:** Khóa chiều dài `RopeJoint` = đúng `c.L0` và chiều dài vẽ 3D không bao giờ dài thò ra quá `restLengthM * 1.01` kể cả khi kiện nghiêng mạnh sau khi cắt nhánh khác.
- **Sửa:**
  - `src/rigging/UnifiedPhysicsRuntime.js` (rút gọn còn **~195 dòng < 250 dòng** nhờ gọi `UnifiedCableSync.js`):
    - Nhận `attachWorld` từ `step_engine.js` để `UnifiedCableSync.registerLinksFromSimCables(...)` đọc đúng `c.L0` và tọa độ padeye thật từng milimet (có fallback an toàn nếu chưa có `phy.cables`).
    - Sau mỗi bước, gọi `UnifiedCableSync.syncLinksToSimCables(...)` để đồng bộ `tensionT`, `slack`, `xpbdNodes`, `hwMeshes`, và `c.break.tipU / tipL`.
  - `src/rigging/TwoWayCableCoupler.js` (trong `< 240` dòng):
    - Trong `syncXpbdVisuals`: với mọi cáp chưa đứt (`!link.broken`), nếu khoảng cách vẽ vượt quá `link.restLengthM * 1.01`, kẹp điểm vẽ cuối bám đúng trục `worldA → worldB` trong giới hạn `restLengthM * 1.01` để hình ảnh 3D không bao giờ dài thò ra phi thực tế.
  - `src/sim/physics/step_engine.js` (+2 dòng mỏng): truyền thêm `attachWorld: typeof attachWorld === 'function' ? attachWorld : null` vào `UnifiedPhysicsRuntime.stepFrame(...)`.
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/inextensible_cable_lift.test.js test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Golden Tests Khóa Chặt 3 Lỗi (`test/taut_cable_and_pendulum_drop.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/taut_cable_and_pendulum_drop.test.js` (**~170 dòng < 250 dòng**, `@purpose: Bộ Golden Tests kiểm chứng cáp căng thẳng tuyệt đối không rung rinh (< 1 mm lệch ngang), đứt 1 cáp trên làm đầu tự do Spreader chúi xuống đất kiểu con lắc (freeEndY < suspendedEndY - 3.0m, góc > 35°), dây đứt rơi theo trọng lực và chiều dài các cáp nguyên vẹn luôn <= 1.01*L0`):
    1. **Test 1 — Cáp căng không rung rinh (`< 1 mm` lệch ngang):** Nâng kiện 25 tấn qua Spreader rồi dừng tời giữ nguyên 60 khung hình → chạy `syncXpbdVisuals` → kiểm tra mọi điểm trung gian của mọi sợi cáp đang căng (`upper_0..1`, `leg_0..3`) có khoảng cách vuông góc tới đường thẳng `worldA → worldB` **`< 0.001 m` (`< 1 mm`)**.
    2. **Test 2 — Cắt 1 cáp trên của Spreader → Đầu tự do chúi hẳn xuống đất (`freeEndY < suspendedEndY - 3.0m`, góc `> 35°`):** Treo thanh ngáng Spreader 1.5 tấn dài `8.0 m` (2 cáp trên `upper_0` ở `-4m` và `upper_1` ở `+4m`) → cắt `upper_0` → chạy 120 khung hình → xác nhận đầu tự do `-4m` rơi thấp hơn đầu còn treo `+4m` **ít nhất `3.0 m` (`freeEndY < suspendedEndY - 3.0`)**, góc nghiêng thanh ngáng **`> 35°`** hướng xuống, tuyệt đối không chổng ngược lên trời, và hai nửa dây đứt rơi xuống dưới độ cao cắt (`tipY < cutY - 0.5`).
    3. **Test 3 — Chiều dài cáp bất biến (`<= 1.01 * L0`) khi kiện nghiêng mạnh do đứt 1 nhánh:** Cắt 1 trong 4 sợi cáp dưới khi đang treo kiện 25 tấn → trong suốt 120 khung hình kiện nghiêng/lắc mạnh, xác nhận mọi nhánh cáp còn nguyên vẹn có khoảng cách 2 đầu neo và chiều dài `worldPts` **`<= restLengthM * 1.01`**.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **80 file / 491+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js e2e/saas-accessibility.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
