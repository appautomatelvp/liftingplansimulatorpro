# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 4/4 bước — 79/79 file Vitest / 488/488 tests + architecture:gate + vite build + check:dist + Playwright 5/5 xanh 100%)
Tính năng: **INEXTENSIBLE ROPE CONSTRAINTS (KHÓA CỨNG CHIỀU DÀI CÁP < 1%)** — Thay thế Penalty Spring mềm bằng Hard Unilateral `RopeJoint` của Rapier3D WASM, chống giãn thun & chống bắn ngáng Spreader
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-130301122026 (test - inextensible-rope-joints).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 4/4 bước sau khi Founder duyệt mở khóa `[LOCK-01]` `RapierBackend.js`)

---

## 1. MỤC TIÊU & CHẨN ĐOÁN GỐC RỄ (ĐÃ XÁC MINH API RAPIER3D THỰC TẾ)
- **Nguyên nhân lỗi "cáp giãn như dây thun & ngáng bắn vọt lên":**
  - Trong `TwoWayCableCoupler.js`, cơ chế Penalty Spring hiện phải kẹp độ cứng `kStableCap = 0.08 * mEff / h²` để không nổ số. Với chuỗi khối lượng chênh lệch tới **55:1** (`Hook 450 kg ↔ Spreader 1,500 kg ↔ Cargo 25,000 kg`), lực lò xo mềm bị giãn dài hàng chục cm đến >1 m khi chịu tải 25 tấn, rồi tích trữ năng lượng đàn hồi phóng vọt thanh ngáng Spreader nhẹ lên không trung.
- **Giải pháp chuẩn công nghiệp (đã kiểm chứng tồn tại trong `@dimforge/rapier3d-compat` đang cài):**
  - Chuyển sang **Hard Unilateral `RopeJoint` nội sinh của Rapier3D**: `RAPIER.JointData.rope(maxLength, anchorA, anchorB)` — đây là ràng buộc khoảng cách 1 chiều ẩn (`dist <= maxLength`, chỉ khóa khi căng, chùng tự do khi `dist < maxLength`) được giải trực tiếp bằng bộ giải PGS Rust/WASM!
  - Nâng độ chính xác bộ giải Rapier3D (từ mặc định `4/1/1/0.005` lên):
    - `world.numSolverIterations = 16`
    - `world.numInternalPgsIterations = 4`
    - `world.maxCcdSubsteps = 4`
    - `world.integrationParameters.normalizedAllowedLinearError = 0.001` (sai số vị trí 1 mm)

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **YÊU CẦU DUYỆT MỞ KHÓA CÓ KIỂM SOÁT `[LOCK-01]`:**
  - Cần sự đồng ý của Founder để cập nhật **+12 dòng** vào `src/core/physics-world/RapierBackend.js` (tổng **~238 dòng < 250 dòng**):
    1. Trong `init()`: thiết lập `numSolverIterations = 16`, `numInternalPgsIterations = 4`, `maxCcdSubsteps = 4`, `normalizedAllowedLinearError = 0.001` (có tùy chọn cấu hình qua `options`).
    2. Trong `createImpulseJoint()`: thêm nhánh `type === 'rope'` gọi `RAPIER.JointData.rope(maxLength, anchorA, anchorB)`.
    3. Thêm 1 hàm tiện ích `setBodyDamping(bodyId, linear, angular)` để giảm chấn mượt thanh ngáng & kiện hàng khi đang chịu tải treo.
