# SafeLift3D v6.1 — Chuẩn Hóa Điểm Nâng Cargo-Centric (STS ↔ Hook), Vật Lý Nhún 3-DOF Độc Lập Từng Xe A/B, Tự Động Tương Phản Màu Container & Full-Width 16:9 Sạch Dock

- **STATUS:** `DONE` (Hoàn tất 5/5 Pha trên nhánh `draft/safelift3d-v6-1-cargo-datum-parity-truck-physics-autocontrast-16x9`, xanh 6/6 cổng `auto_verify.ps1` + `121/121` Vitest `675/675` tests + Playwright Chromium 1920×1080 `3/3` `0` lỗi console + `LOCK_DIFF_LINES=0`).
- **Nhánh thực thi:** `draft/safelift3d-v6-1-cargo-datum-parity-truck-physics-autocontrast-16x9` (tách sạch từ `v6.0` `375f5cf`, đã chạy `./scripts/auto_backup.ps1`).
- **Ràng buộc bất biến:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`); `src/core/` thuần SI (`m, kg, s, N, rad`, 0 DOM/Three.js); mọi file tạo mới hoặc chỉnh sửa **`< 250` dòng** (file cũ `step_engine.js` `926L` chỉ gắn hook mỏng `<= 12` dòng; tạo E2E mới `< 190L` thay vì nhồi `e2e/v50_fleet_decals_twistlock.spec.js`); không tạo script vá tạm; **0% thương hiệu hãng thứ 3** & **0 SĐT / 0 email cá nhân**; `shadowCasters < 900`; Zero-Alloc rAF; xanh **6/6 cổng** `auto_verify.ps1`.

## Các bước thực thi (5 Pha MVP — mỗi file mới/sửa `< 250` dòng)

- [x] **Pha 1 — Chuẩn Hóa Điểm Nâng Cargo-Centric (Đồng Nhất 100% Chuyển Động STS Spreader ↔ Móc Cẩu Hook):**
  - Tạo mới **`src/core/UnifiedLiftDatumSolver.js` (`< 210L`, thuần SI, 0 DOM/Three.js):**
    - Lấy cao độ đáy kiện hàng `targetCargoBottomY = baseSupportY + targetLiftY` & tâm ngang `(cargoTargetX, cargoTargetZ)` làm biến điều khiển thống nhất cho cả 4 chế độ: `hook` (`hookY = baseSupportY + targetLiftY + cargoH + riggingStackH`), `sts_direct` (`spreaderTwistlockY = baseSupportY + targetLiftY + cargoH`, `headblockY = spreaderTwistlockY + spreaderStructuralH + headblockDropGap`, 8 dây tời co giãn theo `headblockY`, **0** lò xo trolley bắn container lên trời), `sts_ohf` (`ohfBottomTwistlockY = baseSupportY + targetLiftY + cargoH`, `spreaderTwistlockY = ohfBottomTwistlockY + 2.438 m`), và `sts_cable` / `hook_beam` (`spreaderPadeyeY = baseSupportY + targetLiftY + cargoH + cableDropH`).
    - Hàm giải đồng nhất tốc độ S-Curve (`0.85 m/s * scale`) & khóa liên động **STS Twistlock `UNLOCKED (0°)`**: khi mở gù STS ở `sts_direct`, kéo tời chỉ nâng khung ngáng STS rỗng, container giữ nguyên `cargoBottomY === baseSupportY`; chỉ khi `LOCKED (90°)` container mới đi cùng ngáng.
  - Cập nhật **`StsUnifiedPhysicsAdapter.js`**, **`StsHeadblockAndTwistlock.js`**, **`StsSpreaderSeating.js`**, **`HoistHeightAndSlewBinder.js`**, **`StsAttachAndSizeActions.js`**, **`DemoStsAndParabolicRunner.js`**, **`DemoSmoothTransitions.js`** (mọi file `< 248L`):
    - Nối quy đổi 2 chiều qua `UnifiedLiftDatumSolver`: chuyển đổi qua lại Hook ↔ STS giữ nguyên cao độ kiện hàng (`0 mm` nhảy vọt); ngang `(X, Z)` bám thẳng tâm hàng, không trôi dạt.

- [x] **Pha 2 — Vật Lý Nhún Phuộc Độc Lập Từng Xe A / Xe B Theo Điểm Chạm 4 Góc Gù (3-DOF: Heave + Pitch + Roll):**
  - Tạo mới **`src/core/PerTrailerContactForceSolver.js` (`< 210L`, thuần SI, 0 DOM/Three.js):**
    - Giải lực tiếp xúc từ 4 góc đáy kiện hàng lên từng rơ-moóc `i` độc lập với **Spatial Gate** (`±0.18 m`): ngoài vùng phủ trả ngay `normalForceN = 0, leverX = 0, leverZ = 0`.
    - Hỗ trợ đầy đủ 4 trạng thái thực tế: (1) khởi tạo Xe A có tải lún sẵn `-0.05..-0.09 m` / Xe B trống `0.000 m`, (2) giảm tải dần khi nhấc rời Xe A (CHỈ Xe A nâng thân về `0.000 m`, Xe B giữ `0.000 m`), (3) cạ gù cục bộ 1–2 góc trên Xe B (`15%–35%` trọng lượng → CHỈ Xe B lún nhẹ `-0.015..-0.035 m` + nghiêng `pitchRad`/`rollRad` về đúng góc chạm, nhớm lên thì CHỈ Xe B hồi về `0`), (4) đặt toàn tải lên Xe B (CHỈ Xe B lún nhún `-0.05..-0.09 m`, Xe A đứng yên tuyệt đối `0.000 m`).
  - Nâng cấp **`src/core/TrailerSuspensionPhysics.js` (`< 220L`)** sang 3-DOF (`heaveY`, `pitchRad`, `rollRad`, giữ tương thích ngược `offsetY`).
  - Cập nhật **`TrailerSuspensionVisualRig.js`**, **`TransportRigBuilder.js`**, **`TransportMultibodyPhysics.js`**, **`DemoTransportActions.js`** (mọi file `< 248L`) & gắn hook mỏng `<= 10` dòng vào **`step_engine.js`**: cô lập 100% instance `rigA` ≠ `rigB`, giữ trục bánh xe bám `Y = 0.000 m` và đồng bộ `cargoY` theo `supportTopY_i`.

- [x] **Pha 3 — Tự Động Tối Ưu Màu Tương Phản Container & Thiết Bị 3D (Auto-Contrast Engine Cho Tab 3 QC/STS & `/app/`):**
  - Nâng cấp **`src/graphics/SmartContainerColorPolicy.js` (`< 230L`)** với hàm thuần `pickAutoContrastContainerHex({ category, bgHex, bgLuminance, slotIndex, presetId })`:
    - Tính độ sáng nền WCAG $L_{\text{bg}}$ (hỗ trợ cả `neutral_studio_dark` & Tab 3 `#0b1120`): nền tối ($L_{\text{bg}} < 0.25$) xoay vòng bảng sáng-đậm né vàng ngáng `#E69E0C` (`#2563EB`, `#DC2626`, `#059669`, `#E2E8F0`, `CR >= 3.2:1`); nền sáng ($L_{\text{bg}} >= 0.25$) dùng bảng đậm sắc nét (`#991B1B`, `#1E3A8A`, `#065F46`, `#334155`, `CR >= 3.5:1`).
    - Bảo vệ Reefer (`*R1` thân trắng/bạc phản nhiệt) & ISO Tank (`*T6/*T8` giữ bồn trắng/inox, tự đổi màu khung `Tank_Frame`); tự gán màu khác nhau từng công cho Twin `2×20ft` / Tandem `2×40ft` / Quad `4×20ft`.
  - Cập nhật **`FleetContrastThemeController.js`**, **`ContainerPaintAndContrast.js`**, **`academy_sts_lab_cargo.js`**, **`academy_sts_lab.js`**, **`IsoContainerCargoBuilder.js`**, **`ThemeGraphicsAndPanelsBinder.js`**, **`VisualContrastPopover.js`** (mọi file `< 248L`): kích hoạt mặc định `autoContrast: true` ở cả Tab 3 `/academy/` & `/app/` + nút bật/tắt `Tự động tương phản (Auto)` mặc định `ON`.

