# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 3/3 bước — 82/82 file Vitest / 496/496 tests + architecture:gate + vite build + check:dist + Playwright xanh 100%)
Tính năng: **STABLE CRANE HOISTING & ZERO FALSE SLACK** — Loại bỏ nút thắt tỷ lệ khối lượng 3 tầng, xóa `linearDamping` ghì trục rơi Y, thêm vùng trễ chống nhấp nháy Căng/Chùng (Hysteresis), lọc thông thấp EMA triệt tiêu báo quá tải ảo `1515%–2722%` và cân bằng đối xứng Spreader khi hạ chạm sàn `0.0°`
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-140201122026 (test - stable-hoist-zero-false-slack).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 3/3 bước sau khi Founder duyệt)

---

## 1. CHẨN ĐOÁN CHÍNH XÁC 4 NGUYÊN NHÂN GỐC RỄ (ĐÃ XÁC MINH TRONG CODE)
1. **`linearDamping` cao (`0.85–2.4`) ghì trục rơi Y chống lại trọng lực (`UnifiedPhysicsRuntime.js:154-160`):**
   - Trong Rapier3D, `linearDamping` hãm cả trục dọc Y (`a_drag = -damping * vy`). Khi bấm Hạ, thanh ngáng `spreader_beam` (`linearDamping = 2.4`) và kiện hàng `cargo` (`0.85–1.8`) bị ghì rơi chậm hơn tốc độ hạ móc → khoảng cách `dist` tụt xuống dưới `0.995 * L0` giữa không trung gây **chùng cáp ảo**, rồi lại giật căng trở lại ở khung sau!
2. **Nút thắt chuỗi 3 thân động (`hoist_anchor → SphericalJoint → hook_block → RopeJoint → spreader_beam → RopeJoint → cargo`):**
   - Nối tiếp 2 thân động nhẹ (`hook_block` + `spreader_beam`) phía trên kiện 25 tấn tạo dao động cộng hưởng PGS vi mô (`±6–8 mm`) cắt qua ngưỡng `0.995 * L0`. Chuyển `hook_block` thành **Kinematic (`kinematicPosition`)** đồng bộ trực tiếp trong `_advanceHoistSubstep` sẽ bỏ hẳn khớp động trung gian ở móc (còn đúng 2 tầng vững chắc, vẫn tương thích 100% với mọi bài test cũ truyền `bodyA: 'hook_block'`).
3. **Báo quá tải ảo `1515% – 2722%` (`TwoWayCableCoupler.js:138-153`):**
   - Do nhân chồng 3 hệ số nhạy nhiễu bước con `h = 1/360 s`: `rawAy` (`+24 m/s²` = `3.4× g`) × `stretchBias` (`4×`) × `dafShock` (`3.2×`) = **`43.5×` tải tĩnh** khi chỉ đang bấm Hạ/Kéo bình thường!
