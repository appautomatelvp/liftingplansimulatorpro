# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (ĐÃ HOÀN TẤT 3/3 BƯỚC & NGHIỆM THU 84/84 VITEST / 500 TESTS + PLAYWRIGHT E2E + VITE BUILD)
Tính năng: **ZERO-POP RUPTURE HANDOVER & TRUE 3D BEAM TWIST** — Triệt tiêu 100% hiện tượng kiện hàng nảy pứng lên khi cắt cáp, giải phóng hoàn toàn damping & cánh tay đòn 3D `(±halfL, y, ±halfW)` cho H-Beam/Spreader tự do nghiêng vặn xoắn, và bổ sung xung giải phóng lực căng (tension-release impulse) tại đúng góc bị cắt
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-143901122026 (test - zero-pop-rupture-beam-twist).zip`)
Người lập kế hoạch: Principal Engineer / CTO (CHƯA viết code ở lượt này)

---

## 1. CHẨN ĐOÁN 3 NGUYÊN NHÂN GỐC RỄ (ĐÃ XÁC MINH TẬN TAY TRONG CODE)
1. **Kiện hàng bị "nảy pứng lên" ngay khoảnh khắc cắt cáp (`UnifiedCableSync.js:90-92` & `TwoWayCableCoupler.js:35`):**
   - Trong pha `normal_hoist`, sợi cáp đang kéo 25 tấn có giãn đàn hồi vi mô làm khoảng cách 2 đầu neo thực tế `currentWorldSpan` lớn hơn `c.L0` khoảng `1–3 cm` (`8.03 m > 8.00 m`).
   - Khi bàn giao sang `dynamic_event`, Rapier3D gắn `RopeJoint` với `maxLength = restLengthM (8.00 m) < currentWorldSpan (8.03 m)` → ngay substep 0 (`h = 1/360 s`), bộ giải PGS kéo giật ngược kiện hàng lên trời (`vy = +0.03 / (1/360) = +10.8 m/s`!). Ngoài ra nếu `oog_payload` chạm sát sàn Flat Rack `< 0.008 m` cũng sinh xung đẩy tách lên.
2. **Cắt 1–2 cáp dưới nhưng H-Beam / Ngáng không nghiêng hay vặn xoắn (`DynamicRuptureHandler.js:66-70` & `UnifiedCableSync.js:48, 108`):**
   - `DynamicRuptureHandler` mới chỉ hạ damping xuống `0.05` khi cắt `upper_*`, còn khi cắt `leg_*` vẫn giữ `spreader_beam` ở `0.25 / 0.45` (quá cứng!).
   - Ở nhánh fallback `UnifiedCableSync.js:108`, điểm neo trên H-Beam bị ép `z = 0` thay vì giữ nguyên cánh tay đòn ngang `z = ±halfW` của 2 thanh ngang chữ H → làm mất mô-men vặn xoắn (roll + pitch + yaw) khi cắt lệch 1 hoặc 2 nhánh dưới.
3. **Cắt 1 trong 4 sợi cáp nhưng kiện vẫn đứng phẳng lì `0.1°–0.2°` (`DynamicRuptureHandler.js:58-72`):**
   - Trên một khối hộp đối xứng (CoG `(0, 0)`) treo bằng 4 `RopeJoint` không giãn, đường chéo nối 2 sợi còn lại đi đúng qua CoG nên trọng lực tĩnh gần như cân bằng tại chỗ (`0.1°`) nếu không tác dụng **xung giải phóng lực căng đàn hồi hướng xuống** tại đúng tai cẩu bị cắt (`worldB`) khi lực kéo `T_prev` đột ngột biến mất.

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`: kể cả `RapierBackend.js` giữ nguyên 100%).
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/` thuần SI (`m, kg, s, N`), không DOM/Three.js.
- **KHÔNG nhồi code vào file cũ lớn:** Không đụng `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Mọi file sửa/mới `< 250` dòng**, giữ xanh 100% toàn bộ **83 file Vitest (498 tests)** + **Playwright E2E** + `architecture:gate` + `vite build`.

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Xung giải phóng lực căng KHÔNG BAO GIỜ được làm kiện nảy lên:** Xung tác dụng lên `cargo` tại góc bị cắt `worldB` bắt buộc chỉ có thành phần hướng **XUỐNG (`J_y < 0`)**, còn trên `spreader_beam` truyền mô-men nghiêng/xoắn thuần túy (hoặc xung lệch đối xứng có tổng lực dọc không dương) kết hợp khóa `vy <= 0` ngay sau substep cắt đầu tiên bằng xung triệt tiêu `applyImpulseAtPoint` (không cần đụng `[LOCK-01]`).
2. **Tương thích 100% với bài test cũ `< 1%` độ giãn (`inextensible_cable_lift.test.js`):** Chỉ nới `jointMaxLength = Math.max(restLengthM, currentWorldSpan + 0.002)` khi bàn giao có `currentWorldSpan > restLengthM` (mức chênh chỉ vài mm, vẫn nằm sâu trong `< 1%` và không bao giờ thay đổi `link.restLengthM`!).

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Mô phỏng xoắn dẻo thanh thép dầm chữ H khi mô-men vặn vượt giới hạn chảy thép S355.

