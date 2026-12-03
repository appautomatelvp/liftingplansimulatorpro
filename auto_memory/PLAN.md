# KẾ HOẠCH HỢP NHẤT 1 BỘ MÁY VẬT LÝ DUY NHẤT & NÂNG CHUẨN MÔ PHỎNG 3D THỰC TẾ (UNIFIED PHYSICS & 3D REALISM MASTER PLAN)
> **Mục đích:** Xóa bỏ tình trạng "2 bộ máy vật lý tách đôi" (`⚡ Vật lý 3D` Bật / Tắt gây mâu thuẫn), hợp nhất thành **1 bộ máy vật lý duy nhất chuẩn trọng trường** (kết hợp điểm mạnh nhất của cả hai) và sửa triệt để toàn bộ lỗi xuyên vật thể, lỗi hình học 3D, lỗi số đo ASME/DNV và lỗi biển tên bay lơ lửng vừa phát hiện qua kiểm thử thực địa trên trình duyệt 3D (`http://localhost:5173/app/`).
> **Trạng thái:** `DONE` (Đã hoàn tất trọn bộ 7/7 bước hợp nhất 1 bộ máy vật lý duy nhất & chuẩn hóa 3D — `92/92` Vitest `530/530`, `20/20` Playwright E2E, `architecture:gate`, `vite build` & `check:dist` xanh 100%, 0 file `[LOCKED]` bị sửa).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-082703122026 (test - unified-physics-master-plan).zip`).

---

## 1. BẢNG CHẤM ĐIỂM THỰC TRẠNG MÔI TRƯỜNG 3D (SAU KIỂM THỬ THỰC ĐỊA TOÀN BỘ CHỨC NĂNG)

| Hạng mục kiểm thử thực tế | Điểm hiện tại | Trạng thái & Lỗi thực tế phát hiện trong 3D |
|---|---|---|
| **1. Nâng/Hạ thường, CoG lệch tâm & Gió bão** | `8.5 / 10` | Kéo/hạ êm, lệch CoG `+1.0m` nghiêng đúng bên nặng (`7.9°`, bên nặng `21.0T` vs nhẹ `16.4T`), bão `15 m/s + mưa 59 mm/h` có dạt gió `5.38°` & DAF đỉnh `1.85`. **Còn lỗi:** `Tổng Tải` (`25.96t`) lệch `0.48t` so với `Tải Móc` (`25.48t`); nút `Hạ đất` dính khóa (không tự tắt khi bấm `+1m`/`Kéo`). |
| **2. Va chạm phá hủy chi tiết (`💥 Va chạm`)** | `8.5 / 10` | **Rất tốt:** Bồn áp lực gãy 6 cổ ống/van (`200%`), tàu thủy gãy 3 lan can/kính (`393%`), xe khách cáp ôm góc nóc không xuyên cabin. **Còn lỗi:** Bị bỏ qua khi Rapier3D tiếp quản sự cố (`step_engine.js` return sớm). |
| **3. Đứt cáp & 2 chế độ Bật/Tắt `⚡ Vật lý 3D`** | `5.0 / 10` | **Mâu thuẫn 2 bộ giải:** (a) Tắt 3D → thùng OOG xé rời khỏi khung Flat Rack, lật 90° cắm xuyên sàn & dây đứt chỉ có 1 điểm kéo cứng; (b) Bật 3D → cáp đứt vung vẩy 10 đốt thật & chống xuyên sàn tốt, **nhưng** bỏ qua đà kê/nền dốc/gió/va chạm, cắt 2 cáp đầu hàng chạm sàn vẫn báo `Tải Móc: 25.48t` / `18% SWL` / `AN TOÀN`, và **STS 4 nhánh cắt 1 cáp** container gần như đứng im `0.1°`! |
| **4. Dầm ngáng (Spreader / H-Beam / Basket / STS)** | `5.5 / 10` | (a) **Basket 2 thanh:** 2 thanh ngáng hẹp hơn hàng nên cáp dưới **đâm xuyên qua góc trên kiện hàng**; (b) **STS 4 nhánh:** nút `Hạ đất` kéo ngáng **cắm xuyên nóc container xanh** (`Ngáng: 3.14m`); (c) **STS Gắp trực tiếp:** Tab 3 hiện góc vô lý `β = 2.6° / TF = 22.366` và nhãn `Móc cẩu: 5.23m` thấp hơn `Ngáng: 6.54m`; (d) **H-Beam:** HUD báo `β = 88° / TF = 1.00` thay vì góc bất lợi nhất của 4 nhánh trên. |
| **5. Đà gỗ kê, Nền dốc 5° & Cần cẩu 3D** | `6.0 / 10` | 3 loại cẩu (Lốp/Xích/Cầu trục) dựng đẹp, chân chống đặt khít mặt đất. **Còn lỗi:** (a) **Tấm biển tên `SAFELIFT3D.COM` bay lơ lửng giữa không trung** (xuất hiện trên Cầu trục & dưới Spreader); (b) **Tấm nền dốc 5°** ngắn hơn container 40ft (`12.2m`), khiến đầu phải container **cắm xuyên xuống mặt sàn lưới** & đà gỗ vàng bị cấn góc, chỉnh độ dốc khi hàng đang nằm sàn không tự cập nhật góc nghiêng. |
| **6. Dây chằng OOG Flat Rack & Giao diện đáy** | `6.5 / 10` | Dây chằng ôm sát kiện OOG không xuyên vách. **Còn lỗi:** Khi cắt cáp `LP1` hàng nghiêng `10.4°`, thùng gỗ OOG dính chết không trượt/đứt dây chằng theo xung va đập; thanh công cụ đáy cắt chữ 2 bên ở màn hình nhỏ (`1024px`); Console báo `permission-denied` Firestore CMS ở local dev. |

**Tổng điểm thực tế hiện tại: `6.7 / 10`** → **Mục tiêu sau 7 bước nâng cấp: `≥ 9.5 / 10` (1 Bộ máy vật lý duy nhất chuẩn trọng trường, 0 xuyên vật thể, 0 số đo ASME sai, 0 decal bay lơ lửng).**

---

## 2. RÀNG BUỘC AN TOÀN (ZERO-REGRESSION)
- **TUYỆT ĐỐI KHÔNG sửa các file `[LOCK-01..06]`** (`src/core/*`, `src/sim/manifest.js` & 6 shim, `firestore.rules`, `firestoreSanitize.js`, `localDataStore.js`, `mini_tools_engine.js`).
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mọi file tạo mới `< 250` dòng**, mở đầu bằng `// @purpose: ...`; với file cũ `>300` dòng (`step_engine.js`, `draw_update.js`), chỉ gắn hook mỏng `< 20` dòng.
- **Sau MỖI bước:** bắt buộc chạy `npm run architecture:gate` + `npx vitest run` xanh 100% rồi mới commit bước đó.

---

## 3. LỘ TRÌNH 7 BƯỚC HỢP NHẤT & CHUẨN HÓA MÔ PHỎNG 3D

### Bước 1: Hợp Nhất Thành 1 Bộ Máy Vật Lý Duy Nhất (Gỡ Nút Bật/Tắt `⚡ Vật lý 3D` + Đồng Bộ Đà Kê, Nền Dốc, Gió & Va Chạm)
- [x] **Sửa:** `src/rigging/UnifiedPhysicsRuntime.js` (`< 245` dòng) + tạo mới `src/rigging/UnifiedEnvironmentSync.js` (`< 160` dòng):
  - **Loại bỏ sự chia đôi ON/OFF:** Ẩn/gỡ nút bật tắt thủ công `#btn-toggle-unified-physics` khỏi giao diện (giữ `window.SafeLiftUnifiedPhysics` luôn `enabled = true` ở chế độ hợp nhất duy nhất để không gãy API nội bộ; cập nhật `e2e/unified-physics.spec.js` kiểm chứng chế độ hợp nhất luôn bật & hoạt động không lỗi).
  - **Đồng bộ môi trường vào Rapier3D (`UnifiedEnvironmentSync.js`):** Truyền toàn bộ hình học **đà gỗ kê (`dunnage`)**, **mặt nền nghiêng (`groundSlopeDeg`)** vào `buildRiggingChain`, thay cho `floorY: 0` cứng.
  - **Không bỏ quên Gió & Va chạm gãy chi tiết:** Cho phép `stepWindField` (áp lực gió ngang lên thân `cargo`) và `SafeLiftStructuralDamage` tiếp tục chạy đồng bộ ngay cả khi Rapier3D đang giải sự cố `dynamic_event`!
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 2: Chuẩn Hóa Vật Lý Đứt Cáp, STS 4 Nhánh & Độ Chân Thực Dây Cáp Vung Vẩy
- [x] **Sửa:** `src/rigging/DynamicRuptureHandler.js` & `src/rigging/StsUnifiedPhysicsAdapter.js` (`< 245` dòng) + tạo mới `src/rigging/RuptureTelemetryCalculator.js` (`< 150` dòng):
  - **STS 4 nhánh cắt 1 cáp phải sụp/nghiêng thật theo trọng trường:** Sửa `StsUnifiedPhysicsAdapter.js` & `DynamicRuptureHandler.js` để khi cắt 1 cáp dưới của STS 4 nhánh, không còn bị damping/lock cứng giữ container ở `0.1°` — góc mất dây phải chùng/nghiêng xuống tự nhiên (`>= 4°–15°` tùy CoG) và kích hoạt đầy đủ sóng quật dây 10 đốt XPBD!
  - **Thống nhất dây đứt vung vẩy 10 đốt XPBD + CCD** làm đường vẽ duy nhất cho mọi sợi cáp bị cắt/quá tải (kết nối sạch `BrokenCableWhipXPBD` cho cả góc cắt tầng trên lẫn tầng dưới).
  - **Chuẩn hóa 100% Telemetry sau đứt cáp (`RuptureTelemetryCalculator.js`):**
    1. Tính `groundClearance` từ **điểm thấp nhất thực tế của 8 góc khối hàng đã xoay** (chạm góc xuống sàn là `0.00 m`, không còn tính thô `y - H/2`).
    2. Tính lại `Tải Móc` thực tế từ tổng lực căng đứng của các sợi cáp còn sống (`<= Tổng tải`, tự giảm thật khi 1 đầu hàng đã chống xuống sàn).
    3. **Khóa cứng Luật An Toàn:** Hễ có bất kỳ sợi cáp nào đứt (`anyBroken === true`) → HUD **BẮT BUỘC hiển thị `NGUY HIỂM`** (cấm tuyệt đối nhảy về `AN TOÀN` hay hiện `% SWL Cáp` tụt ảo `18%`).
    4. Cập nhật **biển góc nghiêng 3D** đồng bộ rõ ràng `Xoay ngang` vs `Nghiêng thực` khi hàng nghiêng `> 0.5°`.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 3: Diệt Sạch 3 Lỗi Xuyên Vật Thể Nghiêm Trọng (Basket Spreader, STS `Hạ đất`, Đà Kê & Nền Dốc 5°)
- [x] **Sửa Basket Spreader (`src/sim/physics/beams/` & `src/sim/rigging/pool/`):** Đảm bảo chiều rộng thanh ngáng `Basket` tự động mở rộng `>= cargoW + 0.35 m` (hoặc tuyến cáp ôm ngoài vỏ kiện) để cáp dưới **0 mm đâm xuyên góc trên / bạt hàng**.
- [x] **Sửa nút `Hạ đất` dính khóa & STS 4 nhánh cắm nóc (`src/sim/physics/step_engine.js` hook mỏng + `src/sim/session/presets/HoistSlewAndPendantBinder.js`):**
  - Tự động hủy cờ `phy._setDownActive = false` ngay khi người dùng bấm bất kỳ lệnh `+1m`, `+0.2`, `Kéo`, `-1m`, `Nhấc thử`, hoặc kéo móc cẩu.
  - Khóa cứng biên đáy STS Spreader `>= cargoRoofY` trong cả `poseLock` lẫn `Hạ đất` (chấm dứt hoàn toàn cảnh ngáng STS cắm ngập vào nóc container `3.14 m`) và kết thúc `Hạ đất` sạch tại `0.00 m` (không kẹt ở `0.14 m` với tải treo `32.87 t`).
- [x] **Sửa Nền dốc 5° & Đà gỗ kê (`src/graphics/JobsiteSiteVisuals.js` & `src/sim/session/presets/SiteAndWeatherBinder.js`):**
  - Tự co giãn chiều dài/rộng tấm nền dốc theo kích thước kiện hàng (`>= max(L, W) + 4.0 m`) để container 40ft (`12.2 m`) nằm trọn trên mặt dốc, **không thò đầu cắm xuyên sàn lưới**.
  - Đặt đà gỗ kê theo đúng mặt phẳng nghiêng (`supportNormal`) của nền dốc, không cấn góc vào nền/container; gọi lại `applyLockedPose()` ngay khi người dùng kéo thanh trượt độ dốc lúc hàng đang nằm trên sàn.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 4: Chuẩn Hóa Dây Chằng OOG Flat Rack & Tương Tác Khối Hàng
- [x] **Sửa:** `src/rigging/UnifiedOogAndBeamSync.js` & `src/rigging/RiggingCompoundColliders.js`:
  - Hiệu chỉnh lực giữ dây chằng `lashingBreakForceN` & ma sát trượt của kiện gỗ OOG trên sàn Flat Rack theo định luật ma sát Coulomb (`F_slide = m·g·sin(θ) - μ·m·g·cos(θ)`) để khi cắt cáp gây nghiêng mạnh hoặc đập xuống sàn, dây chằng chịu lực thật và **đứt tuần tự / trượt đổ tự nhiên** thay vì dính chết như hàn cứng hay xé xuyên sàn.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 5: Diệt Lỗi Biển Tên `SAFELIFT3D.COM` Bay Lơ Lửng & Chuẩn Hóa Tỉ Lệ Hình Học 3D
- [x] **Sửa:** `src/graphics/BrandDecalHelper.js` (`< 190` dòng) & nơi gọi gắn decal trong `src/sim/cargo/` và `src/sim/scene/`:
  - Tìm và dọn triệt để mọi decal mồ côi khi đổi loại cẩu (`Gantry` / `Mobile` / `Crawler`) hoặc đổi kiện hàng/dầm ngáng (xóa sạch tấm bảng đen bay lơ lửng giữa trời trong ảnh thực địa!).
  - Chỉnh tỉ lệ bảng tên gắn trên thanh Spreader tròn (`height <= 0.65 × pipeDiameter`) ôm sát thân dầm thay vì nhô cao như biển quảng cáo.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 6: Chuẩn Hóa Số Đo Kỹ Thuật ASME B30.9 / DNV (Khớp Tuyệt Đối Khối Lượng, Góc β & Hệ Số TF)
- [x] **Sửa:** `src/sim/physics/cables/XpbdLoadPublisher.js`, `src/sim/session/modules/` & `src/sim/physics/telemetry.js`:
  - **Khớp `0.00 t` giữa `Tổng Tải` và `Tải Móc`** khi treo hoàn toàn trên không (loại bỏ sai lệch `0.48 t` do đếm thừa/thiếu khối lượng puly/ma ní giữa 2 công thức).
  - **H-Beam Spreader:** HUD trái hiển thị đúng **góc bất lợi nhất (nhỏ nhất)** toàn bộ hệ cáp (`min(upperAngles, lowerAngles)`) theo đúng chuẩn ASME B30.9 (không còn lấy `88°` của dây đứng dưới che lấp góc nguy hiểm ở tầng trên).
  - **STS `Gắp trực tiếp`:** Loại bỏ số đo vô lý `β = 2.6° / TF = 22.366` ở đoạn headblock `0.28 m` (hiển thị chuẩn `Gắp trực tiếp Twistlock · 90° · TF 1.00`), và sửa cao độ nhãn thước `Móc cẩu` luôn nằm trên `Ngáng`.
  - **STS `Dùng cáp 4 nhánh`:** Đồng bộ góc `T1` trong Tab 3 về đúng `90° / TF 1.00` khớp với 4 cặp cáp tời song song thẳng đứng trong 3D.
- [x] **Kiểm chứng:** `npm run architecture:gate` + `npx vitest run`.

### Bước 7: Hoàn Thiện Responsive Thanh Đáy, Dọn Lỗi Console Local Dev & Nghiệm Thu Toàn Diện (Golden Tests + Live 3D E2E)
- [x] **Sửa:** CSS responsive cho `#bottom-dock-bar` ở khung `1024–1366px` (không cắt mất nút 2 đầu) + xử lý fallback êm cho `subscribeTierEntitlements` khi chạy local dev chưa đăng nhập (Console sạch `0` lỗi đỏ).
- [x] **Tạo mới:** `test/unified_physics_realism_audit.test.js` (`< 220` dòng) khóa chặt toàn bộ 8 kịch bản vừa sửa (1 engine thống nhất không chia ON/OFF, cắt cáp không báo `AN TOÀN`, STS 4 nhánh cắt 1 cáp phải nghiêng thật, Basket không xuyên nóc, nền dốc 5° không cắm sàn, `Tổng Tải === Tải Móc`, H-Beam báo đúng góc nhỏ nhất, không còn decal mồ côi).
- [x] **Nghiệm thu cuối đợt (tuần tự):**
  1. Đo `< 250` dòng mọi file mới/sửa + `npm run architecture:gate`
  2. Toàn bộ `npx vitest run` (`92/92` file test xanh 100%)
  3. `npm run build` & `npm run check:dist`
  4. Chạy lại toàn bộ Playwright E2E + mở lại trình duyệt 3D kiểm tra ảnh thực tế các lỗi đã từng chụp (biển tên bay, nền dốc 5°, Basket, STS 4 nhánh cắt cáp).
  5. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md`, `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
