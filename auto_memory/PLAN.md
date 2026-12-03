# KẾ HOẠCH KHẮC PHỤC TRIỆT ĐỂ GIÃN CÁP NHƯ DÂY THUN, LỖI RESET KHÓA KÉO & TINH GỌN GIAO DIỆN CHUẨN CÔNG NGHIỆP
> **Mục đích:** Giải quyết dứt điểm 3 lỗi lõi Founder vừa phát hiện khi test thực tế kèm ảnh chụp:
> 1. **Cấm tuyệt đối sợi cáp giãn như dây thun (`L > 1.025 × L0`)**: Sợi cáp thép/xích không bao giờ được tự kéo dài từ `2 m` lên `14 m` — khi căng là đường thẳng cứng, khi lực kéo vượt sức bền đứt `MBL` hoặc bị kéo giằng quá giới hạn đàn hồi (`> 2.5%`) phải **đứt thật kèm tia lửa & sóng quật**, khi chùng nhẹ thì võng trọng lực, và khi mất lực nằm trên sàn thì **cuộn/đổ thành đống tự nhiên trên mặt sàn** (tuyệt đối không vượt `L0`).
> 2. **Sửa triệt để nút `↺ Reset` sau khi cắt cáp**: Bấm `Reset` phải khôi phục 100% trạng thái xuất phát (nối liền lại toàn bộ cáp/xích đã cắt, tắt công cụ Cắt, dựng lại dầm ngáng/hàng về thăng bằng, xả sạch mọi cờ khóa của Rapier3D/XPBD) để bấm **Kéo / Nhấc thử** lại mượt mà ngay lập tức.
> 3. **Tinh gọn giao diện chuẩn Công nghiệp (Industrial CAE UI)**: Thu gọn bảng `Chỉ Số Tải & An Toàn` góc trên trái từ cột dọc khổng lồ (`~580 px`) xuống bảng lưới ngang siêu gọn (`~140 px`, giảm >70% diện tích che 3D) kèm nút `Chi tiết ▾`; lược bỏ toàn bộ nút trùng lặp trên thanh đáy (`Góc/Lực căng/Thước/CoG` đã có trong `👁️ Hiển Thị`, `Follow/Giữ/Góc/Fly` đã có trong `🎥 Camera`, gom các nút phụ vào `⋯ Thêm`), rà soát trùng lặp trong Tủ thông số 1–6 để tối đa không gian 3D trung tâm.
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 bước + kiểm chứng thực tế `93/93` Vitest `535/535`, `20/20` Playwright E2E, `architecture:gate`, `vite build`, `check:dist` & kiểm thử trực quan 3D trên trình duyệt).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-091703122026 (test - inextensible-cable-reset-industrial-ui).zip`).

---

## 1. CHẨN ĐOÁN NGUYÊN NHÂN GỐC (TỪ ẢNH CHỤP & MÃ NGUỒN THỰC TẾ)

1. **Nguyên nhân #1 — Sợi cáp `2.0 m` giãn thành `14 m` ở `0% SWL` (trong ảnh chụp H-Beam dựng đứng):**
   - Trong `src/rigging/TwoWayCableCoupler.js` dòng 143–160: Khi hàng nằm chạm sàn (`onFloor = true`), bộ tính lực nhân `floorFactor = 0.15` và **không tính lực đàn hồi dọc trục $T = EA \cdot (\Delta L / L_0)$** khi hai đầu cáp bị kéo giằng vượt quá `L0`!
   - Khi móc cẩu (`kinematicPosition` khối lượng vô hạn) kéo lên `16,8 m` kéo dầm H-Beam dựng đứng trong khi kiện hàng `24,5 t` nằm dưới sàn, sợi cáp còn sống bị kéo căng lên tới **`14 m` (`+600%` độ dài!)** nhưng bộ tính lực vẫn báo **`% SWL Cáp = 0%`** nên `DynamicRuptureHandler` không bao giờ cắt đứt quá tải, còn khớp `RopeJoint` bị móc cẩu kéo giãn quá giới hạn.
   - Ngoài ra, khi cáp chùng nằm sát đất (không có lực căng), đường vẽ `SlackCatenaryArc.js` chưa có chế độ **đổ/cuộn tự nhiên trên sàn (`floor slack coil/pile`)**.
2. **Nguyên nhân #2 — Bấm `↺ Reset` sau khi cắt cáp xong không kéo được nữa:**
   - Trong `src/sim/session/prelift_reset.js` dòng 228–348 (`resetToInitialPreLiftState`): Hàm này **KHÔNG HỀ nối lại các sợi cáp bị cắt** (`state.gear.legs/uppers/hangers[i].broken` và `phy.cables[i].broken` vẫn là `true`!), không tắt `state.cutMode`, không xóa `phy.freeFall` / `phy.beamFreeFall` / `phy.breakHold`, không đưa góc xoay dầm `b.q.identity()` và tọa độ `cargoPos.x/z = 0` về gốc!
   - Vì vậy ngay 1 khung hình sau khi bấm `Reset`, `step_engine.js` dòng 20 thấy cáp vẫn đứt (`cableIsBroken`) → lập tức mở khóa `poseLock` và nhảy lại vào trạng thái sự cố đứt cáp, khiến người dùng **không thể Kéo lại phương án**.
3. **Nguyên nhân #3 — Bảng HUD chiếm 60% chiều cao bên trái & Thanh đáy trùng lặp 30+ nút:**
   - Trong `app/index.html` dòng 309: `#dock-hud` dùng class `grid-cols-4` nhưng `src/styles/` **không có rule CSS `.grid-cols-4`** → cả 12 thẻ chỉ số bị xếp chồng thành **1 cột dọc cao ~580 px** che gần hết nửa trái màn hình 3D, còn 3 thông số đáy bị tràn lề.
   - Thanh đáy (`#bottom-dock-bar`) đang lặp lại **8 nút đã có sẵn trên Thanh đỉnh**: `Góc / Lực căng / Thước / CoG` (đã có trong `👁️ Hiển Thị ▼`) và `Follow / Giữ / Góc / Fly` (đã có trong `🎥 Camera ▼`), cùng các nút preset trùng lặp (`10.1m`, `0.2m`, `-0.2`, `+0.2`, `-15°`, `+15°`).

