# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 3/3 bước — 81/81 file Vitest / 494/494 tests + architecture:gate + vite build + check:dist + Playwright xanh 100%)
Tính năng: **STRICT ARC-LENGTH CONSERVATION & SMOOTH TOUCHDOWN** — Bảo toàn tổng chiều dài cung dây 100% (`sum(|P[i+1]-P[i]|) === L0`, xóa sạch lỗi cáp co ngắn như thanh ăng-ten) và chống bật dựng đứng Spreader 45° khi hạ kiện chạm đất
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-134001122026 (test - arc-length-invariance-touchdown).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 3/3 bước sau khi Founder duyệt)

---

## 1. CHẨN ĐOÁN 3 NGUYÊN NHÂN GỐC RỄ (ĐÃ BẮT TẬN TAY TRONG CODE)
1. **Lỗi #1 — Cáp tự rút ngắn như thanh ăng-ten khi Hạ/Kéo (`draw_update.js:243-257` & `TwoWayCableCoupler.js`):**
   - Trong `src/sim/rigging/draw_update.js:245` và `249`, `upperCarryingGear` và `lowerCarryingSuspendedLoad` chỉ kiểm tra `cargoSuspended && actualTension > 0.05` mà **không kiểm tra `chord >= workLen * 0.995`**. Do đó khi hạ móc xuống làm `dist < L0`, nhánh vẽ thẳng vẫn chạy và vẽ một đoạn thẳng ngắn hơn `L0`!
   - Trong `TwoWayCableCoupler.syncXpbdVisuals`, khi cáp vừa chuyển từ căng sang chùng (`dist < restLengthM * 0.995`), chuỗi XPBD xuất phát từ đường thẳng nên những khung đầu tiên tổng chiều dài cung dây bị hụt so với `L0` nếu không có bước chiếu bảo toàn chiều dài cung dây (Arc-Length Conservation Catenary/XPBD).
2. **Lỗi #2 — Kiện chạm đất làm Spreader bật dựng đứng 45° & cáp dưới dài thò ra (`beams_seed.js:238` + `UnifiedPhysicsRuntime.js`):**
   - **Lỗ hổng `phy.rigLive = false`:** Khi `UnifiedPhysicsRuntime.stepFrame` nhận quyền và `return` sớm (bỏ qua `runXpbdFrame`), biến `phy.rigLive` vẫn giữ `false`! Vì thế 1 ms sau, `telemetry.js:124` gọi `applyBeamVisuals()` (`beams_seed.js:238`: `if (!phy.rigLive) seedBeamsFromKinematic();`) và **ghi đè ngược `phy.beams[0].x / .q`** ngay sau lưng Rapier3D!
   - Khi kiện hàng hạ chạm sàn `y = 0`, va đập nảy + giảm chấn xoay thấp khi cáp chùng (và xung đột với `seedBeamsFromKinematic` khi `finishSmoothSetDown` bật lại `poseLock`) làm Spreader bật dựng 45° và kéo giãn hình ảnh 2 sợi cáp dưới.
