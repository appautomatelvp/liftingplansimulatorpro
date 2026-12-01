# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: DONE (Hoàn tất 3/3 bước — 83/83 file Vitest / 498/498 tests + architecture:gate + vite build + check:dist + Playwright xanh 100%)
Tính năng: **SEAMLESS HYBRID HANDOVER** — Kéo/Hạ bình thường chuẩn xác tuyệt đối (`0.0°` nghiêng, góc cáp `42°` không sụt, không quá tải ảo) + Chuyển tiếp tức thì sang Rapier3D 6-DOF toàn phần ngay khung hình xảy ra biến cố (cắt/đứt cáp, quá tải MBL, gãy chi tiết, rơi tự do, trượt OOG)
Nhánh Git: feat/horizon-clouds (Backup đã tạo: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-142101122026 (test - seamless-hybrid-handover).zip`)
Người lập kế hoạch: Principal Engineer / CTO (Đã thực thi trọn gói 3/3 bước sau khi Founder duyệt)

---

## 1. MỤC TIÊU & KIẾN TRÚC SEAMLESS HYBRID HANDOVER
- **Bài toán thực tế đã thấy qua video:**
  - Khi **TẮT** `⚡ Vật lý 3D`: Bộ giải Kéo/Hạ tiêu chuẩn vận hành hoàn hảo (góc cáp giữ cứng `42°`, nghiêng `0.0°`, chiều dài cáp bất biến, tải chính xác).
  - Khi **BẬT** `⚡ Vật lý 3D` và chạy Rapier3D ngay từ thao tác Kéo/Hạ tĩnh bình thường: vừa bật đã sụt góc `42° → 38°`, lắc nghiêng `5.1°` và báo quá tải ảo `117%`.
- **Giải pháp chuẩn công nghiệp (Seamless Hybrid Handover — giống các game/mô phỏng AAA như BeamNG / Algoryx):**
  - Tách rõ 2 pha khi `⚡ Vật lý 3D` đang BẬT:
    1. **`normal_hoist` (Vận hành Kéo/Hạ bình thường):** Bộ giải Kéo/Hạ chuẩn xác giữ quyền điều khiển (`0.0°` nghiêng, góc cáp bất biến `42° → 42°`, không bao giờ xê dịch dù 1 mm khi bấm bật/tắt `⚡ Vật lý 3D`, không báo quá tải ảo). Song song đó, `UnifiedPhysicsRuntime` **nạp sẵn `warmBridge` (WASM đã `init()` sẵn trong RAM)** và chỉ đồng bộ pose chờ sẵn (warm-synced).
    2. **`dynamic_event` (Biến cố vật lý 6-DOF toàn phần):** Kích hoạt **tức thì (0 khung trễ!)** ngay khi xảy ra bất kỳ sự kiện nào: cắt/đứt cáp (`anyBroken`), quá tải đứt cáp (`T >= MBL`), gãy chi tiết (`SafeLiftStructuralDamage.hasDamage`), rơi tự do (`phy.freeFall || phy.beamFreeFall`), hoặc đứt chằng trượt OOG (`phy.oogState?.strapsBroken`). Ngay tại khung hình đó, `buildRiggingChain(...)` + `registerLinksFromSimCables(...)` chạy **đồng bộ (synchronous)** từ tọa độ & chiều dài `c.L0` 1:1 hiện tại (`< 1 mm` sai số) để bàn giao mượt mà cho Rapier3D giải 6-DOF thật (rơi tự do, con lắc Spreader, chồng đè Flat Rack/OOG, gãy mảnh vỡ, quật dây)!
    3. **Bấm `↺ Reset`:** Trả ngay về `normal_hoist` sạch sẽ và nạp lại `warmBridge` mới sẵn sàng trong RAM.

---

## 2. GIẢ ĐỊNH ĐÃ CHỌN & RÀNG BUỘC KIẾN TRÚC
- **TUYỆT ĐỐI KHÔNG SỬA BẤT KỲ FILE `[LOCKED]` NÀO** (`LOCK-01..06`: kể cả `RapierBackend.js` giữ nguyên 100%).
- **Physics Quarantine tuyệt đối:** Không sửa `src/core/physics-world/` (hoặc giữ 100% thuần SI, không DOM/Three.js).
- **KHÔNG nhồi code vào file cũ lớn:** Không đụng `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`; chỉ sửa rất mỏng ở `step_engine.js` (+4 dòng) và `prelift_reset.js` (+1 dòng gọi `SafeLiftUnifiedPhysics.reset()`).
- **Mọi file mới/sửa `< 250` dòng**, giữ xanh 100% toàn bộ **82 file Vitest (496 tests)** + **Playwright E2E** + `architecture:gate` + `vite build`.

---

## 3. RỦI RO & PHÒNG NGỪA
1. **Độ trễ khởi tạo WASM khi vừa cắt cáp:** Nhờ `warmUp()` khởi tạo sẵn 1 `RiggingMultibodyBridge` rỗng (`await new BridgeClass().init()`) ngay trong lúc `normal_hoist`, đến lúc cắt cáp chỉ cần gọi `buildRiggingChain` + `registerLinksFromSimCables` **hoàn toàn đồng bộ (0 ms chờ async)**!
2. **Giữ góc cáp & `L0` khớp tuyệt đối 1:1 tại thời điểm bàn giao (`< 1 mm`):** Trong `UnifiedCableSync.js`, đảm bảo `restLengthM = Number(c.L0)` nguyên bản từ `phy.cables` và không ép dịch vị trí neo quá 1 mm (chỉ giữ đối xứng khi sai lệch < 1 mm) để góc cáp tại khung hình bàn giao khớp tuyệt đối `42.0° → 42.0°`.

---

## 4. BỔ SUNG SAU (KHÔNG LÀM TRONG ĐỢT NÀY)
- Chuyển tiếp ngược tự động từ `dynamic_event` về `normal_hoist` mà không cần bấm `↺ Reset` (đợt này giữ `dynamic_event` sống trọn vẹn suốt sự cố để quan sát mảnh vỡ/đứt cáp/chồng đè, và trả về `normal_hoist` khi bấm `↺ Reset`).

---

## 5. MVP — LỘ TRÌNH 3 BƯỚC THỰC HIỆN CHI TIẾT

### [x] Bước 1: Đồng Bộ 1:1 Chính Xác `< 1 mm` & Khóa Bất Biến `L0` (`UnifiedCableSync.js` + `UnifiedHandoverController.js`)
- **Mục tiêu:** Đảm bảo khi bật `⚡ Vật lý 3D` hoặc khi bàn giao sang Rapier3D, mọi tọa độ (`hookPos`, `beams[0].x/.q`, `cargoPos/.cargoQuat`) và `c.L0` khớp chính xác 1:1 (`< 1 mm`, góc cáp không sụt dù `0.1°`, không bao giờ tự thu ngắn `c.L0`).
- **Tạo mới:**
  - `src/rigging/UnifiedHandoverController.js` (**~95 dòng < 250 dòng**, thuần logic kiểm thử được cả trong Vitest lẫn trình duyệt, `@purpose: Bộ điều phối Seamless Hybrid Handover phân tách trạng thái normal_hoist (Kéo/Hạ chuẩn xác, warm-sync Rapier3D) và dynamic_event (bàn giao 1:1 tức thì sang Rapier3D 6-DOF khi đứt cáp/quá tải/gãy chi tiết/rơi tự do)`):
    - `detectDynamicEvent({ state, phy, structuralDamageSummary })`: trả về `{ triggered, reason }` khi phát hiện bất kỳ biến cố nào:
      - `anyBroken` (`state.gear.uppers/legs[i].broken` hoặc `phy.cables[i].broken`)
      - `overloadRupture` (bất kỳ cáp nào có `tensionT >= mblT`)
      - `structuralFracture` (`structuralDamageSummary?.hasDamage === true`)
      - `freeFallOrOogSlide` (`phy.freeFall || phy.beamFreeFall || phy.oogState?.strapsBroken`)
    - `captureExactPoseSnapshot({ state, phy, attachWorld })`: chụp chính xác tọa độ `hookPos`, `beamPos/Quat`, `cargoPos/Quat/Vel` và chiều dài `c.L0` hiện tại (không sửa đổi bất kỳ giá trị nào trên `phy`!).
    - `verifyHandoverContinuity(poseBefore, bridge)`: hàm tiện ích kiểm tra sai số vị trí `< 1 mm` và sai số góc cáp `< 0.5°` tại khung hình bàn giao.
- **Sửa:**
  - `src/rigging/UnifiedCableSync.js` (giữ `< 170` dòng):
    - Khóa chặt không bao giờ tự thu ngắn hay ghi đè `c.L0`: `restLengthM` lấy 1:1 từ `c.L0` (hoặc `span` nếu chưa có `c.L0`), và giữ nguyên tọa độ neo `localAnchorA/B` khớp `< 1 mm` với `attachWorld(c.a/b)`.
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Kiểm tra xong:** `npx vitest run test/smooth_hoist_lower_realism.test.js test/arc_length_invariance.test.js` + `npm run architecture:gate`.

### [x] Bước 2: Đấu Nối Seamless Hybrid Handover Vào `UnifiedPhysicsRuntime.js`, `step_engine.js` & `prelift_reset.js`
- **Mục tiêu:** Khi `⚡ Vật lý 3D` đang BẬT ở trạng thái `normal_hoist`, trả quyền Kéo/Hạ bình thường cho bộ giải chuẩn xác (`stepFrame` trả về `false`, `isControlling()` trả về `false`) đồng thời giữ sẵn `warmBridge` trong RAM; ngay khung hình phát hiện biến cố (`detectDynamicEvent().triggered === true`), chuyển tức thì sang `mode = 'dynamic_event'`, dựng Rapier3D đồng bộ từ `warmBridge` với pose 1:1 và chạy 6-DOF toàn phần; bấm `↺ Reset` trả về `normal_hoist` sạch sẽ.
- **Sửa:**
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 235` dòng):
    - Quản lý `mode = 'normal_hoist' | 'dynamic_event'` và `warmBridge` (nạp sẵn `await new BridgeClass().init()` ở nền ngay khi `enabled = true`).
    - `isControlling()` chỉ trả về `true` khi `enabled && mode === 'dynamic_event' && Boolean(bridge?.ready)`.
    - Trong `stepFrame(...)`:
      - Kiểm tra `detectDynamicEvent(...)`.
      - Nếu `mode === 'normal_hoist'` và **chưa có biến cố**: đảm bảo `warmUp()` đang/đã sẵn sàng, lưu pose snapshot, **KHÔNG chạm hay dịch chuyển bất kỳ tọa độ nào** và trả về `false` (để bộ giải Kéo/Hạ chuẩn xác giữ `0.0°` nghiêng, góc cáp cứng `42°`, không quá tải ảo!).
      - Ngay khi phát hiện biến cố (`triggered === true`): chuyển `mode = 'dynamic_event'`, gắn ngay `bridge = warmBridge` (nếu đã sẵn sàng — **0 khung trễ!**), gọi `buildFromExactSimPose(...)` đồng bộ 1:1 + bước Rapier3D 6-DOF ngay trên khung hình đó!
    - `reset()`: hủy `bridge`, đặt lại `mode = 'normal_hoist'` và gọi `warmUp()` chuẩn bị sẵn cho biến cố tiếp theo.
    - Cập nhật `getDiagnostics()` trả về `{ enabled, mode, warmReady, controlling, ... }`.
  - `src/sim/physics/step_engine.js` (+4 dòng mỏng):
    - Trong nhánh `state.poseLock` vẫn gọi `ensureUI()`; ở nhánh động, gọi `SafeLiftUnifiedPhysics.stepFrame(...)` bình thường — khi `normal_hoist` nó trả `false` nên chạy thẳng bộ giải Kéo/Hạ chuẩn xác; khi `dynamic_event` nó trả `true` và Rapier3D nắm quyền 6-DOF toàn phần!
  - `src/sim/session/prelift_reset.js` (+1 dòng mỏng tại dòng 230): gọi `window.SafeLiftUnifiedPhysics?.reset?.()` khi người dùng bấm `↺ Reset`.