---

## 2. RÀNG BUỘC AN TOÀN (ZERO-REGRESSION)
- **TUYỆT ĐỐI KHÔNG sửa các file `[LOCK-01..06]`** (`src/core/*`, `src/sim/manifest.js` & 6 shim, `firestore.rules`, `firestoreSanitize.js`, `localDataStore.js`, `mini_tools_engine.js`).
- **Giữ nguyên 100% DOM ID** cho các phần tử cốt lõi (`#dock-hud`, `#hud-load..#hud-wind`, `#bottom-dock-bar`, `#right-side-drawer`, `tab-cargo..tab-site`, `#btn-toggle-structural-damage`) để không làm gãy bất kỳ module JS hay bài test E2E nào.
- **Mọi file mới `< 250` dòng**, mở đầu bằng `// @purpose: ...`. Sau mỗi bước bắt buộc chạy `npm run architecture:gate` + `npx vitest run` xanh 100% rồi mới commit.

---

## 3. LỘ TRÌNH 6 BƯỚC TRIỂN KHAI

### Bước 1: Diệt Triệt Để Lỗi Giãn Cáp Như Dây Thun — Khóa Cứng Chiều Dài `L0` & Đứt Quá Tải Thực Tế (`MBL`)
- [x] **Tạo mới:** `src/rigging/InextensibleCableGuard.js` (`< 160` dòng):
  - Tính lực kéo đàn hồi dọc trục thật khi `dist > L0 * 1.008`: $T_{\text{axial}} = \min(3 \cdot \text{MBL}, \text{MBL} \cdot \frac{\text{strain}}{0.022})$ (thép/xích giãn tới `~2.2%` là đạt ngưỡng đứt `MBL`, tuyệt đối không bao giờ giãn quá `2.5–3%` dù `onFloor = true`!).
  - Phanh/kẹp cao độ móc cẩu (`clampHoistAgainstOverstretch`) nếu móc cẩu đang kéo giằng 1 sợi cáp căng cứng nối xuống kiện hàng nặng mà chưa đạt MBL, và tự động kích hoạt **đứt quá tải `overload`** kèm tia lửa & quật dây nếu lực giằng vượt `MBL` (`dist > L0 * 1.035`) — **chấm dứt 100% hình ảnh sợi cáp 2 m bị kéo dài thành 14 m!**
- [x] **Sửa:** `src/rigging/TwoWayCableCoupler.js`, `src/rigging/DynamicRuptureHandler.js`, `src/rigging/UnifiedPhysicsRuntime.js`:
  - Gắn `InextensibleCableGuard` vào vòng lặp substep & kiểm tra đứt quá tải tức thì.
  - Khóa cứng bản vẽ 3D cáp nguyên vẹn không bao giờ vượt `1.015 × L0`.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 2: Vật Lý Cáp Chùng Thực Tế — Căng Thẳng, Võng Trọng Lực & Cuộn/Đổ Thành Đống Khi Nằm Trên Sàn