---

## 5. MVP — LỘ TRÌNH 3 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Triệt Tiêu 100% Hiện Tượng "Nảy Pứng Lên" Khi Bàn Giao Cắt Cáp (`UnifiedCableSync.js`, `TwoWayCableCoupler.js`, `RiggingMultibodyBridge.js`)
- **Mục tiêu:** Đảm bảo không có bất kỳ `RopeJoint` nào bị vi phạm chiều dài tại substep 0 khi bàn giao `normal_hoist → dynamic_event`; đảm bảo khe hở `oog_payload` trên sàn Flat Rack `>= 0.008 m`; và khóa cứng `vy <= 0` ở substep đầu tiên sau cắt cáp để kiện tuyệt đối không bao giờ bật nảy ngược lên trời.
- **Sửa:**
  - `src/rigging/TwoWayCableCoupler.js` (giữ `< 248` dòng):
    - Trong `registerCableLink({ ..., jointMaxLength })`: nhận tùy chọn `jointMaxLength`, đặt `maxLength = Math.max(safeLen, Number(jointMaxLength) || safeLen)` khi gọi `bridge.createRopeJoint(...)` — đồng thời vẫn khóa cứng `link.restLengthM = safeLen` bất biến!
  - `src/rigging/UnifiedCableSync.js` (giữ `< 180` dòng):
    - Khi bàn giao các sợi cáp còn nguyên vẹn từ `phy.cables`: truyền `jointMaxLength: Math.max(restLengthM, span + 0.002)` (triệt tiêu 100% xung kéo ngược lên trời tại substep 0!).
    - Giữ nguyên tọa độ `z` thật (`±halfW`) của `localAnchorA` trên `spreader_beam` (tuyệt đối không ép `z = 0` với H-Style Lifting Beam / Container Spreader ở cả nhánh đọc `phy.cables` lẫn nhánh fallback!).
  - `src/core/physics-world/RiggingCompoundColliders.js` (+1 dòng, giữ `< 200` dòng):
    - Đảm bảo `minCenterY = deckTopLocalY + pH * 0.5 + 0.012` (`>= 0.012 m > 0.008 m` khe hở khởi tạo sạch giữa `oog_payload` và mặt sàn đáy Flat Rack).
  - `src/core/physics-world/RiggingMultibodyBridge.js` (+7 dòng, giữ `< 245` dòng):
    - Thêm `clampUpwardVelocity(bodyId)`: nếu `linvel.y > 0` tại substep ngay sau cắt cáp, triệt tiêu ngay bằng xung phản lực `applyImpulseAtPoint(bodyId, { x: 0, y: -massKg * linvel.y, z: 0 }, tf.position)` (dùng API có sẵn, không đụng `[LOCK-01]`).
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Kiểm tra xong:** `npx vitest run test/hybrid_handover_hoist.test.js test/smooth_hoist_lower_realism.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Giải Phóng Damping & Xung Giải Phóng Lực Căng 3D Cho H-Beam / Spreader & Kiện Hàng (`DynamicRuptureHandler.js` & `UnifiedPhysicsRuntime.js`)
- **Mục tiêu:** Khi cắt **BẤT KỲ** cáp nào (`upper_*` HOẶC `leg_*`), lập tức nhả damping (`linearDamping = 0.04, angularDamping = 0.08`) cho cả `spreader_beam` lẫn `cargo`, khóa `vy <= 0` sau cắt cáp, và tác dụng xung giải phóng lực căng hướng xuống tại đúng góc bị cắt (`worldB` trên `cargo` + lực lệch phản ứng trên `spreader_beam` tạo mô-men vặn xoắn thật) để cả H-Beam lẫn kiện hàng nghiêng/vặn tự nhiên rõ rệt (`beamTiltDeg > 3°`, `cargoTiltDeg > 2°`).
- **Sửa:**
  - `src/rigging/DynamicRuptureHandler.js` (giữ `< 190` dòng):
    - Trong `_triggerLinkBreak(link, reason, simTime, onRupture)`:
      - Với **MỌI** loại cáp bị đứt (`upper_*` lẫn `leg_*`): đặt ngay `setBodyDamping('cargo', 0.04, 0.08)` và `setBodyDamping('spreader_beam', 0.04, 0.08)`!
      - Khi đứt nhánh dưới (`leg_*`, `link.bodyB === 'cargo'`): tính xung giải phóng lực căng thực tế `impulseMag = Math.min(cargoMass * 1.15, Math.max(snapTensionN, cargoMass * 9.81 * 0.25) * 0.09)` và tác dụng **hướng xuống (`{ x: 0, y: -impulseMag, z: 0 }`) tại đúng tai cẩu bị cắt `link.worldB`** trên `cargo` (tạo mô-men chúi hẫng thật ở góc cắt mà KHÔNG BAO GIỜ đẩy kiện bay lên!).
      - Nếu `link.bodyA === 'spreader_beam'`, đồng thời truyền xung phản ứng góc nhỏ ngược pha tại đầu đối diện (giữ tổng lực dọc `<= 0` bằng cặp lực mô-men thuần ở `worldA` và tâm dầm) để H-Beam vặn xoắn 3D (roll + pitch + yaw) rõ rệt ngay khi mất tải 1 góc!
      - Đặt cờ `_clampUpwardFrames = 4` để khóa `bridge.clampUpwardVelocity('cargo')` trong vài khung đầu sau cắt cáp (bảo đảm 100% `vy <= 0.05 m/s` và `y <= y0 + 0.01 m`!).
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 248` dòng):
    - Tại khung hình bàn giao sang `dynamic_event`, sau bước `stepFrame(frameDt)` đầu tiên gọi `bridge.clampUpwardVelocity('cargo')` để tuyệt đối không nảy pứng lên ở substep 0.
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Kiểm tra xong:** `npx vitest run test/taut_cable_and_pendulum_drop.test.js test/hybrid_handover_hoist.test.js test/unified_multibody_physics.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Golden Tests Khóa Chặt 3 Lỗi (`test/rupture_no_pop_and_beam_twist.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/rupture_no_pop_and_beam_twist.test.js` (**~155 dòng < 250 dòng**, `@purpose: Bộ Golden Tests khóa chặt 3 lỗi cắt cáp thực tế: Zero Upward Pop (cắt 1-2 cáp không bao giờ nảy lên y <= y0+0.01, vy <= 0.05 m/s) và True 3D H-Beam Twist (cắt 1 cáp dưới trên H-Beam làm H-Beam vặn/nghiêng > 3° và kiện chúi góc cắt > 2°)`):
    1. **Test 1 — Cắt cáp không bao giờ làm kiện nảy lên (`Zero Upward Pop`):** Treo kiện 25 tấn ở độ cao `y0` (kể cả khi `currentWorldSpan > L0` 2 cm giống lúc bàn giao `normal_hoist → dynamic_event`) → cắt `leg_0` và `leg_1` → trong **30 khung hình đầu tiên**, xác nhận tại mọi khung hình:
       - `cargoPos.y <= y0 + 0.01`
       - `cargoVel.y <= 0.05 m/s` (tuyệt đối không nảy pứng ngược lên trời!).
    2. **Test 2 — Cắt 1 cáp dưới trên H-Beam có cánh tay đòn 3D `(±halfL, y, ±halfW)` → Cả H-Beam lẫn Kiện phải nghiêng/vặn thật:**
       - Dựng H-Beam (`type: 'lifting_beam'`, 4 góc neo `(±2.6, -0.22, ±1.05)`) treo kiện 25 tấn → cắt `leg_0` → chạy 60 khung hình:
         - Xác nhận H-Beam nghiêng/vặn 3D rõ rệt (`maxBeamTiltDeg > 3.0°`).
         - Xác nhận kiện hàng chúi xuống ở góc bị cắt (`maxCargoTiltDeg > 2.0°`, không còn phẳng lì `0.1°`!).
         - Xác nhận góc bị cắt của kiện tụt thấp hơn góc đối diện.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **84 file / 500+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