3. **Bất biến chiều dài `L0`:** Khi `UnifiedPhysicsRuntime` đang nắm quyền điều khiển `Kéo / Hạ / Hạ đất`, tuyệt đối không cho phép bất kỳ hàm nào ghi đè hay rút ngắn `restLengthM` / `c.L0`.

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`: kể cả `RapierBackend.js` và `beams_seed.js` giữ nguyên 100%).
- **Physics Quarantine tuyệt đối:** `src/core/physics-world/` thuần SI (`m, kg, s, N`), không DOM/Three.js.
- **KHÔNG nhồi code vào file cũ lớn:** Không đụng `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`; chỉ sửa rất mỏng (`<= 10` dòng) ở `src/sim/rigging/draw_update.js`.
- **Mọi file mới/sửa `< 250` dòng:** Tách hàm tính đường cong võng bảo toàn chiều dài cung dây (`projectSlackArcLength`) vào helper nhỏ gọn `src/rigging/SlackCatenaryArc.js` (`~85` dòng) để `TwoWayCableCoupler.js` luôn gọn `< 245` dòng!

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Bảo toàn chính xác tổng chiều dài cung dây `sum(|P[i+1] - P[i]|) === L0` (sai số `< 2%`):**
   - Dùng tìm kiếm nhị phân 12 bước (O(1), < 0.05 ms/cáp!) trên biên độ võng trọng lực `sag` của đường cong Catenary/parabolic có va chạm sàn `floorY` & vỏ kiện hàng (`collide`), sau đó chiếu điều chỉnh chiều dài từng đoạn để mọi sợi cáp chùng (`dist < 0.995 * L0`) có tổng chiều dài cung **luôn nằm trong `[0.98 * L0, 1.01 * L0]`** ngay từ khung hình chùng đầu tiên!
2. **Đảm bảo không làm gãy 80 file test cũ (491 tests):**
   - Mọi rule bảo toàn `chord >= workLen * 0.995` trong `draw_update.js` giữ nguyên hành vi hợp lệ cho chế độ cũ (và khóa chặt 100% khi `UnifiedPhysicsRuntime` đang điều khiển).

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Mô phỏng tự cuộn vòng xích chồng nhiều tầng trên mặt đất khi hạ móc sát xuống 0 m.

---

## 5. MVP — LỘ TRÌNH 3 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Bảo Toàn Tổng Chiều Dài Cung Dây 100% (`sum(|P[i+1] - P[i]|) === L0`)
- **Mục tiêu:** Cấm tuyệt đối vẽ đường thẳng khi `dist < restLengthM * 0.995`; mọi sợi cáp chùng đều mang trạng thái `slack = true`, `tensionN = 0`, và đường gấp khúc `worldPts` có tổng chiều dài cung `arcLen` nằm trong `[0.98 * L0, 1.01 * L0]`. Khóa bất biến `restLengthM` / `c.L0` suốt quá trình Kéo / Hạ / Hạ đất.
- **Tạo mới:**
  - `src/rigging/SlackCatenaryArc.js` (**~85 dòng < 250 dòng**, `@purpose: Tính đường cong võng trọng lực bảo toàn tổng chiều dài cung dây 100% (0.98*L0 <= sum(|P[i+1]-P[i]|) <= 1.01*L0) có va chạm sàn/vật thể khi dist < 0.995*L0, chống cáp tự rút ngắn như thanh ăng-ten`):
    - `computePolylineLength(pts)`: tính `sum(|pts[i+1] - pts[i]|)`.
    - `solveArcConservedSlackCurve(a, b, restLengthM, { segments, collide, floorY })`: giải nhanh biên độ võng trọng lực + chiếu bảo toàn chiều dài đoạn sao cho tổng chiều dài cung luôn đạt `restLengthM` (sai số `< 2%`), điểm giữa võng xuống dưới đường thẳng `a → b`, không bao giờ chui xuống dưới sàn `floorY`.
- **Sửa:**
  - `src/rigging/TwoWayCableCoupler.js` (giữ `< 245` dòng):
    - Đổi điều kiện căng nghiêm ngặt trong `solveSubstep(h)` thành **`dist >= link.restLengthM * 0.995`** (hễ `dist < link.restLengthM * 0.995` ⇒ bắt buộc `link.slack = true`, `link.tensionN = 0`, `link.tensionT = 0`, bất kể đang Kéo hay Hạ!).
    - Trong `syncXpbdVisuals(...)`:
      - Chỉ vẽ đường thẳng collinear khi **`!link.broken && !link.slack && span >= link.restLengthM * 0.995 && link.tensionT > 0.05`**.
      - Khi `span < link.restLengthM * 0.995` (chùng!): chạy XPBD + kiểm tra `computePolylineLength(pts)`; nếu chiều dài cung lệch khỏi `[0.985 * L0, 1.01 * L0]` hoặc chưa võng đủ, áp dụng ngay `solveArcConservedSlackCurve(...)` để bảo toàn tổng chiều dài cung 100%!
    - Khóa `Object.defineProperty` / không bao giờ cho phép thay đổi `link.restLengthM` sau khi đăng ký.
  - `src/sim/rigging/draw_update.js` (+10 dòng mỏng tại dòng 243-260 & 342):
    - Khi `window.SafeLiftUnifiedPhysics?.isControlling?.()`:
      - Chỉ cho phép `unifiedTaut = true` khi `chord >= workLen * 0.995 && !cable.slack && (cable.tensionT || 0) > 0.05`.
      - Khi `chord < workLen * 0.995` (chùng!): ép `physicallyTaut = false`, `upperCarryingGear = false`, `lowerCarryingSuspendedLoad = false`, và ưu tiên vẽ thẳng mảng điểm bảo toàn chiều dài cung `cable.xpbdNodes` từ `TwoWayCableCoupler` (đảm bảo trên màn hình Three.js tổng độ dài cung đúng bằng `L0`, không bao giờ rút ngắn thành đường thẳng!).
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/taut_cable_and_pendulum_drop.test.js test/inextensible_cable_lift.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Chống Bật Dựng Đứng Spreader Khi Hạ Kiện Chạm Sàn (`Smooth Touchdown`)
- **Mục tiêu:** Chấm dứt hoàn toàn tình trạng `applyBeamVisuals()` ghi đè ngược `phy.beams[0]` (`phy.rigLive = true`), khớp chính xác 4 sợi cáp dưới cùng phía `(-X/-Z, -X/+Z, +X/-Z, +X/+Z)` không chéo góc, và giữ `spreader_beam` hạ đều nằm ngang êm trên nóc kiện hoặc treo ổn định khi kiện chạm sàn (góc nghiêng `< 15°`, không bao giờ bật dựng đứng 45°).
- **Sửa:**
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 230` dòng):
    - Ngay khi `stepFrame` nắm quyền điều khiển, đặt **`phy.rigLive = true`** (chặn đứng `beams_seed.js:238` gọi `seedBeamsFromKinematic()` ghi đè Spreader!).
    - Khi dựng `spreader_beam`, đọc đúng kích thước `b0.half` (nếu có) + vị trí/góc quay thật `b0.x / b0.q` để 4 điểm neo trên Spreader khớp 1:1 cùng phía với 4 tai cẩu trên kiện hàng.
    - **Smooth Touchdown:** Khi kiện hàng chạm sàn (`onFloor === true` hoặc `phy.groundClearance <= 0.05`) và chưa có cáp nào đứt, giữ giảm chấn ổn định cho `spreader_beam` (`linearDamping = 1.8`, `angularDamping = 3.8`) và `cargo` (`linearDamping = 1.6`, `angularDamping = 2.4`) để hạ chạm sàn êm như ngoài đời, tuyệt đối không bật nảy dựng đứng Spreader lên trời.
  - `src/rigging/UnifiedCableSync.js` (giữ `< 145` dòng):
    - Xác minh và đảm bảo trong cả nhánh đọc `phy.cables` lẫn nhánh fallback, 4 sợi `leg_0..3` luôn neo đúng cùng phía X với tai cẩu (`anchorA.x` cùng dấu `anchorB.x`), tuyệt đối không bắt chéo 2 đầu Spreader.
    - Không bao giờ sửa `simCable.L0` trong lúc đồng bộ.
  - `src/core/physics-world/RiggingMultibodyBridge.js` (+2 dòng mỏng, giữ `< 220` dòng):
    - Giảm độ nảy chạm sàn `restitution` của `floor` và `cargo` về `0.04` (thép/bê tông cầu cảng thực tế, triệt tiêu bật nảy khi hạ 25 tấn chạm sàn!).
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`.
- **Kiểm tra xong:** `npx vitest run test/solid_stacking_and_gravity.test.js test/inextensible_cable_lift.test.js test/taut_cable_and_pendulum_drop.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Golden Test Khóa Cứng Bảo Toàn Chiều Dài Cung Dây (`test/arc_length_invariance.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/arc_length_invariance.test.js` (**~165 dòng < 250 dòng**, `@purpose: Bộ Golden Tests kiểm chứng bảo toàn tổng chiều dài cung dây 100% (0.98*L0 <= arcLen <= 1.01*L0) khi hạ móc chùng dây và Smooth Touchdown 25t không bật dựng Spreader (< 15 deg)`):
    1. **Test 1 — Hạ móc làm cáp chùng (`dist < L0`) → Bảo toàn 100% chiều dài cung dây:** Nâng kiện 25 tấn lên rồi hạ móc xuống `2.5 m` (làm cả cáp trên lẫn cáp dưới đều có `dist < 0.995 * L0`) → đo `arcLen = sum(|pts[i+1] - pts[i]|)` cho từng sợi `upper_0..1` và `leg_0..3`:
       - Xác nhận **`0.98 * L0 <= arcLen <= 1.01 * L0`** (tuyệt đối không co ngắn thành đường thẳng!).
       - Xác nhận `link.slack === true`, `link.tensionN === 0`, và điểm giữa dây võng thấp hơn trung điểm đường thẳng nối 2 đầu neo (`midPt.y < chordMidY - 0.15`).
    2. **Test 2 — Hạ kiện 25 tấn chạm sàn (`Smooth Touchdown`) + tiếp tục hạ móc 1.5 m:** Hạ kiện 25 tấn từ độ cao 3 m xuống chạm sàn `y = 0` và hạ tiếp móc thêm 1.5 m → xác nhận:
       - Spreader **không bật dựng đứng** (góc nghiêng `< 15°` ở mọi khung hình sau khi chạm sàn).
       - Spreader **không xuyên vào lòng kiện hàng** (`spreaderY >= cargoRoofY + 0.14`).
       - Khoảng cách 2 đầu neo của mọi sợi cáp dưới vẫn **`<= 1.01 * L0`** và chiều dài cung vẽ `arcLen` vẫn nằm trong `[0.98 * L0, 1.01 * L0]`.
    3. **Test 3 — Bất biến `restLengthM` qua chu kỳ Kéo → Hạ → Kéo lại:** Ghi nhận `restLengthM` lúc khởi tạo, chạy cả chu kỳ Kéo lên 3 m → Hạ chạm đất + chùng thêm 1.5 m → Kéo lên lại 2 m → xác nhận `restLengthM` của toàn bộ 6 sợi cáp giữ nguyên chính xác `100%` không đổi tới 1 chữ số thập phân.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **81 file / 494+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