- [x] **Sửa:** `src/rigging/SlackCatenaryArc.js` (`< 180` dòng) & `src/rigging/TwoWayCableCoupler.js`:
  - Phân tách rõ 3 trạng thái hình học thực tế của cáp/xích (luôn bảo toàn 100% tổng chiều dài cung dây `= L0`):
    1. **Có lực căng (`T > 0.05 t`):** Đường thẳng tắp (không giãn quá `1.01 × L0`).
    2. **Chùng lơ lửng (`span < 0.995 × L0`, phía trên sàn):** Đường cong võng trọng lực Catenary mượt.
    3. **Mất lực / Nằm trên sàn (`y_min` chạm sàn với độ dư dây lớn):** Tự động uốn cong hình chữ S / cuộn chồng thành **nhúm/cuộn cáp nằm gọn trên mặt sàn** (`y = floorY + radius`), tuyệt đối không xuyên sàn và không kéo thẳng cứng bất thường.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 3: Sửa Triệt Để `↺ Reset` — Khôi Phục 100% Trạng Thái Ban Đầu Kể Cả Sau Khi Cắt Cáp
- [x] **Tạo mới:** `src/sim/session/modules/FullResetHealHelper.js` (`< 140` dòng) + nối qua `GFX.SessionModules` và gọi gọn trong `src/sim/session/prelift_reset.js`:
  - Trong cả `resetToInitialPreLiftState()` lẫn `resetToUserInitialBaselineState()`:
    1. **Nối lành 100% mọi sợi cáp/xích đã cắt:** Đặt lại `broken = false` trên toàn bộ `state.gear.legs`, `uppers`, `hangers`, `extraCables`, và `phy.cables` (xóa sạch `c.break`, `c._failureProcessed = false`, `c._alarmZone = 1`, `c._isFlashing = false`, zero `breakHold`/`upperBreakHold`/`hangerBreakHold`).
    2. **Tắt công cụ Cắt (`state.cutMode = false`)** và gỡ trạng thái sáng nút `#btn-cut-tool` + đổi lại con trỏ chuột mặc định.
    3. **Xả sạch mọi cờ khóa vật lý:** `phy.freeFall = false`, `phy.beamFreeFall = false`, `phy._setDownActive = false`, `phy._setDownFullSlack = false`, `phy._trialLiftActive = false`, `phy._autoTargetClearanceM = 0`, `phy._unifiedCargoOnFloor = false`, `phy.damagePct = 0`, `phy.shock = 1`, `phy.shockFrames = 0`.
    4. **Đưa kiện hàng & mọi dầm ngáng về đúng vị trí/góc xuất phát:** `cargoPos.x = 0, z = 0`, `cargoQuat.identity()`, `beam.q.identity()`, `rebuildCargoAndRig(false)`, `SafeLiftUnifiedPhysics.reset()`, `SafeLiftStructuralDamage.reset(activeCargoVisual)` → sau khi bấm `Reset`, bấm **Kéo / Nhấc thử** hoạt động lại 100% mượt mà ngay từ phát bấm đầu tiên!
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 4: Thiết Kế Lại Bảng `Chỉ Số Tải & An Toàn` (`#dock-hud`) Chuẩn Công Nghiệp Siêu Gọn (Giảm >70% Chiều Cao)
- [x] **Sửa:** `app/index.html` (`#dock-hud`), `src/styles/app.css` & `src/styles/industrial_theme.css` + tạo `src/ui/CompactHudController.js` (`< 90` dòng):
  - Khắc phục lỗi mất lưới CSS (`grid-template-columns: repeat(3, minmax(0, 1fr))` viết tường minh trong CSS, không phụ thuộc Tailwind!).
  - **Chế độ Gọn mặc định (`~256 × 135 px`):** Hiện đúng **6 chỉ số sống còn** (lưới `3 × 2`): `Tải Móc`, `% SWL Móc`, `% SWL Cáp`, `Góc β / TF`, `Nghiêng`, `Cách Sàn`, cùng thanh rủi ro mỏng và nút `Chi tiết ▾` ngay góc phải tiêu đề.
  - **Chế độ Mở rộng (`Chi tiết ▴`):** Xổ gọn 6 chỉ số chuyên sâu (`Tổng Tải`, `Bộ Treo`, `MBL Min`, `Bán Kính`, `Lệch CoG`, `Hư hại / DAF / Thời tiết`) — giữ đủ 100% ID DOM cũ (`#hud-load..#hud-wind`).
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 5: Tinh Gọn Thanh Công Cụ Đáy (`#bottom-dock-bar`) & Dọn Trùng Lặp Tủ Thông Số (`1–6`) Chuẩn Công Nghiệp
- [x] **Sửa:** `app/index.html`, `src/styles/app.css`, `src/styles/industrial_theme.css` & `src/ui/CompactHudController.js`:
  - **Loại bỏ trùng lặp trên thanh đáy:**
    - Bỏ nhóm `Góc / Lực căng / Thước / CoG` (đã có đủ trong menu `👁️ Hiển Thị ▼` trên Thanh đỉnh — giữ ID tương thích gọn trong `#legacy-shims` nếu có binder gọi tới).
    - Bỏ nhóm `Follow / Giữ / Góc / Fly` (đã có đủ trong menu `🎥 Camera ▼` trên Thanh đỉnh).
    - Gom các nút phụ ít dùng (`Đung đưa`, `Cân bằng`, `Đặt mốc`, `REC / Xem / Dừng`) vào 1 nút popover gọn **`⋯ Công cụ`** bật lên ngay phía trên thanh đáy (giữ 100% tính năng, giảm >45% độ dài thanh đáy!).
  - **Bố cục thanh đáy mới (1 hàng chính chuẩn công nghiệp hoặc 2 dải cực gọn, tối đa không gian 3D):**
    - Trái — **Vận hành chính:** `⚡ Nhớm`, `▶ Nhấc thử`, `⤓ Hạ đất`, `↺ Reset`, `✂️ Cắt`, `💥 Va chạm`, `⋯ Thêm`.
    - Phải — **Tay bấm Tời & Quay cần:** `-1m`, `⤓ Hạ`, `[ 10.1 m ]`, `⤒ Kéo`, `+1m`, thanh `Tốc độ`, và `Cần ↶ 0° ↷`.
  - **Dọn trùng lặp Tủ thông số phải (`1–6`):** Bỏ nút `🧙 Tạo Phương Án` lặp ở đầu Tab 1 (đã có nút vàng nổi bật ngay Thanh đỉnh) và tinh gọn tiêu đề/khoảng đệm các card trong Tab 1–6.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 6: Viết Golden Tests Khóa Chặt Chống Giãn Cáp / Reset Sau Cắt + Kiểm Thử Trình Duyệt Thực Tế Toàn Diện
