# SafeLift3D v7.2 — Hệ Thống Demo Hướng Tập Tính Chuẩn Nghiệp Vụ Cảng Biển, Vật Lý Game AAA & Đạo Diễn Điện Ảnh (Trait-Driven Port SOP Choreography)

- **STATUS:** `DONE` (Hoàn tất 5/5 Bước v7.2 — `test/v72_trait_driven_port_demo_choreography.test.js` `8/8` PASS cho 10 tổ hợp SOP, `npm run test:aaa` `4/4 PASS (0 vi phạm)` ở `1920×1080`, `auto_verify.ps1` xanh toàn bộ cổng, `LOCK_DIFF_FILES=0`).
- **Nhánh thực thi:** `feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography` (tách sạch từ v7.1.1 `5714ebb`, đã chạy `./scripts/auto_backup.ps1`).
- **Quyền `[LOCK]`:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `src/core/CraneLoadChartEngine.js`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`).
- **Ràng buộc bất biến:**
  - `src/core/demo/*` thuần SI (`m, kg, s, N, rad`), **0 DOM, 0 Three.js**.
  - Mọi file mới giữ **`< 235` dòng**; các file sát trần (`DemoSceneActions.js` `246L`, `DemoSmoothTransitions.js` `241L`, `DemoDirector.js` `236L`, `DemoStsAndParabolicRunner.js` `237L`, `DemoCameraRig.js` `235L`, `TrailerTwistlockVisuals.js` `248L`) **CẤM nhồi code** — chỉ gắn hook delegate `<= 6` dòng (và nếu chạm `>= 245L` thì tách helper gọn).
  - **0% thương hiệu hãng thứ 3**, **0 PII**, `shadowCasters < 900`, Zero-Alloc trong `requestAnimationFrame`, **Anti-Cheat:** không nới lỏng bất kỳ ngưỡng nào trong `AaaWatchdogRules.js`.

---

## Các bước thực thi MVP (5 Bước — `<= 3` file code/bước)

- [x] **Bước 1 (Pha 1) — Sổ Đăng Ký Tập Tính & Trình Biên Dịch Quy Trình Cảng SOP (`src/core/demo/`):**
  - Tạo **`src/core/demo/EntityTraitRegistry.js` (`<= 225L`, thuần SI):**
    - `resolveSimulationTraits(snapshot)` trích xuất đủ 4 trục: **Cargo Traits** (`liftInterface`, `cargoClass`, `massKg`, `hasOog`, `hasLashing`, `sloshSensitive`, `hasMovableRoofOrWalls`), **Rigging Traits** (`grabMode`: `sts_direct | sts_ohf | sts_cable | sts_hook_beam | beam_spreader | beam_hframe | beam_basket | slings_bridle | slings_choker | dual_hook_upend`, `hasFlippers`, `hasStsTwistlocks`, `hasRamshornSwivel`, `hasFlexibleSlings`, `hasTagline`, `isTwinOrTandem`), **Support/Vehicle Traits** nguồn A & đích B (`supportType`, `hasTrailerTwistlocks`, `hasTipperHydraulics`, `has3DofSuspension`, `laneCount`), và **`computeWeightFeelProfile(massKg, sloshSensitive)`** (giảm `40%` gia tốc/jerk cho ISO Tank chống slosh, thời gian dừng Check-Lift `0.5–0.9 s`, độ nhún phuộc & biên độ rung/âm thanh tỷ lệ khối lượng thực).
  - Tạo **`src/core/demo/PortSopChoreographyCompiler.js` (`<= 235L`, thuần SI):**
    - `compilePortDemoChoreography(traits, totalDurationSec)` tự động biên dịch các pha chuẩn hóa `tNorm ∈ [0, 1]` (`{ id, actIndex, tStart, tEnd, actionType, params, cameraShot, captionVi, captionEn }`) kèm `chapters` 8 Hồi song ngữ VI/EN cho đúng 4 nhánh nghiệp vụ:
      - **Nhánh A (`sts_direct`):** `APPROACH_WITH_FLIPPERS_DOWN` (`180°→0°`) → `MICRO_JOG_AND_SEAT` (`<=0.35 m/s`, `±0.09 m`, `±1.2°`, `4/4 LANDED AMBER`) → `STS_LOCK_AND_FLIPPERS_RETRACT` (`0°→90° GREEN` rồi nâng Flippers `0°→180°` mượt `1.2 s`) → `SOURCE_UNLOCK_INTERLOCK` (chỉ sinh khi Nguồn A có `hasTrailerTwistlocks`, lệch nhịp `FL+FR` → `RL+RR` `0.2 s`; chèn `TIPPER_LOWER_VERIFY` nếu là `CONTAINER_TIPPER_40FT`) → `CHECK_LIFT_WEIGHT_FEEL` (`+0.40 m`, dừng `0.5–0.9 s`) → `PARABOLIC_TRANSFER` (`4.0–5.0 m`) → `TARGET_APPROACH_MICRO_SEAT` (Flippers `0°`, cạ nhẹ 1 góc Xe B nhún 3-DOF → nhớm `+0.30 m` → ngồi khít `<= 2 mm`) → `TARGET_LOCK_AND_STS_RELEASE`.
      - **Nhánh B (`sts_ohf`):** Như Nhánh A + pha `OHF_CLEARANCE_INSPECT` kiểm chứng tĩnh không `+2.00 m` vượt hàng OOG.
      - **Nhánh C (`sts_cable | sts_hook_beam | beam_* | slings_*`):** Cấm gọi Flipper/chụp nóc STS; chạy đúng `SLACK_DRAPE_INSPECT` → `PRETENSION_TAKEUP` → `CHECK_LIFT_COG_AND_BETA` → `TAGLINE_AND_SWIVEL_TRANSFER` (có xoay Ramshorn cho `SL-CHB65`) → `PRECISION_TOUCHDOWN` → `TARGET_LOCK_AND_SLACK_OFF`.
      - **Nhánh D (`dual_hook_upend`):** `DUAL_PRETENSION` → `DUAL_LIFT_CLEAR` → `UPEND_0_TO_90_TAIL_CLEAR` (`> 0.3 m`) → `TAIL_HOOK_SLACK_OFF`.
      - **Pha sự cố ngữ cảnh (`CONTEXTUAL_HAZARD_ACT`):** Có moóc có gù → `JAMMED_CORNER_RR_RECOVERY` (quên mở góc `RR` → bênh nhẹ + cảnh báo đỏ → dừng/hạ/mở `RR`/nhấc lại êm, 0 cắt cáp giả đè xe); bãi trống cáp mềm → `WIND_AND_CABLE_EVENT` (gió cấp 8 + lệch CoG / cắt 1 nhánh XPBD an toàn + hồi phục `100%`).

- [x] **Bước 2 (Pha 2) — Cơ Cấu Truyền Động Mượt Game AAA & Âm Thanh Cơ Khí CC0 (`src/ui/demo/choreography/`):**
  - Tạo **`src/ui/demo/choreography/DemoActuatorInterpolator.js` (`<= 225L`):**
    - Nội suy Zero-Alloc 60 FPS: Flippers STS smoothstep + giảm chấn cuối hành trình (`1.2 s`, `0°↔180°` thẳng vào `StsSuiteAssembler` 0 rebuild), Gù STS + LED 3 trạng thái (`0° RED` → `LANDED AMBER` → `90° GREEN` trong `0.85 s`), Gù Moóc Xe A/B lệch pha tự nhiên (`FL+FR` trước `RL+RR` `0.22 s`) + khóa kẹt góc `RR` trong pha sự cố, tốc độ Pretension/Slack-Off theo `WeightFeelProfile` tuân thủ 100% `CableArcLengthGuard`.
  - Tạo **`src/ui/demo/choreography/DemoMechanicalAudioCues.js` (`<= 200L`):**
    - Thuần Web Audio API CC0 (0 file ngoài, tự tắt khi mute) với 5 hiệu ứng: `hydraulic_flipper`, `twistlock_clack`, `air_suspension_hiss` (+ chạm gù trầm tỷ lệ `massKg`), `sling_tension_creak`, `interlock_warn_beep`.

- [x] **Bước 3 (Pha 3A) — Ngữ Pháp Quay Phim Điện Ảnh & Bộ Chạy Demo Tự Phối Hợp (`src/ui/demo/choreography/`):**
  - Tạo **`src/ui/demo/choreography/DemoShotGrammar.js` (`<= 225L`):**
    - 6 cỡ cảnh điện ảnh có mục đích (`ESTABLISHING_HERO`, `FLIPPER_TWISTLOCK_MACRO`, `BOGIE_WEIGHT_LOW`, `PARABOLIC_CHASE`, `BOLSTER_SIGHTLINE_PRECISION`, `DEPARTURE_PULLBACK`) tự tính từ `Box3` thật của Container/STS/Moóc A/B, tốc độ góc `<= 0.22 rad/s`, tôn trọng 100% Section-Scoped Mouse Override.
  - Tạo **`src/ui/demo/choreography/TraitDrivenDemoRunner.js` (`<= 235L`):**
    - Đọc cấu hình hiện tại qua `resolveSimulationTraits` → biên dịch qua `compilePortDemoChoreography` → thực thi từng pha 60 FPS qua `DemoActuatorInterpolator`, `DemoShotGrammar`, `DemoMechanicalAudioCues`, `DemoTransportActions`; tiết lưu phụ đề song ngữ VI/EN `<= 10 Hz` trên `#demo-cinema-hud`; **Snapshot & Restore 100%** mọi trạng thái (Flippers, Twistlocks STS/Moóc, `stsAttachMode`, CoG, Ti Ben, thời tiết) khi kết thúc hoặc bấm `Esc` đột ngột.

- [x] **Bước 4 (Pha 3B) — Nối Hook Mỏng (`<= 6` dòng/file) vào Hệ Demo Hiện Có:**
  - Gắn hook delegate siêu mỏng vào **`src/ui/demo/DemoDirector.js`** (≤ 6 dòng — ủy quyền `TraitDrivenDemoRunner` biên dịch & chạy pha + restore sạch khi `stop()`), **`src/ui/demo/DemoCameraRig.js`** (≤ 5 dòng — nhận shot grammar override từ `DemoShotGrammar`), **`src/ui/demo/DemoHudOverlay.js`** (≤ 4 dòng — đồng bộ tên chương & phụ đề SOP song ngữ). Giữ mọi file chỉnh sửa `< 245` dòng!

- [x] **Bước 5 (Pha 4) — Kiểm Chứng 10 Tổ Hợp Nghiệp Vụ, `npm run test:aaa` (`1920×1080`) & Đồng Bộ Bộ Nhớ v7.2:**
  - Tạo **`test/v72_trait_driven_port_demo_choreography.test.js` (`<= 230L`)** kiểm chứng đủ **10 tổ hợp nghiệp vụ** (STS Direct 45G1 + Skeleton A↔B; STS + Bomb Cart bỏ gù moóc; STS + OHF + 42P3 OOG; STS Cable + ISO Tank 22T6 giảm 40% slosh & 0 Flipper; SL-CHB65 Ramshorn Swivel; Spreader + 4 cáp + Flatbed; Basket + Ống OOG trên đà gỗ; Dual-Hook Upending 0°→90°; Tipper 40ft kiểm tra hạ phẳng 0°; Pha sự cố thông minh `JAMMED_CORNER_RR_RECOVERY` vs `WIND_AND_CABLE_EVENT`).
  - Chạy **`npm run test:aaa`** (Playwright Chromium `1920×1080`) đạt **4/4 PASS (`0` vi phạm 6 Luật AAA)**.
  - Chạy **`./scripts/auto_verify.ps1`** xanh toàn bộ cổng, xác minh `LOCK_DIFF_LINES=0`, cập nhật `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, `STATE.md`, `CONTEXT.md`, `PLAN.md`, chạy `auto_log.ps1`, `auto_map.ps1`, `auto_handoff.ps1` rồi chốt commit sạch trên nhánh `feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography`.

---

## Bổ sung sau (nếu Founder yêu cầu ở v7.2.1+)
- Thanh tua timeline trực tiếp theo từng pha SOP (`micro-jog / check-lift / jammed-corner`) và bộ chọn chế độ quay phim (*Tự động Điện ảnh / Góc Cận Gù / Góc Toàn Cảnh Kỹ Thuật*).
- Dọn 2 lỗi E2E cũ đã ghi nhận ở phiên kiểm toán trước (song ngữ 2 tooltip English + căn dock `hd-720p` + cập nhật 4 spec E2E cũ lệch UI v4.5/v6.0).