4. **Spreader nghiêng lệch hẳn 1 bên khi kiện chạm sàn `0.0°` (`UnifiedCableSync.js:48-55`):**
   - Khi khởi tạo từ trạng thái khung hơi lệch, `localAnchorA` hai đầu trái/phải trên `spreader_beam` thừa hưởng chênh lệch tọa độ `y` hoặc `|x|` khiến khi hạ kiện đối xứng chạm sàn phẳng `0.0°`, 1 đầu Spreader hạ trước còn đầu kia bị treo cao hơn.

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`: kể cả `RapierBackend.js` giữ nguyên 100%).
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/RiggingMultibodyBridge.js` thuần SI (`m, kg, s, N`), không DOM/Three.js.
- **KHÔNG nhồi code vào file cũ lớn:** Không đụng `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Mọi file sửa/mới `< 250` dòng**, giữ xanh 100% toàn bộ **81 file Vitest (494 tests)** + **Playwright E2E** + `architecture:gate` + `vite build`.

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Chống lắc ngang X/Z khi hạ `linearDamping <= 0.05`:**
   - Khi hạ `linearDamping` của `cargo` và `spreader_beam` xuống `0.04` (để trục dọc Y rơi hoàn toàn theo trọng lực `9.81 m/s²` bám sát 100% tốc độ hạ móc), bổ sung **lực giảm chấn ngang thuần X/Z** (`F_x = -c_xz * vx`, `F_z = -c_xz * vz`, **`F_y = 0` tuyệt đối!**) kết hợp `angularDamping` (`1.4` cho `cargo`, `2.6` cho `spreader_beam`) để chống đung đưa con lắc mà không hề ghì trục rơi Y!
2. **Giữ nguyên phát hiện DAF thật khi đứt cáp (`test/unified_multibody_physics.test.js` Test 2):**
   - Chỉ áp dụng bộ lọc thông thấp EMA êm (`maxTension < 1.35×` tải tĩnh) khi **chưa có cáp nào đứt (`!anyRupture`)**; hễ có sự kiện đứt/cắt cáp (`anyRupture === true`), tắt EMA chậm để giữ nguyên xung khuếch đại động DAF thật (`> 1.25×`) trên các nhánh còn sống!

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Lực cản khí động học theo tiết diện từng mặt phẳng khi hạ cẩu ngoài trời gió bão cấp 10.

---

## 5. MVP — LỘ TRÌNH 3 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Loại Bỏ Nút Thắt Chuỗi 3 Tầng & Xóa `linearDamping` Ghì Trục Rơi Y (`RiggingMultibodyBridge.js` & `UnifiedPhysicsRuntime.js`)
- **Mục tiêu:** Đưa móc cẩu (`hook_block` / `hoist_anchor`) thành thân Kinematic trực tiếp gánh đầu trên của `upper_*` (loại bỏ dao động cộng hưởng 3 tầng); khóa `linearDamping <= 0.05` trên trục Y khi treo trên không để trọng lực `9.81 m/s²` kéo kiện 25t & Spreader 1.5t bám khít 100% tốc độ hạ tời; dùng giảm chấn ngang X/Z thuần túy (`F_y = 0`) + `angularDamping` để chống lắc.
- **Sửa:**
  - `src/core/physics-world/RiggingMultibodyBridge.js` (giữ `< 230` dòng):
    - Chuyển `hook_block` sang `type: 'kinematicPosition'` (di chuyển mượt cùng `hoist_anchor` trong `_advanceHoistSubstep`, bỏ khớp `joint_hoist_hook` trung gian) → đầu trên của mọi `upper_*` / `leg_*` gắn trực tiếp vào điểm neo Kinematic của tời, triệt tiêu hoàn toàn nút thắt tỷ lệ khối lượng 55:1!
    - Đặt `linearDamping: 0.04` mặc định cho cả `spreader_beam` và `cargo` (và `angularDamping: 2.2` cho `spreader_beam`, `1.2` cho `cargo`).
    - Trong `_stepSubstep`: khi chưa đứt cáp, cộng thêm **lực cản ngang thuần X/Z** (`F_x = -c * m * vx`, `F_z = -c * m * vz`, **`F_y = 0`**) lên `spreader_beam` và `cargo` để chống lắc ngang mà không hề ghì rơi theo trục Y!
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 230` dòng):
    - **CẤM đặt `linearDamping > 0.05` khi đang lơ lửng trên không (`!cargoOnFloor`)**: giữ `linearDamping = 0.04` cho cả `cargo` và `spreader_beam` (chỉ tăng `angularDamping` lên `3.8` / `2.4` và chỉ thêm `linearDamping` nhẹ cho `cargo` sau khi `cargoOnFloor === true`).
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Kiểm tra xong:** `npx vitest run test/inextensible_cable_lift.test.js test/taut_cable_and_pendulum_drop.test.js test/arc_length_invariance.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Chống Nhấp Nháy Căng/Chùng (Hysteresis), Lọc EMA Triệt Tiêu Quá Tải Ảo `2722%` & Khóa Đối Xứng 4 Cáp Dưới (`TwoWayCableCoupler.js` & `UnifiedCableSync.js`)
- **Mục tiêu:** Cáp đang căng trên không không bao giờ nhấp nháy bẻ cong giữa trời; lực căng hiển thị ổn định `~100%` tải tĩnh (không bao giờ nhảy `1515%–2722%` khi chỉ hạ/kéo bình thường); khi kiện phẳng `0.0°` chạm sàn, Spreader hạ cân đối 2 bên bằng nhau tuyệt đối.
- **Sửa:**
  - `src/rigging/TwoWayCableCoupler.js` (giữ `< 248` dòng):
    - **Vùng trễ Hysteresis (`_slackSubsteps`):**
      - Cáp đang căng (`!link.slack`) chỉ chuyển sang `slack = true` khi:
        - `bodyB` đã chạm sàn (`onFloor === true`) VÀ `dist < restLengthM * 0.995`, **HOẶC**
        - `dist < restLengthM * 0.985` liên tục **`>= 18` substeps** (tương đương **3 khung hình 60Hz** liên tiếp!).
      - Khi đang trong vùng trễ (vẫn giữ `!link.slack`), không đánh dấu chùng giả giữa không trung!
    - **Bộ lọc thông thấp EMA cho `tensionN` (khi `!anyRupture`):**
      - Khi không có cáp đứt (`!anyRupture`): bỏ hoàn toàn hệ số khuếch đại `vRel` / `stretchBias` / `rawAy` quá đà; tính tổng tải dọc êm `carriedKg * clamp(9.81 + smoothAy, 8.2, 11.4) * floorFactor + lowerPullN`, chia đều theo phương thẳng đứng `|dir.y|` (kèm phân bố CoG hình học tự nhiên) rồi lọc EMA (`0.82 * prev + 0.18 * target`, chỉ bám `~1.00–1.25×` tải tĩnh!).
      - Khi có cáp đứt (`anyRupture === true`): mở lại tính xung khuếch đại DAF thật (`> 1.25×`) để `DynamicRuptureHandler` kiểm tra quá tải `T >= MBL` chuẩn xác.
  - `src/rigging/UnifiedCableSync.js` (giữ `< 155` dòng):
    - Bổ sung bước chuẩn hóa đối xứng tọa độ neo `localAnchorA` trên `spreader_beam` cho 2 cáp trên (`upper_0/1`: `x = ±avgHalfX, y = avgY, z = 0`) và 4 cáp dưới (`leg_0..3`: cùng `|x| = avgHalfX`, cùng `y = avgY`, cùng phía `±X/±Z`) khi cấu hình đối xứng (`|L0_left - L0_right| < 0.01`) để khi hạ kiện phẳng `0.0°` chạm sàn, Spreader hạ ngang cân đối tuyệt đối 2 đầu (`|yLeft - yRight| < 0.15 m`, `< 5°`).
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Kiểm tra xong:** `npx vitest run test/unified_multibody_physics.test.js test/inextensible_cable_lift.test.js test/arc_length_invariance.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Golden Test Thao Tác Kéo/Hạ Cơ Bản (`test/smooth_hoist_lower_realism.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/smooth_hoist_lower_realism.test.js` (**~155 dòng < 250 dòng**, `@purpose: Bộ Golden Tests kiểm chứng thao tác Hạ/Kéo cơ bản 25 tấn: hạ giữa trời không chùng cáp ảo, không nghiêng (< 3°), không quá tải giả (< 1.35x tải tĩnh), và chạm đất 0.0° thanh Spreader hạ cân đối 2 đầu (< 0.15m, < 5°)`):
    1. **Test 1 — Hạ kiện 25 tấn từ độ cao 4 m xuống 1 m (chưa chạm đất) trong 180 khung hình (`0.85 m/s`):**
       - Tại **100% khung hình** (sau khi ổn định 10 khung khởi động):
         - Toàn bộ 6 sợi cáp (`upper_0..1` & `leg_0..3`) đều căng (`slack === false`, không chùng võng giữa trời!).
         - Kiện hàng giữ thăng bằng (góc nghiêng `< 3°`).
         - Lực căng mỗi nhánh ổn định, **tuyệt đối không có đỉnh quá tải giả** (`maxTensionT < 1.35 * staticTensionT` cho cả cáp trên lẫn cáp dưới).
    2. **Test 2 — Hạ tiếp cho kiện chạm sàn `0.0°` và hạ móc thêm 1 m:**
       - Chênh lệch độ cao 2 đầu thanh ngáng Spreader **`|leftEndY - rightEndY| < 0.15 m`**, góc nghiêng Spreader **`< 5°`**.
       - Độ dài thực & độ chùng 2 bên trái/phải của 4 sợi cáp dưới cân đối (`|distLeft - distRight| < 0.15 m`), tổng chiều dài cung vẽ vẫn bảo toàn trong `[0.98 * L0, 1.01 * L0]`.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **82 file / 496+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