- [x] **Tạo mới:** `test/inextensible_cable_and_reset.test.js` (`< 200` dòng):
  1. Kiểm chứng cáp `2.0 m` nối giữa H-Beam và hàng `24.5 t` trên sàn khi kéo tời lên `16.8 m`: **không bao giờ giãn quá `1.04 × L0`**, lực căng tăng thật theo biến dạng dọc trục (`>= MBL`) và kích hoạt đứt quá tải chuẩn thay vì giãn `14 m` ở `0% SWL`.
  2. Kiểm chứng cáp chùng nằm trên sàn tạo đường cong cuộn/đống bảo toàn chiều dài `= L0` và `y >= floorY`.
  3. Kiểm chứng quy trình **Nâng → Cắt 2 cáp → Bấm `↺ Reset` → Bấm `Kéo / Nhấc thử` lại**: toàn bộ cáp nối lành `broken = false`, `cutMode = false`, hàng nâng lên `>= 2.0 m` mượt mà ngay lập tức!
  4. Kiểm chứng `#dock-hud` mặc định gọn (`<= 180 px` chiều cao) và mở được `Chi tiết ▾`.
- [x] **Nghiệm thu toàn diện cuối đợt (tuần tự):**
  1. Đo `< 250` dòng mọi file mới/sửa + `npm run architecture:gate`.
  2. Toàn bộ `npx vitest run` (`93/93` file test xanh 100%).
  3. `npm run build` & `npm run check:dist`.
  4. Chạy trọn bộ **`20/20` Playwright E2E** trên Chromium + mở trực tiếp trình duyệt 3D test tận tay kịch bản: H-Beam cắt cáp + kéo tời `16.8 m` (xác nhận 0 giãn dây thun!), bấm `Reset` rồi `Nhấc thử` lại (xác nhận nâng lên ngon lành!), và chụp ảnh giao diện công nghiệp tinh gọn mới để đối chiếu với ảnh cũ của Founder!
  5. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md`, `STATE.md`, chạy `./scripts/auto_log.ps1` & `./scripts/auto_check.ps1`.