- **CẤM đụng:** `[LOCK-01..06]`, `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`, `flatrack_payload.js`, `draw_update.js`.
- **Kiểm tra xong:** `npx vitest run test/smooth_hoist_lower_realism.test.js test/taut_cable_and_pendulum_drop.test.js` + `npm run architecture:gate`.

### [x] Bước 3: Golden Tests Seamless Hybrid Handover (`test/hybrid_handover_hoist.test.js`) & Nghiệm Thu Toàn Hệ Thống
- **Tạo mới:**
  - `test/hybrid_handover_hoist.test.js` (**~155 dòng < 250 dòng**, `@purpose: Bộ Golden Tests kiểm chứng Seamless Hybrid Handover: bật ⚡ Vật lý 3D khi đang treo + Kéo lên 3m không sụt góc (< 0.5°), L0 bất biến 100%, nghiêng < 0.5°, không quá tải ảo; và cắt 1 cáp tự động chuyển tức thì sang dynamic_event cho Rapier3D giải 6-DOF thật không xuyên sàn`):
    1. **Test 1 — Bật `⚡ Vật lý 3D` khi đang treo + Kéo lên 3 m (`normal_hoist`):**
       - Dựng trạng thái đang treo kiện 25 tấn với góc cáp `42.0°`, nghiêng `0.0°`, `L0 = 4.00 m`.
       - Bật `⚡ Vật lý 3D` và chạy 180 khung hình Kéo lên 3 m:
         - Xác nhận hệ thống giữ `mode === 'normal_hoist'`, `isControlling() === false`.
         - Sai số góc cáp trước/sau khung hình bật **`|angleBefore - angleAfter| < 0.5°`** (`42.0° → 42.0°`).
         - Chiều dài `L0` giữ nguyên `100%`, độ nghiêng kiện **`< 0.5°`** (tuyệt đối không lắc `5.1°`), và không có báo quá tải ảo (`117%`).
    2. **Test 2 — Cắt 1 sợi cáp khi đang bật `⚡ Vật lý 3D` → Tự động chuyển tức thì sang `dynamic_event`:**
       - Đánh dấu đứt `leg_0` (`state.gear.legs[0].broken = true`) → kiểm tra `detectDynamicEvent` kích hoạt ngay lập tức (`triggered === true`, `reason === 'cable_rupture'`).
       - Bàn giao 1:1 vào `RiggingMultibodyBridge` (kiểm chứng `verifyHandoverContinuity` `< 1 mm`, `< 0.5°`), chạy 180 khung hình Rapier3D 6-DOF (cắt tiếp 3 sợi còn lại cho rơi tự do):
         - Kiện hàng nghiêng thật về phía đứt cáp, rơi tự do chạm sàn `y = 0` và **không xuyên sàn** (`fallenY > 0.8 m`).
         - Gọi `reset()` → trở lại `mode === 'normal_hoist'` sạch sẽ.
- **Kiểm tra xong (toàn bộ):**
  - `npx vitest run` (toàn bộ **83 file / 498+ tests** xanh 100%)
  - `npm run architecture:gate`
  - `npm run build` + `npm run check:dist`
  - `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p --reporter=line`
  - `./scripts/auto_check.ps1` + `./scripts/auto_log.ps1`
