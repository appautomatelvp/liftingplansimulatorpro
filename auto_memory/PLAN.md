# KẾ HOẠCH TRIỂN KHAI (PLAN) — BẢN NÂNG CẤP LỚN (MAJOR UPGRADE)
> **Mục đích:** Bàn giao kế hoạch từng bước giữa phiên lập kế hoạch và phiên thực thi.
> **Trạng thái:** `DONE` (Đã hoàn tất trọn gói 4/4 bước Bản Nâng Cấp Lớn & kiểm thử thực tế xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-170001122026 (test - sts-limits-gta-sky-60fps).zip`).

---

## TÓM TẮT VẤN ĐỀ & NGUYÊN NHÂN GỐC (ĐÃ SOI TRỰC TIẾP TRONG CODE)
1. **Tời STS kéo vút lên `60.89 m` & ngáng STS tự xoay trục Y gây xoắn 4 cáp dưới:**
   - Trong `src/sim/physics/step_engine.js:85-95`, trần nâng đang bị hardcode tới `MAX_CARGO_AGL_M = 50 m`, `MAX_HOOK_Y_M = 56 m` (khi kéo móc + ngáng vút lên tới `60.89 m`), không có giới hạn thực tế theo cẩu/ngáng và không hãm tốc êm khi chạm trần.
   - Trong `src/rigging/StsUnifiedPhysicsAdapter.js`, cả `stabilizeStsVerticalHoist` (`normal_hoist`) lẫn bộ substep Rapier3D (`dynamic_event`) mới chỉ khóa nghiêng ngang/dọc (roll/pitch), **chưa khóa mô-men chống xoay trục Y (anti-twist yaw)** và chưa chặn dao động ngang khi treo cao → ngáng STS tự xoay làm 4 sợi cáp dưới vặn xoắn chéo nhau.
2. **Giờ Việt Nam 16h–18h bệt cam toàn màn hình & `Dark Studio` / `Xưởng Đêm` tối đen mất ngáng:**
   - Trong `src/graphics/HorizonSkyDome.js:69-72`, khung `golden/sunset` (16:30–18:00 VN) đang đặt cả `fog`, `solidBackground` lẫn `sun` thành màu cam rực bệt (`0xf08c36` / `0xff9436`) kèm `haze = 0.36`, nhuộm cam toàn bộ mặt sàn và dìm màu vàng của ngáng STS.
   - Trong `src/graphics/EnvironmentManager.js:29,131-135`, mảng `nightSpotlights` để trống `[]`, chưa có hệ thống đèn pha cao áp khu vực làm việc (`Port Floodlight Rig + Rim Light`); chế độ `dark_studio` chỉ có `ambient = 0.24`, `fill = 0.40` nên phần ngáng STS và hệ dây cáp phía trên biến mất vào nền tối đen.
3. **Hiệu năng lag & tiêu tốn RAM/VRAM:**
   - `publishCableLoads()` ghi đè DOM liên tục `60` lần/giây mỗi khung hình ở `step_engine.js`; chưa có helper `disposeObject3D` dọn sạch geometry/material/texture khi rebuild vật thể; `SceneRenderer.js` chỉ hạ DPR mà chưa giảm tải động kích thước `shadowMap` / nhịp vẽ bóng khi FPS tụt dưới `50 FPS`.

---

## RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
- Giữ nguyên **Physics Quarantine** (`/src/core/physics-world/` thuần SI: `m, kg, s, N`; không import DOM, React, Three.js).
- **KHÔNG sửa** bất kỳ file `[LOCKED]` nào (`[LOCK-01..06]`).
- **KHÔNG nhồi code** vào `beams_seed.js`, `hoist_contacts.js`, `cables_break.js`; chỉ dùng hook mỏng `<= 8` dòng ở `step_engine.js` và `<= 10` dòng ở `SceneRenderer.js`.
- Mọi file mới/sửa giữ `< 250` dòng, có `// @purpose: ...`, giữ nguyên hợp đồng `QUALITY_TIERS`, `LIGHTING_PRESETS.dark_studio`, uniform `HorizonSkyDome` (`fbm4`) để 100% `89` file test cũ vẫn xanh.

---

## KẾ HOẠCH 4 BƯỚC CHI TIẾT

### Bước 1: Khóa hành trình tời STS (`maxHoistY`) & Chống xoắn trục Y / vung vẩy cáp (Anti-Twist & Anti-Sway)
- [x] **File sửa:**
  - `src/rigging/UnifiedHoistProfile.js` (hiện 65 dòng → `< 140` dòng)
  - `src/rigging/StsUnifiedPhysicsAdapter.js` (hiện 231 dòng → `< 248` dòng)
  - `src/sim/physics/step_engine.js` (hook mỏng `<= 8` dòng tại vị trí dòng 84–96)
- [x] **Chi tiết kỹ thuật:**
  1. **Trần độ cao nâng thực tế (`UnifiedHoistProfile.js`):**
     - Xuất hàm `computeHoistCeilingLimits({ state, phy })` tính trần hợp lý: mặc định `maxCargoClearance = 18.0 m` (hoặc bám theo chiều cao cần cẩu/Trolley trừ khoảng an toàn đầu móc nếu có cấu hình cần cụ thể), tính `maxHookY` tương ứng — **tuyệt đối không bao giờ chạy vút lên `50–60 m`**.
     - Xuất hàm `stepClampedHoistTarget(...)`: hãm tốc độ nâng giảm dần mượt về `0 m/s` trong vùng đệm `1.5 m` dưới trần; khi chạm trần tự dừng `phy.hoistSpeed = 0` và khóa cứng `phy.hookTarget.y <= maxHookY`.
  2. **Khóa Anti-Twist (chống xoay trục Y) & Anti-Sway cho STS (`StsUnifiedPhysicsAdapter.js`):**
     - Trong `stabilizeStsVerticalHoist` (`normal_hoist`): khóa cả góc xoay trục Y (`yaw`) bám sát `targetYawRad = degToRad(state.cargoYawDeg || 0)`, triệt tiêu `b.w.y = 0` & `cargoOmega.y = 0`, dập dao động ngang ở mọi độ cao.
     - Trong `registerStsLinksAndTwistlocks` (`dynamic_event` Rapier3D): bổ sung **mô-men khôi phục chống xoắn trục Y (8-fall Anti-Twist Yaw Couple)** lên `spreader_beam` khi 4 cụm cáp tời trên còn nguyên vẹn (`!anyUpperBroken`) và kẹp trần `maxHoistY` trên `bridge` → góc xoay yaw & dao động ngáng `< 1.0°`, 4 sợi cáp dưới tuyệt đối không bao giờ xoắn chéo nhau.
- [x] **Tiêu chí đạt:** Kéo liên tục 600 khung hình tự hãm êm dừng tại `<= maxHoistY` (không lên 60 m), góc xoay yaw `< 1.0°`, 4 sợi cáp dưới song song không xoắn.

### Bước 2: Nâng cấp Ánh sáng, Bầu trời & Thời tiết chuẩn AAA / GTA 6 + Đèn Pha Khu Vực Làm Việc
- [x] **File mới / sửa:**
  - `src/graphics/GtaAtmosphericSky.js` (file mới `< 220` dòng)
  - `src/graphics/HorizonSkyDome.js` (rút gọn & dùng bảng khí quyển + shader tán xạ Rayleigh/Mie + mây đa tầng từ `GtaAtmosphericSky.js`, giữ `< 245` dòng và giữ nguyên `fbm4` + toàn bộ tên uniform cho test cũ)
  - `src/graphics/EnvironmentManager.js` (gắn `ensureWorkZoneLightingRig` từ `GtaAtmosphericSky.js`, rút gọn xuống `< 248` dòng)
- [x] **Chi tiết kỹ thuật:**
  1. **Bảng Khí quyển Giờ Việt Nam thực tế (`GtaAtmosphericSky.js`):**
     - **Sáng (`06:00–10:00`):** Xanh lam trong dịu (`#1464B4` → `#63ACE5` → `#CBE4F6`), nắng xiên ấm nhẹ (`#FFF3D6`).
     - **Trưa (`10:00–15:00`):** Xanh thiên thanh chân thực (`#0F5FAF` → `#5AA4E3` → `#CFE7F8`), ánh sáng trung thực không cháy trắng (`exposure 1.12`).
     - **Chiều/Hoàng hôn (`15:00–18:30`, gồm 17:00 VN):** Chuyển sắc điện ảnh từ **xanh lam sâu/tím dịu trên đỉnh trời (`#1B3F7A`)** → trung tầng xanh xám dịu (`#5575A8`) → **vàng hồng/cam dịu chỉ ở sát đường chân trời (`#D9B08C`)** kèm quầng tán xạ Mie mềm quanh mặt trời; ánh sáng mặt trời ấm tự nhiên (`#FFE4B8`, **KHÔNG nhuộm cam bệt cả bầu trời và mặt sàn**).
     - **Tối/Đêm (`18:30–05:30` & preset `night`):** Bầu trời **xanh navy đậm thực tế (`#0B162C` → `#1B2D4D`)**, không đen kịt.
  2. **Hệ thống Đèn Pha Cao Áp Bãi Cảng & 3-Point Studio Work-Zone Rig (`ensureWorkZoneLightingRig`):**
     - Lắp cụm đèn chuyên biệt chiếu thẳng khu vực nâng hạ `(0, 5, 0)`: Đèn pha Key trên cao + Đèn viền Rim Light tách nền ngáng/cáp + Hemisphere Bounce mềm (không tăng chi phí shadow map).
     - Tự động bật cường độ đủ sáng (`workZoneLightIntensity >= 1.5`) ở chế độ **Đêm (`night`), Chạng vạng (`dusk`) và `Dark Studio`**, bảo đảm ngáng STS, 8 sợi cáp, ma ní, kiện hàng và bảng thông số HUD luôn sắc nét, tương phản cao.
- [x] **Tiêu chí đạt:** Tại 17:00 VN đỉnh trời thuộc dải xanh lam/tím dịu (không bệt cam); ở chế độ Đêm & `Dark Studio`, `workZoneLightIntensity >= 1.2` chiếu sáng rõ toàn bộ ngáng & cáp.

### Bước 3: Tối ưu Hiệu năng 60 FPS & Dọn dẹp Bộ nhớ GPU (Zero Leak)
- [x] **File mới / sửa:**
  - `src/graphics/PerformanceOptimizer.js` (file mới `< 180` dòng)
  - `src/graphics/SceneRenderer.js` (chỉ hook mỏng `<= 10` dòng gắn `createAdaptivePerfGovernor` + `disposeObject3D`, không làm phình file cũ)
  - `src/sim/physics/step_engine.js` (hook mỏng `<= 4` dòng bọc nhịp gọi `publishCableLoads()` qua `createDomThrottle(..., 55)` để giới hạn cập nhật DOM ở `~18 Hz` và tự `flush()` ngay khi có sự kiện đứt cáp)
- [x] **Chi tiết kỹ thuật:**
  1. **`disposeObject3D(root)`:** Duyệt đệ quy và giải phóng triệt để toàn bộ `.geometry`, `.material` (cả mảng material) và mọi texture (`map`, `normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `emissiveMap`, `alphaMap`), trả về thống kê `{ geometries, materials, textures }`.
  2. **`createDomThrottle(fn, intervalMs = 55)`:** Khống chế tần suất cập nhật DOM telemetry HUD ở mức `15–20 Hz` (`<= 25` lần/giây) thay vì ghi DOM 60 lần/giây, kèm hàm `.flush()` cho thay đổi đột ngột.
  3. **`createAdaptivePerfGovernor(...)`:** Không cấp phát đối tượng mới trong vòng lặp render; khi FPS tụt `< 50 FPS`, tự động hạ nhịp cập nhật bóng đổ (`shadowUpdateStride = 2`) + bước DPR/kích thước `shadowMap` hợp lý và hồi phục mượt khi FPS `>= 57 FPS`.
- [x] **Tiêu chí đạt:** DOM throttle giới hạn `<= 25` lần/giây; `disposeObject3D` giải phóng 100% geometry/material/texture không rò rỉ; không cấp phát rác trong vòng lặp render.

### Bước 4: Golden Tests `test/sts_limits_atmosphere_perf.test.js` & Kiểm chứng Toàn diện
- [x] **File mới:** `test/sts_limits_atmosphere_perf.test.js` (`< 220` dòng, có `// @purpose: ...`)
- [x] **3 bài kiểm thử bắt buộc pass 100%:**
  1. **STS Hoist Limit & Anti-Twist:** Chạy lệnh Kéo liên tục `600` khung hình → xác nhận cao độ dừng êm tại `<= maxHoistY` (không bao giờ lên 60 m), góc xoay yaw & lắc ngáng `< 1.0°`, 4 sợi cáp dưới không xoắn chéo.
  2. **Kiểm chứng Ánh sáng Giờ Việt Nam (17:00) & Chế độ Đêm / Dark Studio:** Kiểm tra khung `17:00` VN màu đỉnh trời có thành phần xanh lam trội hơn đỏ (`b > r`, không bệt cam toàn màn hình), và ở chế độ Đêm (`night`) lẫn `dark_studio` cường độ đèn chiếu khu vực làm việc `workZoneLightIntensity >= 1.2`.
  3. **Kiểm chứng Performance Optimizer:** Chạy 60 khung hình liên tiếp (`1.0 s`) qua `createDomThrottle` → xác nhận số lần gọi DOM `<= 25` lần/giây; chạy `disposeObject3D` trên cụm mesh có geometry/material/CanvasTexture → xác nhận gọi `.dispose()` đủ 100% không rò rỉ.
- [x] **Nghiệm thu cuối (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. `npx vitest run` (toàn bộ `90/90` file test xanh 100%)
  2. `npm run architecture:gate`
  3. `npm run build` & `npm run check:dist`
  4. `npx playwright test e2e/unified-physics.spec.js` (0 lỗi console)
  5. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