- [x] **Pha 4 — Mở Rộng Bố Cục Full-Width 16:9 Toàn Hệ Thống & Sửa Trùng Đè Dock Đáy `/app/`:**
  - Cập nhật **`src/seo/landing.css`**, **`index.html`**, **`vi/index.html`**: nâng `.wrap` lên `width: 100%; max-width: min(1760px, 95vw); padding-inline: clamp(16px, 2.2vw, 36px);`, Hero 2 cột cân đối `minmax(460px, 1.05fr) minmax(540px, 1.15fr)`, 4 Công cụ 1 hàng 4 cột trên màn `>= 1280px`.
  - Cập nhật **`src/academy/academy.css`** & **`src/academy/academy_sts_lab.css`**: nâng khung Cẩm nang lên `max-width: min(1760px, 96vw)`, Tab 3 QC/STS giữ vùng 3D `>= 74%` bề ngang kèm nút thu gọn panel phải 1 chạm.
  - Cập nhật **`src/styles/workspace_16x9_dock.css`**, **`src/ui/SmartRiggingDockController.js`**, **`src/sim/ui-layout.js`**: định vị động Floating Smart Dock bằng chiều cao thực của thanh dock đáy hiện hữu `+ 8 px` bảo đảm **`intersectionArea === 0`** (`0 px` chồng đè) và vùng nhìn 3D `/app/` `>= 72%` trên `1920×1080`.

- [x] **Pha 5 — Kiểm Chứng Định Lượng 6/6 Cổng, Golden Tests & E2E 1920×1080:**
  - Tạo **`test/v61_cargo_datum_truck_physics_autocontrast_16x9.test.js` (`< 240L`)** kiểm chứng định lượng 4 trụ cột (Cargo-Centric Datum Parity + STS Unlock, 3-DOF độc lập Xe A/B + cạ gù góc, Auto-Contrast WCAG + Twin/Tandem đa màu, CSS Full-Width 16:9).
  - Tạo file E2E gọn mới **`e2e/v61_cargo_datum_trucks_autocontrast_16x9.spec.js` (`< 190L`)** đo thực tế trên Chromium `1920×1080` (`/vi/` rộng `>= 1650 px`, Tab 3 vùng 3D `>= 72%` + màu tương phản, `/app/` `0 px` chồng đè dock đáy + nâng STS `+2.5 m` chuẩn cao độ + Xe A đứng yên `0.000 m` khi Xe B nhận tải).
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, kiểm tra `LOCK_DIFF_LINES=0`, cập nhật `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, `STATE.md`, `CONTEXT.md`, `PLAN.md`, chạy `./scripts/auto_canvas_blueprint.ps1`, `./scripts/auto_log.ps1`, `./scripts/auto_handoff.ps1`.

## Bổ sung sau (nếu Founder cần)
- Biểu đồ real-time 3 trục `Heave / Pitch / Roll` riêng cho Xe A & Xe B trong Telemetry nâng cao.
- Preset cấu hình màu tương phản tùy chỉnh cho từng hãng tàu nội bộ trong bản Enterprise.