- **CẤM ĐỤNG (Bất khả xâm phạm):**
  - Toàn bộ `[LOCK-02..06]` (`src/core/standards/*`, `firestore.rules`, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`, `src/sim/manifest.js`).
  - Toàn bộ file cũ lớn: `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/` thuần SI (`m, kg, s, N`), **KHÔNG** import DOM, React hay Three.js.
- **Mọi file mới/sửa trong đợt này `< 250` dòng**, giữ xanh 100% toàn bộ **485+ Vitest tests** + **5/5 Playwright E2E** + `architecture:gate` + `vite build`.

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Tính lực căng `tensionN` cho HUD & kiểm tra đứt quá tải `T >= MBL` khi bỏ Penalty Spring:**
   - Vì JS wrapper của Rapier `ImpulseJoint` không trả trực tiếp lực phản ứng `reactionForce`, `TwoWayCableCoupler.js` sẽ tính `tensionN` theo **động lực học cân bằng tải thực + hệ số khuếch đại động (DAF)**:
     - Cáp chùng (`dist < restLengthM - 0.004`) ⇒ `tensionN = 0` tuyệt đối (`slack = true`).
     - Các sợi cáp đang căng trên cùng một vật treo (`cargo` hoặc `spreader_beam`) chia tải trọng thực `m·(g + a_y)` theo đúng phương thẳng đứng `|dir.y|`, phân bố lệch trọng tâm CoG và độ giãn vi mô `ext_i` — đảm bảo tổng thành phần dọc bằng đúng trọng lượng kiện (VD ~20t / ~25t) và nhảy vọt DAF khi đứt 1 nhánh để `DynamicRuptureHandler` bắt `T >= MBL` chính xác!
2. **Sốc giật khi cáp chuyển đột ngột từ chùng sang căng (`slack → taut`):**
   - Dùng **Soft Hoist Ramp** (nội suy mượt vị trí đích `hoist_anchor` với gia tốc/tốc độ tối đa có kiểm soát trong `RiggingMultibodyBridge.setHoistTarget`) + giảm chấn `linearDamping` / `angularDamping` tối ưu cho `hook_block`, `spreader_beam` và `cargo` để thanh ngáng căng đều, không nảy bắn.
3. **Tỷ lệ khối lượng lớn giữa `hook_block` (450 kg) ↔ `spreader_beam` (1,500 kg) ↔ `cargo` (25,000 kg):**
   - Trong `RiggingMultibodyBridge`, tăng khối lượng hiệu dụng của `hook_block` (hoặc gắn thẳng `upper` RopeJoint vào `hoist_anchor` / `hook_block` kèm damping cao + 16 vòng solver × 4 PGS × 6 substeps) để loại bỏ hoàn toàn rung cộng hưởng giữa móc và ngáng.

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Mô phỏng độ giãn đàn hồi vi mô theo đường cong ứng suất-biến dạng phi tuyến của cáp vải mềm riêng so với cáp thép/xích (đợt này mọi nhánh cáp dùng Hard `RopeJoint` `< 1%` độ giãn).
- Ròng rọc trượt liên tục (pulley reeving) cho dây tời nhiều nhánh trên cần trục.

---

## 5. MVP — LỘ TRÌNH 4 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Bổ Sung `RopeJoint` Cứng & Tăng Vòng Lặp Solver (`RapierBackend.js` + `RiggingMultibodyBridge.js`)
- **Sửa (cần Founder duyệt mở khóa `[LOCK-01]`):**
  - `src/core/physics-world/RapierBackend.js` (+12 dòng, tổng **~238 dòng < 250 dòng**):
    - Trong `init()`: cấu hình `world.numSolverIterations = this.solverIterations` (mặc định `16`), `world.numInternalPgsIterations = this.pgsIterations` (mặc định `4`), `world.maxCcdSubsteps = 4`, `world.integrationParameters.normalizedAllowedLinearError = 0.001`.
    - Trong `createImpulseJoint()`: hỗ trợ `type === 'rope'` gọi `RAPIER.JointData.rope(Math.max(0.05, maxLength), anchorA, anchorB)`.
    - Thêm `setBodyDamping(bodyId, linearDamping, angularDamping)`.
  - `src/core/physics-world/RiggingMultibodyBridge.js` (+15 dòng, tổng **~228 dòng < 250 dòng**):
    - Thêm hàm `createRopeJoint({ id, bodyA, bodyB, anchorA, anchorB, maxLength })` và `removeJoint(jointId)`.
    - Thêm **Soft Hoist Ramp** trong `setHoistTarget(pos, { maxSpeedMps, instant })` để chuyển động kéo tời luôn mượt, không teleport làm giật `RopeJoint`.
    - Tăng độ ổn định khớp treo `hook_block` (tăng damping + khối lượng cụm puly móc hợp lý cho tải nặng) chống rung cộng hưởng với Spreader.
- **CẤM đụng:** `[LOCK-02..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/unified_multibody_physics.test.js test/solid_stacking_and_gravity.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Thay Thế Penalty Spring Bằng Hard `RopeJoint` Trong `TwoWayCableCoupler.js`
- **Sửa:**
  - `src/rigging/TwoWayCableCoupler.js` (tổng **~235 dòng < 250 dòng**):
    - Trong `registerCableLink(...)`: gắn trực tiếp 1 **Rapier3D `RopeJoint`** (`jointId = 'rope_' + id`) với `maxLength = restLengthM` giữa `bodyA` và `bodyB` tại đúng `localAnchorA / localAnchorB`.
    - **Loại bỏ hoàn toàn** lực lò xo mềm `addForceAtPoint` kéo giãn dài (không còn `kStableCap` bungee spring!).
    - Trong `solveSubstep(h)`: đo khoảng cách thật `dist = |worldB - worldA|`, đánh dấu `slack = dist < restLengthM - 0.004`; với các nhánh đang căng (`!slack`), tính lực căng động lực học `tensionN` / `tensionT` (phân bố đúng trọng lượng vật treo `cargo`/`spreader_beam` theo phương thẳng đứng + vị trí lệch CoG + xung giật tốc độ tương đối `vRel` khi đứt nhánh) để cấp chuẩn cho HUD, PBR và `DynamicRuptureHandler`.
    - Trong `detachCableLink(id)`: gọi `this.bridge.removeJoint(link.jointId)` lập tức để xóa `RopeJoint` ngay trong sub-step đó!
- **CẤM đụng:** `CableDynamicsXPBD.js`, `[LOCK-02..06]`, `beams_seed.js`, `hoist_contacts.js`.
- **Kiểm tra xong:** `npx vitest run test/unified_multibody_physics.test.js test/solid_stacking_and_gravity.test.js test/rigging_physics_and_alarms.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Chống Bắn Ngáng & Dập Vung Vẩy Phi Thực Tế (`Anti-Bounce & Hoist Ramp` + Đồng Bộ XPBD)
- **Sửa:**
  - `src/rigging/UnifiedPhysicsRuntime.js` (tổng **~242 dòng < 250 dòng**):
    - Dùng Soft Hoist Ramp khi đẩy `phy.hookTarget` vào `bridge.setHoistTarget(...)` (khởi tạo khớp đúng vị trí hiện tại không giật khung 0).
    - Tự động nâng nhẹ giảm chấn (`linearDamping`, `angularDamping`) của `spreader_beam` và `cargo` khi đang treo trên cáp căng (và trả về giảm chấn tự nhiên khi đứt cáp rơi tự do) để thanh ngáng lên êm, cân bằng tĩnh nhanh, không vung vẩy.
    - Khi nhánh cáp đang căng (`!link.slack && !link.broken`), đồng bộ 2 đầu dây XPBD bám khít `worldAnchorA/B` (vẽ căng thẳng tắp đúng chiều dài `L0` của `RopeJoint`, không võng giả hay giãn dài).
  - `src/rigging/DynamicRuptureHandler.js` (+6 dòng, tổng **~170 dòng < 250 dòng**):
    - Khi có nhánh cáp đứt, hạ `linearDamping`/`angularDamping` của vật liên quan về mức rơi tự do thực (`0.15 / 0.25`) để vật lật/rơi thật không bị dính nhớt.
- **CẤM đụng:** `[LOCK-02..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/unified_multibody_physics.test.js test/solid_stacking_and_gravity.test.js` + `npm run architecture:gate`.

### [x] Bước 4: Golden Test Khóa Cứng Độ Giãn Cáp `< 1%` (`test/inextensible_cable_lift.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/inextensible_cable_lift.test.js` (**~175 dòng < 250 dòng**, `@purpose: Bộ Golden Tests kiểm chứng Hard RopeJoint không giãn thun (< 1% độ giãn) khi nâng kiện 25 tấn qua Spreader 1.5 tấn, chống bắn ngáng Spreader và xóa RopeJoint tức thì khi đứt cáp`):
    1. **Test 1 — Nhấc kiện 25 tấn qua Spreader 1.5 tấn (Độ giãn `< 1%`):** Kéo móc lên mượt 4 m trong 240 khung hình → tại **mọi khung hình đang chịu tải**, kiểm tra khoảng cách thực tế giữa 2 đầu neo của toàn bộ cáp (`upper_0`, `upper_1`, `leg_0..3`) **tuyệt đối `<= restLengthM * 1.01` (độ giãn `< 1%`)**, và kiện 25 tấn lên khỏi mặt đất > 2.5 m!
    2. **Test 2 — Chống bắn ngáng & chống vung vẩy (No Shoot-Up / No Bounce):** Vận tốc dọc tối đa `|vy|` của `spreader_beam` trong quá trình nâng êm **không vượt quá `2.5x` tốc độ tời**; góc nghiêng cuối cùng của Spreader hội tụ ổn định (`< 3°`), không dao động vung vẩy.
    3. **Test 3 — Đứt 1 sợi cáp (Xóa `RopeJoint` tức thì):** Gọi `detachCableLink` / `queueManualCut('leg_0')` → xác nhận `RopeJoint` bị gỡ khỏi Rapier3D ngay lập tức, kiện hàng nghiêng/rơi tự do đúng vật lý, và các sợi còn lại không bị giãn > 1%.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **79 file / 488+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js e2e/saas-accessibility.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
