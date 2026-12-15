# BẢNG TỔNG HỢP THÔNG SỐ TOÀN BỘ VẬT THỂ 3D, QUY TẮC TỶ LỆ & LIÊN KẾT HỆ THỐNG — SAFELIFT3D v7.2 (TRAIT-DRIVEN PORT SOP DEMO CHOREOGRAPHY)

> **Tài liệu kiểm toán chuẩn chân lý** (đồng bộ trực tiếp từ mã nguồn & JSON runtime ngày `2026-12-15`, nhánh `feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography`).
> Mọi kích thước đều tuân thủ **Hệ mét chuẩn SI (`1 Three.js unit = 1.000 m`, `kg`, `s`, `N`, `rad`)**, **0% thương hiệu hãng thứ 3**.

---

## 0I. TÓM TẮT CẬP NHẬT CHUẨN HÓA v7.2 (HỆ THỐNG DEMO HƯỚNG TẬP TÍNH CHUẨN NGHIỆP VỤ CẢNG SOP, VẬT LÝ GAME AAA & ĐẠO DIỄN ĐIỆN ẢNH)
- **Sổ Đăng Ký Tập Tính 4 Trục & Trình Biên Dịch Quy Trình Cảng SOP (`src/core/demo/EntityTraitRegistry.js`, `src/core/demo/PortSopChoreographyCompiler.js` — thuần SI `0 DOM / 0 Three.js`):**
  - Trích xuất đủ 4 trục (`Cargo`, `Rigging`, `Support/Vehicle A&B`, `WeightFeelProfile` giảm `40%` gia tốc/jerk chống sóng sánh cho ISO Tank/bồn lỏng, Check-Lift `0.50–0.90 s` tỷ lệ theo khối lượng thực).
  - Tự động biên dịch trình tự SOP chuẩn hóa `tNorm ∈ [0, 1]` cho **4 nhánh nghiệp vụ** (`A_STS_DIRECT`, `B_STS_OHF` kiểm chứng tĩnh không `+2.0 m`, `C_FLEXIBLE_RIGGING` gồm `sts_cable`/`SL-CHB65` xoay Ramshorn/Spreader/Basket/Slings cấm tuyệt đối gọi Flipper, `D_DUAL_HOOK_UPEND` dựng đứng `0°→90°` giữ đuôi `> 0.35 m`), tự bỏ qua mở/khóa gù moóc với `PORT_BOMB_CART_45FT`/`SPMT`, tự chèn `TIPPER_LOWER_VERIFY` cho `CONTAINER_TIPPER_40FT`, và sinh pha sự cố ngữ cảnh (`JAMMED_CORNER_RR_RECOVERY` khi có moóc gù vs `WIND_AND_CABLE_EVENT` trên bãi trống).
- **Cơ Cấu Truyền Động Mượt Game AAA & 5 Âm Thanh Cơ Khí CC0 (`src/ui/demo/choreography/DemoActuatorInterpolator.js`, `DemoMechanicalAudioCues.js`):**
  - Nội suy thủy lực mượt `hydraulicEase` Zero-Alloc 60 FPS: Flippers `1.2 s` giảm chấn cuối hành trình (`0°↔180°`), Gù STS + LED 3 trạng thái (`RED 0° → AMBER LANDED <= 3 mm → GREEN 90°` trong `0.85 s`), Gù Moóc A/B mở lệch nhịp công nhân (`FL+FR → RL+RR`, `0.22 s`) + khoan kẹt 1 góc `RR`, xoay móc Ramshorn `SL-CHB65`.
  - 5 hiệu ứng âm thanh thuần Web Audio API CC0 (0 file ngoài, tự tắt khi mute): `hydraulic_flipper`, `twistlock_clack`, `air_suspension_hiss` (tỷ lệ `massKg`), `sling_tension_creak`, `interlock_warn_beep`.
- **Ngữ Pháp Quay Phim 6 Cỡ Cảnh & Bộ Chạy Tự Phối Hợp (`src/ui/demo/choreography/DemoShotGrammar.js`, `TraitDrivenDemoRunner.js` + hook mỏng `DemoDirector.js`, `DemoCameraRig.js`, `DemoHudOverlay.js`):**
  - 6 cỡ cảnh đo từ `Box3` thật (`ESTABLISHING_HERO`, `FLIPPER_TWISTLOCK_MACRO`, `BOGIE_WEIGHT_LOW`, `PARABOLIC_CHASE`, `BOLSTER_SIGHTLINE_PRECISION`, `DEPARTURE_PULLBACK`), giới hạn xoay `<= 0.22 rad/s`, giữ nguyên Section-Scoped Mouse Override, phụ đề nghiệp vụ song ngữ VI/EN tiết lưu `<= 10 Hz` & Snapshot/Restore 100% khi thoát `Esc`.
  - Xanh **10 tổ hợp nghiệp vụ SOP** (`test/v72_trait_driven_port_demo_choreography.test.js`: `8/8` PASS) + **`npm run test:aaa` 4/4 PASS (`0` vi phạm 6 Luật AAA ở `1920×1080`)** + **`0` chạm `[LOCK-01..06]`**.

---

## 0H. TÓM TẮT CẬP NHẬT CHUẨN HÓA v7.1 & v7.1.1 (AAA PHYSICS & 3D VISUAL REALITY WATCHDOG 1920×1080 + TRIỆT TIÊU 5 LỖI THẬT)
- **Đầu dò Thực tế 3D Thời gian Thực & 6 Luật Bất Biến AAA (`src/debug/AaaSceneRealityWatchdog.js`, `src/debug/AaaWatchdogRules.js`, `scripts/aaa_defect_reporter.mjs`, `e2e/aaa_visual_physics_watchdog.spec.js`):**
  - Đọc trực tiếp `Box3`/`matrixWorld`/`Quaternion` của Mesh Three.js thật mỗi 5 frame (chỉ bật khi `?aaa_probe=1`, **0% overhead FPS thường**), kiểm nghiêm 6 luật `Zero-Gap`, `Zero-Clipping/Floor (>= -8 mm)`, `Cable Law ([0.995..1.02] taut, [0.98..1.015] & T===0 slack)`, `Newtonian/No-Pop`, `Multi-Body Causality`, `Zero-Teleport`.
  - Chụp ảnh riêng `1920×1080` theo từng bộ `(scenario, actOrPhase, ruleId)`, ghi rõ `❌ TIMEOUT` khi quá ngân sách, xuất tự động `auto_memory/AAA_DEFECT_REPORT.md`.
- **Đối chiếu Cơ học Giải tích & Tinh gọn Bộ Test (`test/aaa_mechanics_ground_truth.test.js`, `test/v70_*`):**
  - Khớp tam giác lực 2/4 nhánh (`<= 1.5%`), cân bằng CoG 3 trục + dây dọi Rapier3D, Chaos 6-DOF (4/4 gù đứt Kingpin `125 kN`, 1/4 góc `RR` vặn xoắn, `Twin-20ft` lệch tải, Flat Rack dốc bão mưa), kiểm toán 46 `.glb` Container + 142 cặp Xe–Moóc + Tipper `0°↔45°`; dọn 28 file test cũ trùng lặp/còn tên hãng (`123 → 96` file Vitest, `552/552` PASS, `0` chạm `[LOCK-01..06]`).
- **Triệt tiêu tận gốc 5 lỗi 3D/Vật lý thật trong v7.1.1 (`0` nới lỏng ngưỡng Watchdog):**
  1. **Sàn Container `Cargo ↔ Floor` (`-25.5 mm → 0 mm`):** Rút ngắn thanh dẫn trục `-Y` của `CoG_Axis_Handles` (`src/graphics/CoGGizmoHelper.js`) không đâm vượt đáy container xuống sàn.
  2. **Rơ-moóc Ti Ben `Trailer_A ↔ Floor` (`-45.1 mm / -120.4 mm → 0 mm`):** Phân loại đúng trục bánh Meshopt gộp, giữ nguyên phân cấp nhóm `ArticulatedTipperRig` trên `chassisSprungGroup`, khóa chặn `minAllowedOffset` tính đủ độ hạ góc nghiêng `pitch/roll` (`TrailerSuspensionVisualRig.js`) và xả sạch `tipperRigs`/`suspensionRigs` khi Reset (`FullResetHealHelper.js`).
  3. **Cáp giãn & co rút ăng-ten (`src/rigging/CableArcLengthGuard.js`, `draw_update.js`, `StsSpreaderSeating.js`, `StsAttachAndSizeActions.js`, `DemoSceneActions.js`):** Khóa bất biến chiều dài cung `[0.985..1.012] × L0` cho cả cáp đứng lẫn cáp chùng, ép `tensionT = 0` đúng luật cáp một chiều, không tái sử dụng nét vẽ căng cũ khi cáp vừa chùng, đồng bộ `stsAttachMode` khi thoát Demo đột ngột (`Esc`).
  4. **Hiệu năng Demo 2 Xe `Trailer A ↔ B`:** Xóa vòng lặp render trùng trong `TrailerTwistlockVisuals.js` và render đồng bộ thừa trong `TransportRigBuilder.js`/`TransportScenarioPanel.js`, lọc hộp giới hạn trước khi Raycast gù, tối ưu `geometry.boundingBox` thay `Box3.setFromObject`, bỏ rebuild PMREM khi dừng Demo và đặt trần `0.5× DPR` / `512px` trên WebGL phần mềm (SwiftShader).

---

## 0G. TÓM TẮT CẬP NHẬT CHUẨN HÓA v7.0 (UNREAL AAA AUTONOMOUS MULTIBODY SANDBOX, ĐỒ THỊ SOCKET ISO 1161 VẠN NĂNG & 50-SEED CHAOS MONTE-CARLO)
- **Đồ thị Khớp nối & Tiếp xúc Vạn năng N-Body (`src/core/UniversalSocketAndLockGraph.js`, `src/core/PerTrailerContactForceSolver.js`):**
  - Chuẩn hóa 4 loại cổng cơ khí vạn năng trên mọi thực thể 3D (`ISO_1161_TWISTLOCK_MALE`, `ISO_1161_CORNER_CASTING_FEMALE`, `PADEYE_LIFT_POINT`, `SHACKLE_PIN`): tự động nhận diện trong vùng bắt (`<= 35 mm`, `<= 4°`), tự sinh **Breakable Generic Joint** trong Rapier3D với giới hạn cắt/kéo **`250 kN`** (ISO 1161), tự giải phóng khi mở `0°` và bứt gãy vĩnh viễn khi quá tải.
  - Bổ sung `solveTrailerContactFromRapierPairs` đọc trực tiếp xung lực tiếp xúc N-Body từ Rapier3D Contact Pairs để kích hoạt hệ treo 3-DOF (`Heave + Pitch + Roll`) độc lập cho bất kỳ rơ-moóc nào bị đè/va chạm.
- **Mở khóa có kiểm soát & Khóa lại `[LOCK-01]` (`RiggingMultibodyBridge.js`, `UnifiedHandoverController.js`, `UnifiedPhysicsRuntime.js`, `XpbdFrameOrchestrator.js`):**
  - Dẫn động Kinematic duy nhất cho Móc cẩu / Trolley với gia tốc hữu hạn (`setHoistAccelLimit`) + **Active Anti-Sway Damping** bật/tắt được (`setActiveAntiSway`); bổ sung `registerDynamicEntity` & `collectBodyContactPairs` cho chế độ `autonomousSandboxMode` 6-DOF liên tục.
- **Bộ sinh Hàng trăm Tình huống Ngẫu nhiên có Seed & Hộp đen Chấm điểm (`src/core/StochasticScenarioEngine.js`, `src/ui/RandomScenarioSandboxPanel.js`):**
  - Mulberry32 PRNG tái lập 100% theo `seed`: bốc ngẫu nhiên 35 mã ISO + 8 Hàng Dự Án + 142 cặp Xe–Moóc 4/4 cổng + CoG ẩn (`±0.85 m / ±0.35 m`), kẹt `1/4`–`2/4` gù, gió Beaufort `0..9`, mưa ướt giảm `μ`, thiếu lót góc `D/d`, nền dốc `0..4.5°` + chấm điểm Telemetry Black-Box (`0..100`, Grade `A/B/C/FAIL`).
  - Xanh **50-Seed Chaos Monte-Carlo** (`test/v70_aaa_autonomous_multibody_and_random_seeds.test.js`: `0` xuyên sàn `minY >= -8 mm`, `0` NaN/Infinity).

---

## 0F. TÓM TẮT CẬP NHẬT CHUẨN HÓA v6.2 (ĐIỀU KHIỂN GÙ MOÓC XE A/B + 4 GÓC TRÊN MENU & FLOATING DOCK, KHÓA TƯƠNG THÍCH MOÓC 40/45FT, NGÁNG STS HỒI 4 & DEMO HUD)
- **Điều khiển Mở/Khóa Gù Rơ-moóc Xe A/B & 4 Góc FL/FR/RL/RR (`src/ui/TrailerTwistlockQuickBar.js`, `SmartRiggingDockController.js`, `workspace_16x9_dock.css`, `TransportScenarioPanel.js`, `boot.js`):**
  - Tách bạch rõ **`Gù STS` (`STS Lock`)** và **`Gù Moóc Xe A` / `Gù Moóc Xe B`** + popover 4 góc độc lập `FL | FR | RL | RR` ngay trên Floating Dock (`0 px` chồng đè `#bottom-dock-bar`), nút trạng thái `#btn-top-trailer-locks` trên Menu chính và đưa khối Khóa Gù lên đầu Tab 6.
  - Bảo toàn liên động an toàn chặn mở gù khi moóc đang treo (`trailerMinY > 0.08 m`) & cảnh báo `TWISTLOCK_LOCKED_LIFT_HAZARD`.
- **Khóa tương thích chiều dài rơ-moóc theo Container (`TransportCompatibilityMatrix.js`, `TractorTrailerCoupler.js`, `TrailerTwistlockInterlock.js`, `StsAttachAndSizeActions.js`):**
  - Bổ sung `isTrailerCompatibleWithCargo(trailerSpec, cargoLengthM)` cấm tuyệt đối ghép moóc `20ft` (`SKELETON_20FT_*`, `ISO_TANK_20FT_DROPFRAME`, `RGN_LOWBOY_4AXLE`, `LOWBED_5AXLE_RAMPS`) cho công `40ft`/`45ft`, tự động chuyển cặp xe–moóc hợp lệ khi đổi cỡ Container và bảo đảm đủ 4 gù trên cả Xe A & Xe B.
- **Sửa lỗi Ngáng STS Demo Hồi 4 & Căn gọn Cinema Demo HUD (`DemoStsAndParabolicRunner.js`, `DemoSmoothTransitions.js`, `DemoTransportActions.js`, `StsUnifiedPhysicsAdapter.js`, `demo_cinematic.css`):**
  - Demo Hồi 4 (`demoEccentricCogTilt`, nghiêng CoG `>= 6°`) tự chuyển Ngáng STS sang chế độ **Đấu cáp 4 nhánh qua 4 Pad-Eyes (`stsAttachMode = 'cable'`)** nối chặt container (và đồng bộ quaternion + khít `<= 3 mm` khi ở `sts_direct`), phục hồi chế độ cũ cuối Hồi 4.
  - `#demo-cinema-hud` đặt `bottom: calc(env(safe-area-inset-bottom, 0px) + 18px)`, `width: min(1280px, 94vw)` với letterbox `14px` bảo đảm 100% 8 nút `HỒI 1..8` nằm gọn trong màn hình `1920×1080` & `1366×768`.

---

## 0E. TÓM TẮT CẬP NHẬT CHUẨN HÓA v6.1 (ĐIỂM NÂNG CARGO-CENTRIC STS ↔ HOOK, NHÚN 3-DOF ĐỘC LẬP TỪNG XE A/B, AUTO-CONTRAST CONTAINER & FULL-WIDTH 16:9 SẠCH DOCK)
- **Điểm nâng thống nhất Cargo-Centric (`src/core/UnifiedLiftDatumSolver.js`, `StsUnifiedPhysicsAdapter.js`, `StsHeadblockAndTwistlock.js`, `StsSpreaderSeating.js`, `HoistHeightAndSlewBinder.js`, `StsAttachAndSizeActions.js`, `DemoStsAndParabolicRunner.js`, `DemoSmoothTransitions.js`):**
  - Lấy `targetCargoBottomY = baseSupportY + targetLiftY` làm biến điều khiển chung cho cả 4 chế độ (`hook`, `sts_direct`, `sts_ohf`, `sts_cable`/`hook_beam`), giữ nguyên cao độ `0 mm` khi chuyển Hook ↔ STS và áp khóa liên động **STS Twistlock `UNLOCKED (0°)`** (chỉ nâng ngáng STS rỗng, container đứng yên trên nền/moóc).
- **Vật lý nhún 3-DOF độc lập từng Xe A/B (`src/core/PerTrailerContactForceSolver.js`, `TrailerSuspensionPhysics.js`, `TrailerSuspensionVisualRig.js`, `TransportRigBuilder.js`, `TransportMultibodyPhysics.js`, `DemoTransportActions.js`):**
  - Cô lập 100% `rigA` ≠ `rigB` theo Spatial Gate 4 góc (`±0.18 m`): Xe A có tải 30t lún sẵn `<= -0.045 m`, Xe B trống `0.000 m`; nhấc khỏi Xe A chỉ Xe A hồi về `0.000 m`; cạ gù lệch góc trên Xe B chỉ Xe B lún nhẹ & nghiêng `pitchRad`/`rollRad`; đặt tải 30t lên Xe B chỉ Xe B lún `<= -0.045 m`, Xe A đứng yên tuyệt đối `0.000 m`.
- **Auto-Contrast Container mặc định (`SmartContainerColorPolicy.js`, `FleetContrastThemeController.js`, `VisualContrastPopover.js`, `academy_sts_lab_cargo.js`, `academy_sts_lab.js`, `IsoContainerCargoBuilder.js`, `ThemeGraphicsAndPanelsBinder.js`):**
  - Hàm thuần `pickAutoContrastContainerHex` đạt WCAG `>= 3.2:1` nền tối (`#2563EB/#DC2626/#059669/#E2E8F0`) & `>= 3.5:1` nền sáng (`#991B1B/#1E3A8A/#065F46/#334155`), bảo vệ trắng phản nhiệt Reefer & thân bồn ISO Tank, đa màu Twin/Tandem, bật mặc định `autoContrast: true` ở cả Tab 3 `/academy/` & `/app/`.
- **Full-Width 16:9 & `0 px` chồng đè Dock đáy (`landing.css`, `academy.css`, `academy_sts_lab.css`, `workspace_16x9_dock.css`, `SmartRiggingDockController.js`):**
  - `.wrap` đạt `max-width: min(1760px, 95vw)` (`/vi/` rộng `>= 1650 px`, 4 công cụ 1 hàng), Tab 3 `/academy/` vùng 3D `>= 74%` kèm nút `Collapse Panel` (`> 94%`); `#sl-smart-rigging-dock` định vị động phía trên `#bottom-dock-bar` bảo đảm **`intersectionArea === 0` (`0 px` chồng đè)**.

---

## 0D. TÓM TẮT CẬP NHẬT CHUẨN HÓA v6.0 (PARABOL 4–5M, HỆ THỐNG TREO NHÚN RƠ-MOÓC, WORKSPACE 16:9 + SMART TOGGLE, TƯƠNG PHẢN 4 NHÓM & SEO/GEO)
- **Quỹ đạo Parabol 4–5 m đồng nhất & Diệt lag Demo 10 Hz (`DemoCraneMotionProfile.js`, `DemoStsAndParabolicRunner.js`, `DemoDirector.js`):**
  - Chuẩn hóa `computeParabolicPeakBottomY` kẹp đỉnh đáy kiện hàng trong **`[4.0, 5.0] m`** trên mọi phương án (STS, Cáp mềm, Dầm nâng), kèm Homing & Jiggle `0.30–0.50 m` trước khi sập khít `<= 2 mm`.
  - Tiết lưu cập nhật DOM HUD Demo `DEMO_HUD_THROTTLE_MS = 100` (`<= 10 Hz`) chống nghẽn trình duyệt.
- **Hệ Thống Treo Khí Nén & Nhíp Rơ-moóc (`TrailerSuspensionPhysics.js`, `TrailerSuspensionVisualRig.js`, `TransportRigBuilder.js`, `TransportMultibodyPhysics.js`):**
  - Bộ giải bậc 2 chuẩn SI ($f_n = 1.45\text{ Hz}$, $\zeta = 0.28$, `1.88 mm/t`): nhấc container `30t → 0t` sàn moóc nảy lên **`+5..10 cm`**, đặt chạm gù `0t → 30t` sàn moóc lún xuống **`-5..10 cm`** kèm 2–3 nhịp tắt dần + pitch theo CoG; cụm trục bánh `wheelsAxlesGroup` giữ bám cứng mặt đường `Y = 0.000 m`.
- **Workspace 16:9, Floating Dock & Smart Toggle Buttons (`SmartRiggingDockController.js`, `workspace_16x9_dock.css`, `StsSuiteControlsUi.js`, `academy_sts_lab_ui.js`):**
  - Giới hạn chiều rộng bảng thông số để viewport 3D chiếm **`>= 72%`** màn hình 16:9 (`100%` khi thu gọn); đồng bộ 3 nút thông minh (**Flipper** Xanh/Thép `180°` ↔ Vàng/Cam `0°`, **Twistlock** Xanh lá `0°` ↔ Đỏ `90°`, **Cycle Khổ Ngáng** `20→30→40→45→2×20ft`) trên cả `/app/` lẫn Tab 3 `/academy/`.
- **Tương phản 3D 4 Nhóm Màu Độc Lập, Subtle Edges 28° & Neutral Studio (`FleetContrastThemeController.js`, `VisualContrastPopover.js`, `CadEdgesAndStudioEnv.js`, `HorizonSkyDome.js`):**
  - Đổi màu `0 ms` lưu `localStorage` cho 4 nhóm (*Container WCAG 2.1, Ngáng/Dầm, Đầu kéo/Moóc, Cáp/Ma ní*), thêm viền cạnh mảnh `subtle_edges` (`28°`, `opacity: 0.24`, `0 shadowCaster`) và 2 preset `neutral_studio` / `neutral_studio_dark`.
- **Chiến lược SEO & GEO (`public/llms.txt`, `src/seo/geo_structured_data.js`, `index.html`, `vi/index.html`, `academy/index.html`, `vi/cam-nang/index.html`):**
  - Bổ sung lớp văn bản tĩnh Hàng hải/Cảng biển, khối **E-E-A-T Tác giả Lê Việt Phương (14 năm thực chiến CMIT)** và Schema.org JSON-LD `@graph` (`SoftwareApplication` + `Person` + `FAQPage`) + `public/llms.txt` với **0 SĐT / 0 email cá nhân**.

---

## 0C. TÓM TẮT CẬP NHẬT CHUẨN HÓA v5.9 (60 FPS HỆ STS, 100% CONTAINER ISO `.glb` v8.0 TAB 3 & DEMO QUỸ ĐẠO PARABOL + CĂN GÙ THỰC TẾ)
- **Tối ưu 60 FPS iGPU cho toàn bộ 6 dòng STS & dọn sạch 3 file thừa v5.7:**
  - Xóa hẳn `StsSpreaderArticulation.js`, `StsSpreaderMainFrameHelper.js`, `StsSpreaderPartsHelper.js` (`0` tham chiếu).
  - `StsPbrTextures.js` + `StsPbrMaterials.js`: bản đồ fBm `256×256 / 3 octaves` + **Global Singleton Cache** có refCount (tạo vật liệu lần 2 **`< 0.01 ms`** `<< 2 ms`).
  - `StsSuiteLazyFactory.js` + `StsSuiteAssembler.js`: **Lazy Per-Family Build** (chỉ dựng đúng `1` dòng ban đầu, dựng lười dòng khác khi bấm đổi) + **Dirty-Flag `getEnvelopeMetrics()`**; kiểm soát **`shadowCasters <= 85`** trên mọi dòng (`twin_sts=33`, `single_sts=25`, `tandem_sts=69`, `ohf=42`, `hook_beam=14`, `headblock=4`).
  - `StsSpreaderMeshBuilder.js`: **Zero-Rebuild Instance Reuse** (`suite.setState` + `applyPoseInstant` `0 ms` khi đổi cỡ/Flipper/Twistlock/Tandem Gap/Swivel trong `/app/`).
  - `academy_sts_lab.js` + `academy_sts_lab_ui.js`: **Smart Idle Sleep (`1.0 s`)** ngưng render khi rảnh (`0%` GPU), thức dậy tức thì `0 ms`, trần `DPR <= 1.5`, và hash DOM Force Chain chống ghi `innerHTML` thừa.
- **Thư viện 35 mã Container ISO `.glb` v8.0 thật trong Tab 3 (`/academy/` & `/vi/cam-nang/`):**
  - `academy_sts_lab_cargo.js` + `StsIsoCargoCatalogHelper.js`: gỡ 100% hộp procedural giả, nối trực tiếp vào `IsoContainerGlbLoader.js`, gắn tem ISO 6346/CSC/IMDG/ISO Tank (`ContainerMaritimeTagsHook.js`) & 8 màu sơn WCAG 2.1 + *Đa màu tự động* (`ContainerPaintAndContrast.js`, bảo vệ Reefer trắng & thân bồn ISO Tank), chia sẻ GPU `BufferGeometry` an toàn LRU cache, chống race-condition `requestToken`, tự chuyển mã cùng họ khi đổi cỡ (`45R1 → 22R1`, `OHF → 42U1` kèm kiện OOG nhô trong tĩnh không `2.0 m`), và truyền `iso` + `color` + `oog` sang `/app/`.
- **Đại tu Demo 3D Quỹ đạo Parabol 5 Pha + Hạ chậm/Lệch/Nhớm căn gù + Chụp/Nhả Ngáng STS (`src/core/DemoCraneMotionProfile.js`, `src/ui/demo/DemoStsAndParabolicRunner.js`):**
  - **5 giai đoạn chuẩn lái cẩu bờ QC/RTG (`u ∈ [0, 1]`):** (1) *Check-Lift* (`0..0.12`, `+0.40 m` + dừng kiểm phanh), (2) *Parabolic Transfer Arc* (`0.12..0.56`, đỉnh `H_arc ∈ [2.6, 3.8] m` + lắc con lắc `|swayRoll| <= 2.2°`), (3) *Creep Approach + Slight Misalignment* (`0.56..0.72`, `<= 0.35 m/s` xuống `yB+0.09 m` lệch `+0.11 m / -0.08 m / +1.4°` + chạm nhẹ CC0), (4) *Micro-Rehoist & 2 Micro-Jog Alignment* (`0.72..0.88`, nhớm `+0.38 m` lên `yB+0.47 m`, 2 nhịp nhích về `0.000 m / 0°`, tự chuyển camera `TWISTLOCK_MACRO`), (5) *Final Precision Seat* (`0.88..1.00`, `<= 0.22 m/s` ngồi khít `<= 2 mm` + khóa 4/4 gù).
  - **Chu trình Ngáng STS Spreader trong Demo:** Chụp nóc (`+1.6 → +0.15 m`, Flippers `0°` DOWN, lệch `±0.09 m` → nhớm `+0.32 m` → căn tâm → ngồi khít → khóa `90°` LED Xanh → gập Flippers `180°`) và Nhả ngáng sau khi hạ (`90° → 0°` LED Đỏ → rút ngáng trống lên `+1.2 m`), giữ trọn 8 Hồi Full-Track & `slopeDeg === 0`.

---

## 0B. TÓM TẮT CẬP NHẬT CHUẨN HÓA v5.8 (XÓA SẠCH 100% STS CŨ & BỘ 6 DÒNG THIẾT BỊ QC/STS 1:1 TỪ `STS.html`)
- **Xóa sạch 100% di tích STS cũ (0 mesh lẫn lộn):** Đã xóa vĩnh viễn 3 file dựng STS cũ (`StsBrommaVisualBuilder.js`, `StsStinisDetailsBuilder.js`, `StsFleetCadLoader.js`), rút gọn `StsFeetAndHeadblock.js` không còn dựng Headblock/chân gù cũ, và gom `StsFleetCatalog.js` + `RiggingMassBreakdown.js` về 1 nguồn chân lý duy nhất `src/core/sts/StsSuiteSpecs.js`.
- **Tái cấu trúc trọn vẹn 1:1 toàn bộ 6 dòng thiết bị QC/STS từ `STS.html` (14 module `< 240` dòng, 0% thương hiệu hãng thứ 3):**
  - `src/core/sts/`: `StsSuiteSpecs.js` (đủ 6 dòng + Tandem Headblock + tọa độ Pad-Eyes/Ramshorn/Twistlocks) & `StsForceChainEngine.js` (Live Top-Down Force Chain tách Ground Reaction vs Airborne load, `SAFE | WARN | OVERLOAD`).
  - `src/graphics/sts/`: `StsPbrTextures.js`, `StsPbrMaterials.js` (4-octave fBm weathered PBR, dầu mỡ, chevron 45°, Weathering `0–100%`), `StsGeometryPrimitives.js`, `StsFlipperPrimitives.js` (V-Scoop `corner` 45° + `endface` cho khe giữa Tandem), `StsHeadblockBuilder.js` (puly rãnh V Lathe `Ø0.71 m` xoay theo `hoistY/0.324`, 8 cáp U-reeved, thang OSHA `165 mm`, cáp Umbilical), `StsTandemBridgeBuilder.js` (cầu thủy lực tách ngang `120–1600 mm`), `StsSpreaderRigBuilder.js` + `StsSpreaderArmsHelper.js` (HPU chi tiết, 4 đèn LED mái che rỗng, dầm I sole `5.0 m` dầu mỡ + xích polymer Drag Chain `180°`, Twin-Lift Drop Box bọc giáp), `StsOhfBuilder.js` (OHF `#E66E00` linear `[0.791,0.155,0]`, Clear H `2.00 m`, rộng `<= 2.431 m`), `StsHookBeamBuilder.js` (`SL-CHB65`, 2 lỗ càng xe nâng xuyên thấu `360×115 mm`, 4 tai cẩu góc ngoài, chân chống A-frame `Ø124 mm`, xoay `360°`, Móc đôi Ramshorn DIN 15402B + 2 lẫy đỏ), `StsRiggingHardwareHelper.js`, `StsSuiteAssembler.js`.
- **Đồng bộ 100% ở cả Tab 3 `/academy/` (`/vi/cam-nang/`) và Xưởng `/app/`:** Đủ 6 dòng thiết bị, Tandem `2×40ft` & Quad `4×20ft`, Tandem Gap `120–1600 mm`, Ramshorn Swivel `0°–360°`, PBR Weathering `0–100%`, Live Top-Down Force Chain, 7 góc camera nhanh, và khóa Ma ní `<= 4 mm` vào đúng Pad-Eyes / Ramshorn của từng dòng.

---

## 0A. TÓM TẮT CẬP NHẬT CHUẨN HÓA v5.7 (TÍCH HỢP KÉP `STS.html` + TI BEN 4 ĐỐT + CLEAR DECK 17 MOÓC + FULL-TRACK 8 HỒI)
- **Tích hợp kép lõi `STS.html` chuẩn ISO 668 / ISO 1161 (`StsSpreaderIsoSpecs.js`, `StsSpreaderPartsHelper.js`, `StsSpreaderMainFrameHelper.js`, `StsSpreaderArticulation.js`, `StsSpreaderIsoBuilder.js`):**
  - Lọc sạch 100% 2 thương hiệu hãng trong `STS.html` (`Crosby`, `Evergreen`) → 0% thương hiệu thứ 3; đủ 6 chế độ ống lồng (`20ft / 30ft / 40ft / 45ft / 2x20ft_cell / 2x20ft_sep`), 4/8 gù stadium rèn `0°↔90°`, 4 cánh V-Scoop Flippers `0°↔180°` không xuyên khổ `2.438 m`, tủ HPU, dải LED tín hiệu, Twin-Lift Drop Box và 4 tai cẩu hàn lõm **40T OOG Pad-Eyes** tại chính xác `X = ±(xOuter - 0.035)`, `Y_pin = +0.1742 m` (trong `/app/` tại `Y = -0.1658 m`), `Z = ±0.875 m`.
  - **Tab 3 độc lập ở `/academy/` & `/vi/cam-nang/` (`academy_sts_lab.js`, `academy_sts_lab_ui.js`, `academy_sts_lab.css`):** Lazy-Load `0 KB` Three.js khi chưa mở Tab 3, dọn sạch WebGLRenderer/VRAM khi rời tab, đủ điều khiển tương tác & nút 1 chạm đẩy thẳng cấu hình sang `/app/`.
  - **Thay thế 100% Ngáng STS bên trong `/app/` (`StsSpreaderMeshBuilder.js`, `LiftPointAnchorsAndSpecs.js`, `hoist_contacts.js`, `UnifiedShackleSync.js`, `StsUnifiedPhysicsAdapter.js`, `StsAndBeamModeUi.js`):** Khớp gù nóc container `<= 3 mm`, giữ nguyên OHF `+2.0 m`, và khóa tâm chốt Ma ní & cáp 4 nhánh vào đúng lỗ **Lifting Points (Pad-Eyes)** với sai số `<= 4 mm` trên đủ cỡ `20/30/40/45ft/Twin`.
- **Tổng diệt xuyên khối 3D (`TrailerTipperRig.js`, `MeshPenetrationGuard.js`, `TransportCompatibilityMatrix.js`, `CompassAndHomePadMarks.js`):**
  - **`CONTAINER_TIPPER_40FT`:** Bóc sạch khung ben vàng & ti ben đóng băng cao `4.70 m` trong `.glb`, dựng **Cụm Khung Ben + Ti Ben Thủy Lực 4 Đốt** xoay quanh bản lề đuôi `0° ↔ 45°` (mặc định `0°` phẳng 100%, 0 mm xuyên container; kéo thanh trượt `Góc nâng Ti Ben` trong Tab 6 nghiêng đồng bộ khung ben, 4 đốt ti ben, container khóa gù & collider mặt nghiêng Rapier3D).
  - **Khoang Sàn Trống Thực (`Clear Deck Envelope`) cho đủ 17 moóc:** Đo trực tiếp vách chắn đầu (`FLATBED/DROPSIDE/COIL`), bậc cổ ngỗng & cầu dẫn (`LOWBED_5AXLE_RAMPS` `9.30 m` chặn container 40ft, `RGN` `8.75 m`, `STEP_DECK` `12.48 m`) → kẹp hàng cách mọi vách/bậc `>= 40 mm`; kiểm toán Real Sub-Mesh AABB Đầu kéo ↔ Rơ-moóc `<= 5 mm`; dịch 4 dấu chữ L sàn sang bãi hạ (`trailer_to_ground`) và ẩn sạch dưới gầm bánh xe (`trailer_to_trailer`).
- **Chế độ Demo Full-Track 8 Hồi (`DemoTimelineScript.js`, `DemoTransportTimeline.js`, `DemoDirector.js`, `DemoHudOverlay.js`):** Xóa trần `38–40 s`, chuẩn hóa `tNorm ∈ [0, 1]` khớp 100% `audio.duration` (dự phòng `165.0 s`), khóa `slopeDeg === 0`, 8 Hồi có kéo lệch CoG nghiêng `>= 6°`, bão `>= 18 m/s`, cắt 1 cáp XPBD đúng cú drop nhạc trên bãi trống an toàn (0% rủi ro đè xe), hồi phục hoàng hôn + Snapshot/Restore 100% kể cả góc Ti Ben & CoG; HUD hiển thị `MM:SS / MM:SS` + 8 nút `Hồi 1..8`.

---

## 0. TÓM TẮT CẬP NHẬT CHUẨN HÓA v5.4 → v5.6
- **Phân vai 18 tài sản Đầu kéo (`TransportCompatibilityMatrix.js`):** 13 đầu kéo độc lập (`tractor`), 1 phụ kiện cổ ngỗng trung gian (`17_RORO_GOOSENECK_40T` = `adapter` tự động chèn thành tổ hợp 3 mảnh `08 + 17 + PORT_ROLL_TRAILER_RORO`), 1 cụm nguồn (`18_SPMT_DETACHABLE_PPU_360KW` = `ppu_module` khóa 1-1 với `SPMT_6AXLE_PPU`), và 3 xe chuyên dụng (`10/15/16` = `specialized_non_container`).
- **Phân vai 32 Rơ-moóc & Ma trận 4/4 cổng:** 9 moóc `ISO_CONTAINER_FLEET` + 8 moóc `PROJECT_OOG_FLEET` = **17 moóc cẩu hàng** (`topLiftCapable: true`); loại sạch **15 moóc `NON_LIFT_REFERENCE`** (`topLiftCapable: false`: thùng kín/ben/bồn liền/lồng ô tô) khỏi bộ chọn cẩu container; **142 cặp** vượt qua đủ 4 cổng (loại khớp, chiều cao `<= 0.14 m` / thủy lực cảng, SAE J701 `>= 0.65 m` & `>= 0.15 m`, chống xuyên lốp-gầm `>= 40 mm` & chân chống `>= 250 mm`).
- **Khóa khít 0 mm Gù Rơ-moóc ↔ Container v5.6 (`<= 3 mm`):** Đo tâm bolster thực `bolsterCenterLocalX` trên từng moóc (`SKELETON_20FT_2AXLE: -0.5535 m`, `SKELETON_20FT_US_SLIDER: -1.8935 m`, `ISO_TANK_20FT_DROPFRAME: +1.150 m`, `LOWBED: -1.400 m`, `STEP_DECK: -1.700 m`) → dịch cả tổ hợp theo `cargoAlignOffsetX = -bolsterCenterLocalX`; ẩn sạch toàn bộ dải gù tĩnh gốc (kể cả gù thừa trên moóc 12–16 gù) và chỉ dựng đúng 4 cụm gù hoạt động; tự ẩn đà kê gỗ (`Timber_Dunnage`) khi bật moóc.
- **Đủ 35/35 Mã Container ISO, Diệt trùng `EMPTY LIFT ONLY` & Dán Trực Tiếp Thân Trụ ISO Tank v5.6:**
  - Luật **Single Source of Truth (`inspectBakedContainerMarkings`)**: cấm spawn `decal_forklift_empty_only` nếu `.glb` đã có sẵn chữ nâng rỗng (`=== 1` dòng/bên), cấm spawn trùng tam giác/băng HC, chống race-condition bằng `requestToken`.
  - `imdg_rear_door_left_bay2` nằm trọn trong `Bay L2` (+4.5 mm + `polygonOffset`), `device_3d_iot_smart_tracker` giữa `Bay L1`, ô Check Digit `Bay R2` giữ lề phải `>= 55 mm`, 100% Bảng UN Cam điền đủ **4 chữ số UN** (`512×205`), Platform `29P0` dùng **CSC Compact Ngang `200×100 mm`** & OOG sát `wood_deck` (`<= 2 mm`).
  - **ISO Tank `22T6/22T8/42T6` (0 thanh giá đỡ tự chế):** Gỡ bỏ 100% `TankPlacardRack` của v5.5; toàn bộ tem 2 mặt hông (IMDG, UN 4 số ở `+0.36 m`, `FOODSTUFFS ONLY`, Ô nhiễm biển/Nhiệt độ) uốn cong đồng tâm **`24 × 8`** trực tiếp lên thân trụ tròn `Tank_Vessel` (`R + 0.0025 m`); tem 2 đầu chiếu Raycast **`12 × 12`** trực tiếp lên chỏm cầu cong `Tank_Vessel` cách thang `>= 140 mm`; `plate_iso_tank_data` & Tam giác Điện `115 mm` ốp sát dầm thép có sẵn của `Tank_Frame` (`<= 3 mm`, `|Z| <= 1.219 m`).
- **Ngáng STS 3D CAD Mới 100% Mặc Định v5.6:** Gỡ bỏ nhánh `.obj` cũ đè trong `StsSpreaderMeshBuilder.js`, kích hoạt 100% bộ **13 mẫu Ngáng STS Fleet CAD `.glb` (`?v=v56`)** kèm bộ chọn nhanh 12 cấu hình trên UI (`Twin 20/30/40/45ft`, `Single 40ft`, `Twin 2×20ft`, `Tandem 2×40ft`, `Quad 4×20ft`, `OHF`, `Hook Beam 65T`), tự cập nhật tự trọng (`8.5–23.5 t`) & SWL (`45–100 t`).
- **Chế độ Demo Điện Ảnh Kịch Tính v5.6:** Khóa cứng `slopeDeg === 0`; 6 góc quay điện ảnh (`HERO_LOW_SWEEP`, `TWISTLOCK_MACRO`, `TECH_INSPECT_ORBIT`, `TRANSFER_CHASE_TRACK`, `TOUCHDOWN_PRECISION`, `STORM_IMPACT_DRAMATIC`) & 4 kịch bản trọn vẹn (`trailer_to_trailer`, `trailer_to_ground`, `ground_to_trailer` 38–40s hoàn tất mở gù → nhấc → sang làn → **hạ đặt khít `<= 10 mm`** → **khóa 4/4 gù**; Bãi trống có bão cấp 8–9 + cắt 1 nhánh cáp + zoom 3.2 s + hồi phục 100%).
- **Dọn nợ kỹ thuật:** Đã xóa hẳn 2 file shim chết `OpenTopIsoMesh.js` & `ReeferMachineryMesh.js` (0 tham chiếu toàn repo).

---

## 1. HỆ QUY CHIẾU, QUY TẮC TỶ LỆ & RÀNG BUỘC ĐỒ HỌA / VẬT LÝ TOÀN CỤC

| Hạng mục | Quy chuẩn áp dụng | Ghi chú triển khai |
| :--- | :--- | :--- |
| **Đơn vị hệ trục** | `1 unit = 1 m` · Trọng lực `g = 9.81 m/s²` | `src/core/` thuần SI (Physics Quarantine: 0 DOM, 0 Three.js) |
| **Hệ trục thế giới (World)** | `+X`: Chiều dài hàng / mũi xe · `+Y`: Chiều cao (`Y = 0.000 m` mặt sàn bê tông) · `+Z`: Bên trái xe / chiều ngang | Xe GLB gốc hướng `+Z` được xoay `rigYawRad = +π/2` (`+Z → +X`, `+X → -Z`) |
| **Gốc trục dọc Container** | `/app/`: tâm hình học ở `0` (đáy tại `-H/2`, nóc `+H/2`) · `/academy/`: đáy tại `Y = 0` (nóc `+H`) | `verticalOrigin = "center"` (`/app/`) vs `"bottom"` (`/academy/`) |
| **Đồng bộ RigidBody ↔ Mesh** | `nodePos = p_rig - q_rig * c_rig` (xoay đúng quanh `worldCoG`) | Triệt tiêu 100% sai số tách khớp 2–3 m và lỗi chìm âm sàn |
| **Single Rapier3D World** | `FixedStepLoop`: `fixedDt = 1/60 s`, `substeps = 8`, `solverIterations = 16`, `CCD = true` | 1 thế giới duy nhất cho Sàn + Móc + Ngáng + Cargo + Xe A + Xe B |
| **Hard Floor Guard** | Post-solve clamp kiểm đủ 8 đỉnh mọi Compound Collider | Cam kết `minY >= -0.008 m` (0 mm chìm sàn), `restitution = 0.12`, `friction = 0.85` |
| **Hiệu năng WebGL iGPU** | `SRGBColorSpace`, `ACESFilmicToneMapping`, `shadowCasters < 1200` | Mục tiêu 60 FPS iGPU (`High`), tự hạ bậc nếu FPS `< 45` quá `2.0 s` |
| **Khóa kích thước ISO** | Kích thước phủ bì `L×W×H` của 35 mã Container ISO 668 bị khóa chỉnh tự do | Pallet-Wide `4EG1/LEG1`: `ext.W = 2.500 m`, `twistlockSpanW = 2.438 m` |

---

## 2. ĐỘI XE ĐẦU KÉO — 18 MẪU TRACTORS (1:1 SI)

- **Phân bố trọng lượng thực & CoG (`TransportPhysicsProfile.js`):** `4×2`: `6.8–7.5 t`, `6×4`: `8.4–9.6 t`, `8×4/10×4`: `11.2–13.2 t`; CoG động cơ+cabin nằm lệch **trước mâm kéo Fifth-Wheel `1.65 – 2.15 m`** tại `Y = 1.05 m` → khi bị nhấc treo lơ lửng tự nhiên chúi mũi **`19° – 35°`**.
- **5 Khối Compound Box Colliders:** (1) `tractor_cab_bumper`, (2) `tractor_chassis_fifthwheel` (đỉnh thấp hơn mặt dưới dầm moóc `>= 60 mm`), (3) `tractor_front_wheels` (`Y = 0.000 m`), (4) `tractor_rear_wheels` (`Y = 0.000 m`), (5) `tractor_fuel_steps`.

| # | ID Đầu kéo | Vai trò / Lớp khớp | L × W × H (m) | Khối lượng thực (kg / t) | Mâm kéo `anchorM` (X,Y,Z m) | Lưng Cabin `cabRearZ` (m) | Đuôi Chassis `minZ` (m) | Phạm vi ghép 4/4 cổng |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | `01_EU_CABOVER_4X2_STANDARD` | `tractor` · `FW_STD_HIGHWAY` | 6.30 × 3.00 × 4.38 | **7,200 kg** (7.20 t) | (0.00, 1.18, -1.63) | 0.462 | -3.030 | Moóc tiêu chuẩn (`kpY ∈ [1.04, 1.32] m`) |
| 2 | `02_EU_CABOVER_4X2_LOWDECK_MEGA` | `tractor` · `FW_LOWDECK_MEGA` | 6.29 × 3.00 × 4.34 | **7,050 kg** (7.05 t) | (0.00, 0.96, -1.63) | 0.490 | -3.010 | Moóc gầm thấp / Slider / Combi EU (`kpY <= 1.10 m`) |
| 3 | `03_EU_CABOVER_6X2_MIDLIFT` | `tractor` · `FW_STD_HIGHWAY` | 6.61 × 3.00 × 4.38 | **8,400 kg** (8.40 t) | (0.00, 1.18, -1.50) | 0.762 | -3.030 | Moóc tiêu chuẩn (`kpY ∈ [1.04, 1.32] m`) |
| 4 | `04_VN_ASIA_CABOVER_6X4_HEAVY` | `tractor` · `FW_STD_HIGHWAY` | 7.30 × 3.00 × 4.50 | **8,800 kg** (8.80 t) | (0.00, 1.34, -1.71) | 0.914 | -3.530 | Moóc tiêu chuẩn & Heavy (`kpY ∈ [1.20, 1.48] m`) |
| 5 | `05_US_CONVENTIONAL_6X4_DAYCAB` | `tractor` · `FW_STD_HIGHWAY` | 7.37 × 2.90 × 3.53 | **8,500 kg** (8.50 t) | (0.00, 1.22, -1.71) | -0.048 | -3.550 | Moóc tiêu chuẩn (`kpY ∈ [1.08, 1.36] m`) |
| 6 | `06_US_CONVENTIONAL_6X4_SLEEPER` | `tractor` · `FW_STD_HIGHWAY` | 8.47 × 2.90 × 4.17 | **9,100 kg** (9.10 t) | (0.00, 1.22, -2.16) | -1.148 | -4.000 | Moóc tiêu chuẩn (`kpY ∈ [1.08, 1.36] m`) |
| 7 | `07_PORT_TERMINAL_TRACTOR_4X2` | `tractor` · `FW_PORT_TERMINAL` | 5.40 × 2.63 × 3.38 | **6,800 kg** (6.80 t) | (0.06, 1.28, -1.48) | -0.120 | -2.560 | Mâm nâng thủy lực `[0.94, 1.40] m` (cả Bomb Cart) |
| 8 | `08_RORO_HEAVY_TRACTOR_4X4` | `tractor` · `FW_PORT_TERMINAL` | 5.65 × 2.63 × 3.44 | **7,400 kg** (7.40 t) | (0.06, 1.38, -1.58) | -0.020 | -2.710 | Mâm thủy lực + Tổ hợp 3 mảnh Ro-Ro (`08 + 17`) |
| 9 | `09_HEAVY_HAUL_8X4_SLT_PRIME_MOVER` | `tractor` · `FW_HEAVY_3_5IN` | 8.56 × 3.00 × 4.22 | **11,600 kg** (11.60 t) | (0.00, 1.38, -2.38) | 0.514 | -4.180 | Heavy Haul 3.5" (`LOWBED`, `RGN`, `STEP_DECK`) |
| 10 | `10_HEAVY_HAUL_10X4_BALLAST_TRACTOR` | `specialized_non_container` · `DRAWBAR_BALLAST` | 9.63 × 3.08 × 4.24 | **13,200 kg** (13.20 t) | (0.00, 0.88, -4.63) | -4.250 | -4.707 | Ẩn khỏi cẩu container (đầu kéo dằn tải drawbar) |
| 11 | `11_US_OILFIELD_6X6_WINCH_TRACTOR` | `tractor` · `FW_HEAVY_3_5IN` | 8.83 × 2.90 × 3.71 | **9,600 kg** (9.60 t) | (0.00, 1.44, -2.10) | -0.174 | -4.380 | Heavy Haul 3.5" (`LOWBED`, `STEP_DECK`, OOG) |
| 12 | `12_HEAVY_HAUL_8X6_TRIDRIVE_TRACTOR` | `tractor` · `FW_HEAVY_3_5IN` | 9.30 × 2.90 × 4.25 | **12,200 kg** (12.20 t) | (0.00, 1.38, -1.95) | -0.556 | -4.480 | Heavy Haul 3.5" (`LOWBED`, `RGN`, `STEP_DECK`) |
| 13 | `13_MILITARY_HET_8X8_TRACTOR` | `tractor` · `FW_HEAVY_3_5IN` | 9.21 × 3.04 × 3.63 | **12,800 kg** (12.80 t) | (0.00, 1.50, -1.85) | -0.409 | -4.530 | Heavy Haul 3.5" hạng nặng |
| 14 | `14_AUS_ROAD_TRAIN_6X4_PRIME_MOVER` | `tractor` · `FW_STD_HIGHWAY` | 8.99 × 2.90 × 4.23 | **9,400 kg** (9.40 t) | (0.00, 1.32, -2.30) | -0.826 | -4.180 | Moóc tiêu chuẩn & Heavy (`kpY ∈ [1.18, 1.46] m`) |
| 15 | `15_EU_RIGID_6X2_DRAWBAR_TRUCK` | `specialized_non_container` · `DRAWBAR_RIGID` | 10.41 × 3.00 × 4.38 | **8,400 kg** (8.40 t) | (0.00, 0.72, -5.17) | 2.100 | -5.240 | Ẩn khỏi cẩu container (xe tải thùng kéo móc kéo) |
| 16 | `16_US_STINGER_CAR_HAULER_TRACTOR` | `specialized_non_container` · `STINGER_AUTO` | 9.46 × 2.90 × 3.29 | **8,400 kg** (8.40 t) | (0.00, 0.65, -4.45) | -3.350 | -5.040 | Khóa 1-1 duy nhất với `AUTO_TRANSPORTER_OPEN` |
| 17 | `17_RORO_GOOSENECK_40T` | `adapter` · `RORO_GOOSENECK_CHAIN` | 3.81 × 1.32 × 1.71 | **6,500 kg** (6.50 t) | (0.00, 1.24, 1.15) | -2.110 | -2.110 | Phụ kiện tự chèn giữa `08` & `PORT_ROLL_TRAILER` |
| 18 | `18_SPMT_DETACHABLE_PPU_360KW` | `ppu_module` · `SPMT_PPU_FLANGE` | 2.56 × 2.46 × 2.70 | **6,500 kg** (6.50 t) | (0.00, 0.93, -1.25) | -0.655 | -1.400 | Khóa 1-1 duy nhất với `SPMT_6AXLE_PPU` |

---

## 3. ĐỘI RƠ-MOÓC — 32 MẪU TRAILERS (1:1 SI)

- **Phân bố trọng lượng thực & CoG:** Moóc xương 20ft `3.8–4.15 t`, Moóc xương 40/45ft `5.8–6.35 t`, Flatbed/Tanker/Dump `7.4–8.4 t`, Step-Deck/DryVan `8.4–9.2 t`, Lowboy/SPMT `12.4–15.8 t`; CoG đặt lùi **`57%`** về phía cụm bánh sau tại `Y ≈ 0.76 – 0.92 m`.
- **Chiều cao mặt tựa hàng thực tế (`supportY`):** Với moóc có gù Twistlock (`twCount >= 4`), nâng thêm `+0.038 m` (`+38 mm`) cho hộp đế thép đúc Twistlock ôm kín gù tĩnh GLB (0 mm z-fighting).
- **4 Khối Compound Box Colliders:** (1) `trailer_deck` (mặt trên khít `deckTopY` sai số `<= 1 mm`), (2) `trailer_gooseneck`, (3) `trailer_rear_bogie` (`Y = 0.000 m`), (4) `trailer_landing_gear` (cách sàn `0.28 m` để đầu kéo gánh tải mũi).

| # | ID Rơ-moóc | Tên tiếng Việt | Khả năng cẩu (`topLift`) | L × W × H (m) | Sàn `deckY` (m) | Khối lượng (kg / t) | Số Gù / Cỡ ft | Tâm Bolster `bolsterCtrZ` (m) | Chốt Kingpin `kp` (X,Y,Z m) | Cặp 4/4 hợp lệ |
| :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `SKELETON_20FT_2AXLE` | Moóc xương 20ft 2 trục (4 gù dồn đuôi, nhíp lá) | ✅ `ISO_CONTAINER_FLEET` | 7.38 × 2.66 × 1.54 | 1.45 | **3,800 kg** (3.80 t) | 4 / 20ft | `-0.5535` | (0.00, 1.18, 2.85) | **7** |
| 2 | `SKELETON_20FT_US_SLIDER` | Moóc xương 20ft 3 trục trượt Mỹ (bầu hơi) | ✅ `ISO_CONTAINER_FLEET` | 10.19 × 2.66 × 1.30 | 1.22 | **4,150 kg** (4.15 t) | 4 / 20ft | `-1.8935` | (0.00, 0.96, 4.25) | **3** |
| 3 | `SKELETON_40FT_STRAIGHT` | Moóc xương 40ft sàn thẳng 12 khóa gù (bầu hơi) | ✅ `ISO_CONTAINER_FLEET` | 12.58 × 2.66 × 1.57 | 1.48 | **5,800 kg** (5.80 t) | 12 / 20/40ft | `0.0000` | (0.00, 1.21, 5.20) | **8** |
| 4 | `GOOSENECK_40FT_HC` | Moóc xương cổ cò 40ft High-Cube (bầu hơi) | ✅ `ISO_CONTAINER_FLEET` | 12.58 × 2.66 × 1.41 | 1.28 | **5,800 kg** (5.80 t) | 4 / 40ft | `0.0000` | (0.00, 1.19, 5.20) | **7** |
| 5 | `EXTENDABLE_COMBI_EU` | Moóc xương rút đa năng EU 20/40/45ft (bầu hơi) | ✅ `ISO_CONTAINER_FLEET` | 13.86 × 2.66 × 1.27 | 1.15 | **6,350 kg** (6.35 t) | 16 / 20/40/45ft | `0.0000` | (0.00, 1.06, 5.55) | **3** |
| 6 | `ISO_TANK_20FT_DROPFRAME` | Moóc khung võng chở ISO Tank 20ft (bầu hơi) | ✅ `ISO_CONTAINER_FLEET` | 12.66 × 2.66 × 2.75 | 1.08 | **4,150 kg** (4.15 t) | 4 / 20ft | `+1.1500` | (0.00, 1.12, 5.45) | **6** |
| 7 | `CONTAINER_TIPPER_40FT` | Moóc ben nâng đổ container 40ft (ty ben đầu) | ✅ `ISO_CONTAINER_FLEET` | 12.73 × 2.66 × 4.70 | 1.44 | **5,800 kg** (5.80 t) | 6 / 20/40ft | `0.0000` | (0.00, 1.16, 5.20) | **6** |
| 8 | `PORT_BOMB_CART_45FT` | Moóc phễu nội cảng Bomb Cart 45ft/40ft/2x20ft | ✅ `ISO_CONTAINER_FLEET` | 14.54 × 3.18 × 1.80 | 1.38 | **6,350 kg** (6.35 t) | 0 / 20/40/45ft | `0.0000` | (0.00, 0.94, 5.95) | **2** (`07/08`) |
| 9 | `PORT_ROLL_TRAILER_RORO` | Moóc sàn lăn bánh đặc Ro-Ro Port 40ft 100T | ✅ `ISO_CONTAINER_FLEET` | 12.53 × 2.65 × 1.10 | 0.78 | **5,800 kg** (5.80 t) | 12 / 20/40ft | `0.0000` | (0.00, 0.72, 5.45) | **1** (`08+17`) |
| 10 | `FLATBED_STD_40FT` | Moóc sàn phẳng 40ft 12 gù âm sàn (bầu hơi) | ✅ `PROJECT_OOG_FLEET` | 12.61 × 2.69 × 2.92 | 1.48 | **7,600 kg** (7.60 t) | 12 / 20/40ft+OOG | `0.0000` | (0.00, 1.16, 5.15) | **6** |
| 11 | `DROPSIDE_40FT` | Moóc sàn lửng có bửng mở 40ft (bầu hơi) | ✅ `PROJECT_OOG_FLEET` | 12.61 × 2.69 × 2.72 | 1.48 | **7,600 kg** (7.60 t) | 0 / Project | `+0.0515` | (0.00, 1.16, 5.15) | **4** |
| 12 | `STEEL_COIL_WELL` | Moóc sàn rãnh V chuyên chở cuộn thép (bầu hơi) | ✅ `PROJECT_OOG_FLEET` | 12.61 × 2.69 × 3.07 | 1.48 | **7,600 kg** (7.60 t) | 0 / Coil/Pipe | `+0.0515` | (0.00, 1.16, 5.15) | **4** |
| 13 | `CURTAINSIDER_EU` | Moóc phủ bạt kéo hông Tautliner EU | ⛔ `NON_LIFT_REFERENCE` | 13.76 × 2.74 × 4.19 | 1.44 | **7,600 kg** (7.60 t) | 0 / Không cẩu nóc | `+0.0510` | (0.00, 1.14, 5.50) | 4 (ẩn UI cẩu) |
| 14 | `WING_VAN_GULLWING` | Moóc thùng cánh dơi mở thủy lực | ⛔ `NON_LIFT_REFERENCE` | 13.76 × 3.55 × 4.62 | 1.48 | **7,600 kg** (7.60 t) | 0 / Không cẩu nóc | `+0.0510` | (0.00, 1.16, 5.50) | 4 (ẩn UI cẩu) |
| 15 | `DRY_VAN_53FT` | Moóc thùng kín 53ft chuẩn Bắc Mỹ | ⛔ `NON_LIFT_REFERENCE` | 16.31 × 2.76 × 4.12 | 1.46 | **8,400 kg** (8.40 t) | 0 / Không cẩu nóc | `+0.0510` | (0.00, 1.18, 7.05) | 5 (ẩn UI cẩu) |
| 16 | `REEFER_STD` | Moóc thùng lạnh cách nhiệt nguyên khối | ⛔ `NON_LIFT_REFERENCE` | 15.22 × 2.76 × 4.12 | 1.46 | **8,400 kg** (8.40 t) | 0 / Không cẩu nóc | `+0.2800` | (0.00, 1.18, 6.50) | 5 (ẩn UI cẩu) |
| 17 | `WALKING_FLOOR` | Moóc sàn trượt thủy lực Walking Floor | ⛔ `NON_LIFT_REFERENCE` | 14.11 × 2.71 × 4.20 | 1.46 | **8,400 kg** (8.40 t) | 0 / Không cẩu nóc | `+0.2250` | (0.00, 1.16, 5.95) | 4 (ẩn UI cẩu) |
| 18 | `END_DUMP_FRONT_HOIST` | Moóc ben tự đổ ty ben đầu Thùng U | ⛔ `NON_LIFT_REFERENCE` | 10.70 × 2.56 × 4.63 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0205` | (0.00, 1.16, 3.87) | 4 (ẩn UI cẩu) |
| 19 | `END_DUMP_BELLY_HOIST` | Moóc ben khung rời ty ben bụng | ⛔ `NON_LIFT_REFERENCE` | 10.90 × 2.56 × 3.00 | 1.35 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0210` | (0.00, 1.16, 3.94) | 4 (ẩn UI cẩu) |
| 20 | `SIDE_DUMP_TUB_JET` | Moóc ben đổ hông xi-lanh ngoài | ⛔ `NON_LIFT_REFERENCE` | 12.30 × 2.56 × 3.44 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0215` | (0.00, 1.16, 4.44) | 4 (ẩn UI cẩu) |
| 21 | `HOPPER_GRAIN` | Moóc phễu xả đáy đôi chở ngũ cốc | ⛔ `NON_LIFT_REFERENCE` | 12.90 × 2.61 × 3.55 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0210` | (0.00, 1.16, 4.66) | 4 (ẩn UI cẩu) |
| 22 | `TANKER_FUEL_ALU` | Moóc bồn nhôm bầu dục chở xăng dầu | ⛔ `NON_LIFT_REFERENCE` | 12.70 × 2.58 × 3.44 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0210` | (0.00, 1.16, 4.59) | 4 (ẩn UI cẩu) |
| 23 | `TANKER_CHEMICAL_RINGED` | Moóc bồn inox vòng gân chở hóa chất | ⛔ `NON_LIFT_REFERENCE` | 12.70 × 2.58 × 3.66 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0210` | (0.00, 1.16, 4.59) | 4 (ẩn UI cẩu) |
| 24 | `TANKER_FOOD_SANITARY` | Moóc bồn inox vi sinh chở thực phẩm | ⛔ `NON_LIFT_REFERENCE` | 12.72 × 2.58 × 3.80 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0135` | (0.00, 1.16, 4.59) | 4 (ẩn UI cẩu) |
| 25 | `TANKER_LPG_BULLET` | Moóc bồn áp lực cao chở LPG | ⛔ `NON_LIFT_REFERENCE` | 13.10 × 2.63 × 3.93 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0210` | (0.00, 1.16, 4.73) | 3 (ẩn UI cẩu) |
| 26 | `TANKER_CEMENT_3CONE` | Moóc bồn xi măng rời 3 rốn xả | ⛔ `NON_LIFT_REFERENCE` | 12.70 × 2.58 × 4.15 | 1.48 | **7,400 kg** (7.40 t) | 0 / Không cẩu nóc | `+0.0210` | (0.00, 1.16, 4.59) | 4 (ẩn UI cẩu) |
| 27 | `LOWBED_5AXLE_RAMPS` | Moóc lùn 5 trục cầu thủy lực & 12 gù | ✅ `PROJECT_OOG_FLEET` | 15.99 × 3.17 × 3.49 | 0.92 | **13,800 kg** (13.80 t) | 12 / 20/40ft+OOG | `-1.4000` | (0.00, 1.24, 6.75) | **8** |
| 28 | `RGN_LOWBOY_4AXLE` | Moóc rút cổ cò thủy lực RGN 4 trục | ✅ `PROJECT_OOG_FLEET` | 16.36 × 3.13 × 1.96 | 0.62 | **12,400 kg** (12.40 t) | 4 / 20ft+OOG | `+1.1500` | (0.00, 1.20, 7.05) | **6** |
| 29 | `STEP_DECK_53FT` | Moóc sàn 2 cấp Step-Deck 53ft 12 gù | ✅ `PROJECT_OOG_FLEET` | 16.32 × 2.71 × 1.54 | 1.04 | **9,200 kg** (9.20 t) | 12 / 20/40ft+OOG | `-1.7000` | (0.00, 1.27, 7.05) | **8** |
| 30 | `SPMT_6AXLE_PPU` | Xe tự hành SPMT 6 dòng trục kèm PPU | ✅ `PROJECT_OOG_FLEET` | 10.65 × 3.13 × 2.83 | 1.18 | **15,800 kg** (15.80 t) | 0 / Super Heavy | `+0.7750` | (0.00, 0.93, 4.50) | **1** (`18_PPU`) |
| 31 | `AUTO_TRANSPORTER_OPEN` | Moóc lồng chở ô tô 2 tầng mở | ⛔ `NON_LIFT_REFERENCE` | 17.16 × 2.62 × 2.66 | 0.95 | **9,200 kg** (9.20 t) | 0 / Không cẩu nóc | `-1.5490` | (0.00, 0.91, 5.90) | 1 (`16` ẩn cẩu) |
| 32 | `LOGGING_POLE_BOLSTER` | Moóc cọc đứng chở gỗ cây / ống dài | ✅ `PROJECT_OOG_FLEET` | 12.58 × 2.56 × 3.74 | 1.42 | **7,400 kg** (7.40 t) | 0 / Pipe/Timber | `+0.0410` | (0.00, 1.16, 5.15) | **4** |

---

## 4. QUY TẮC LIÊN KẾT ĐẦU KÉO ↔ RƠ-MOÓC ↔ GÙ TWISTLOCK ↔ CONTAINER (LINKING & PHYSICS RULES)

### 4.1 Ma trận Khớp nối Nghiêm ngặt 4/4 Cổng (`142` cặp `VALID` — `TransportCompatibilityMatrix.js`)
- **4 Cổng kiểm toán bắt buộc:** (1) Cùng `couplingClass` (tách riêng 3 mảnh Ro-Ro `08+17+PORT_ROLL_TRAILER_RORO` & 1-1 SPMT `18+SPMT_6AXLE_PPU`); (2) Chênh cao mâm kéo `|anchorY - kpY| <= 0.14 m` (hoặc mâm nâng thủy lực cảng `[0.94, 1.40] m`); (3) Khe hở quay cua SAE J701 (`gapStraight >= 0.65 m` & bẻ lái `±45° >= 0.15 m`); (4) Chống xuyên 3D lốp-gầm (`>= 40 mm`) & chân chống sau đuôi chassis (`>= 250 mm`).
- **Khóa khít tâm Bolster (`cargoAlignOffsetX = -bolsterCenterLocalX`):** Toàn bộ tổ hợp Đầu kéo + Adapter + Rơ-moóc tự dịch để tâm 4 gù hoạt động trên moóc trùng khít tâm Container (`X = 0, Z = laneZ`) sai số `<= 0.003 m` (`3 mm`).
- **3 Kịch bản vận tải & Khoảng cách 2 làn:** `trailer_to_ground` (Moóc A tại `Z = 0`, bãi hạ tại `Z = max(5.2, W + 2.8)`), `ground_to_trailer` (Hàng tại `Z = 0`, Moóc A tại `Z = laneOffsetZ`), `trailer_to_trailer` (Moóc A tại `Z = 0`, Moóc B tại `Z = laneOffsetZ >= 5.2 m` → khe hở ngang mặt ngoài 2 xe `> 2.2 m`, 0 mm xuyên nhau).

### 4.2 Cơ khí Khớp Kingpin ↔ Fifth-Wheel & Bứt gãy Quá tải (`Rapier3D Single-World`)
- **Khớp Rapier3D:** `GenericJoint` khóa cứng 3 trục tịnh tiến `(Tx, Ty, Tz)` với `contactsEnabled = false` giữa đầu kéo & moóc cùng xe (nhưng bật va chạm rắn 100% với sàn, hàng & xe bên cạnh) → sai số tách khớp `<= 0.025 m` (đo thực `0.000 m`).
- **Giới hạn góc xoay cơ khí:** Pitch `[-25°, +18°]`, Roll `±12°`, Yaw `±65°`; có chốt chặn góc tương đối mâm kéo truyền mô-men bênh cầu sau đầu kéo.
- **Ngưỡng bứt gãy Kingpin (`KINGPIN_SHEARED`):** Ngàm `2"` tiêu chuẩn **`F_break = 125 kN`** (`~12.7 t`), công thức $F_{\text{kingpin}} = m_{\text{tractor}} \cdot (g + \max(0, a_y)) \cdot (1 + 0.025 \cdot |\theta_{\text{pitch}}^\circ|)$ kết hợp mỏi treo ngược khi `tractorMinY > 0.35 m`. Khi đạt 100% → hủy khớp, phát xung giật ngược Newton III, đầu kéo rơi tự do `-9.81 m/s²` đập sàn bê tông.
- **Móp biến dạng & Phục hồi Reset:** Khi va chạm `v_impact >= 1.8 m/s` → móp đỉnh lưới cục bộ `0.16–0.34 m` (`DynamicMeshDentingEngine`), trầy sơn tối màu, tia lửa + bụi bê tông (`ImpactDestructionFX`), decal nứt sàn, rung camera, âm thanh CC0; bấm **Reset** phục hồi 100% đỉnh lưới sai số `< 0.0001 m`.

### 4.3 Khóa Gù Twistlock 3D chuẩn ISO 1161
- **Hình học 4 chi tiết:** Hộp đế thép đúc `186 × 98 × 186 mm` (nâng tựa `+38 mm` che kín 100% gù tĩnh GLB) + Trục cổ thép `Ø48 mm` + Đầu nấm vát hình thoi **`104 × 56 × 68 mm`** + Tay gạt thép rèn ngang hông đồng bộ xoay + chốt chỉ thị gọn (0 quả cầu lơ lửng).
- **Góc xoay & Thời gian:** **MỞ (`UNLOCKED`)** = `0°` (dọc trục X khớp rãnh `124 × 63.5 mm`) ↔ **KHÓA (`LOCKED`)** = `90°` (ngang trục Z gài dưới lỗ gù), thời gian xoay `0.85 s`.
- **4 Góc độc lập (`FL / FR / RL / RR`) & Chặn mở giữa không trung:** Tọa độ tim lỗ gù `Z = ±1.1295 m`, `X = ±2.9265 m` (20ft) / `±5.9925 m` (40ft) / `±6.7545 m` (45ft, khớp ISO 668 `13.509 m`). Ẩn toàn bộ gù thừa trên moóc 12–16 gù, chỉ dựng đúng 4 gù hoạt động khóa khít `<= 3 mm` với Corner Casting. Cấm mở khóa khi moóc đang treo (`trailerMinY > 0.08 m`). Kéo khi còn `>= 1` gù khóa lập tức chuyển sang 6-DOF Rapier3D (nhấc moóc + bênh đầu kéo / xoắn lệch khi khóa 1–2 gù + báo đỏ `TWISTLOCK_LOCKED_LIFT_HAZARD`).

---

## 5. THƯ VIỆN CONTAINER ISO 668 / 6346 — 10 HỌ · 35 MÃ ISO (46 FILE `.glb` v8.0)

| # | Mã ISO | Họ | Tên tiếng Việt | Phủ bì L×W×H (m) | Lọt lòng L×W×H (m) | Sàn `deckTopY` (m) | Tare (kg) | Max Gross (kg) | Payload (kg) | Thể tích (m³) | Nhịp gù `L / W` (m) | Biến thể & Đặc tính |
| :---: | :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | **`12G1`** | dry | 10ft Khô Offshore (12G1) | 2.991×2.438×2.591 | 2.831×2.352×2.393 | 0.165 | 1,350 | 15,000 | 13,650 | 15.9 | 2.787 / 2.438 | default (chuẩn) |
| 2 | **`22G1`** | dry | 20ft Khô Tiêu Chuẩn (22G1) | 6.058×2.438×2.591 | 5.898×2.352×2.393 | 0.165 | 2,250 | 30,480 | 28,230 | 33.2 | 5.853 / 2.438 | default (chuẩn) |
| 3 | **`25G1`** | dry | 20ft Khô Cao High Cube (25G1) | 6.058×2.438×2.896 | 5.898×2.352×2.698 | 0.165 | 2,380 | 30,480 | 28,100 | 37.4 | 5.853 / 2.438 | default (chuẩn) |
| 4 | **`42G1`** | dry | 40ft Khô Tiêu Chuẩn (42G1) | 12.192×2.438×2.591 | 12.032×2.352×2.393 | 0.165 | 3,750 | 30,480 | 26,730 | 67.7 | 11.985 / 2.438 | default (chuẩn) |
| 5 | **`45G1`** | dry | 40ft Khô Cao High Cube (45G1) | 12.192×2.438×2.896 | 12.032×2.352×2.698 | 0.165 | 3,920 | 30,480 | 26,560 | 76.4 | 11.985 / 2.438 | default (chuẩn) |
| 6 | **`L5G1`** | dry | 45ft Khô Cao High Cube (L5G1) | 13.716×2.438×2.896 | 13.556×2.352×2.698 | 0.165 | 4,800 | 32,500 | 27,700 | 86.0 | 11.985/13.509 / 2.438 | default (chuẩn) |
| 7 | **`22R1`** | reefer | 20ft Lạnh Tiêu Chuẩn (22R1) | 6.058×2.438×2.591 | 5.444×2.294×2.276 | 0.175 | 3,050 | 30,480 | 27,430 | 28.4 | 5.853 / 2.438 | default (chuẩn) |
| 8 | **`42R1`** | reefer | 40ft Lạnh Tiêu Chuẩn (42R1) | 12.192×2.438×2.591 | 11.584×2.294×2.252 | 0.175 | 4,500 | 32,500 | 28,000 | 59.8 | 11.985 / 2.438 | default (chuẩn) |
| 9 | **`45R1`** | reefer | 40ft Lạnh High Cube (45R1) | 12.192×2.438×2.896 | 11.584×2.294×2.557 | 0.175 | 4,800 | 34,000 | 29,200 | 67.9 | 11.985 / 2.438 | default (chuẩn) |
| 10 | **`L5R1`** | reefer | 45ft Lạnh High Cube (L5R1) | 13.716×2.438×2.896 | 13.100×2.294×2.557 | 0.175 | 5,400 | 34,000 | 28,600 | 76.8 | 11.985/13.509 / 2.438 | default (chuẩn) |
| 11 | **`22U1`** | opentop | 20ft Mở Nóc Open Top (22U1) | 6.058×2.438×2.591 | 5.898×2.352×2.348 | 0.165 | 2,350 | 30,480 | 28,130 | 32.6 | 5.853 / 2.438 | withTarp, noTarp (hỗ trợ OOG) |
| 12 | **`42U1`** | opentop | 40ft Mở Nóc Open Top (42U1) | 12.192×2.438×2.591 | 12.032×2.352×2.348 | 0.165 | 3,950 | 30,480 | 26,530 | 66.4 | 11.985 / 2.438 | withTarp, noTarp (hỗ trợ OOG) |
| 13 | **`45U1`** | opentop | 40ft Mở Nóc High Cube (45U1) | 12.192×2.438×2.896 | 12.032×2.352×2.653 | 0.165 | 4,200 | 32,500 | 28,300 | 75.1 | 11.985 / 2.438 | withTarp, noTarp (hỗ trợ OOG) |
| 14 | **`28U1`** | halfheight | 20ft Half-Height Mở Nóc 4'3" (28U1) | 6.058×2.438×1.295 | 5.898×2.352×1.050 | 0.165 | 2,150 | 30,480 | 28,330 | 14.6 | 5.853 / 2.438 | withTarp, noTarp (hỗ trợ OOG) |
| 15 | **`22U6`** | hardtop | 20ft Nắp Thép Rời Hard-Top (22U6) | 6.058×2.438×2.591 | 5.898×2.352×2.370 | 0.165 | 2,700 | 30,480 | 27,780 | 32.9 | 5.853 / 2.438 | closedRoof, openRoof (hỗ trợ OOG) |
| 16 | **`42U6`** | hardtop | 40ft Nắp Thép Rời Hard-Top (42U6) | 12.192×2.438×2.591 | 12.032×2.352×2.370 | 0.165 | 4,700 | 30,480 | 25,780 | 67.1 | 11.985 / 2.438 | closedRoof, openRoof (hỗ trợ OOG) |
| 17 | **`45U6`** | hardtop | 40ft Hard-Top High Cube (45U6) | 12.192×2.438×2.896 | 12.032×2.352×2.675 | 0.165 | 4,950 | 30,480 | 25,530 | 75.7 | 11.985 / 2.438 | closedRoof, openRoof (hỗ trợ OOG) |
| 18 | **`22B0`** | bulk_vent | 20ft Hàng Rời Dry Bulk (22B0) | 6.058×2.438×2.591 | 5.898×2.352×2.393 | 0.165 | 2,450 | 30,480 | 28,030 | 33.2 | 5.853 / 2.438 | default (chuẩn) |
| 19 | **`22V0`** | bulk_vent | 20ft Thông Gió Ventilated (22V0) | 6.058×2.438×2.591 | 5.898×2.352×2.393 | 0.165 | 2,400 | 30,480 | 28,080 | 33.2 | 5.853 / 2.438 | default (chuẩn) |
| 20 | **`22P3`** | flatrack | 20ft Flat Rack Gập Vách (22P3) | 6.058×2.438×2.591 | 5.618×2.228×2.213 | 0.362 | 2,950 | 34,000 | 31,050 | 27.7 | 5.853 / 2.438 | erected, collapsed (gập 0.4m) |
| 21 | **`42P3`** | flatrack | 40ft Flat Rack Gập Vách (42P3) | 12.192×2.438×2.591 | 11.652×2.228×1.955 | 0.620 | 5,000 | 45,000 | 40,000 | 50.8 | 11.985 / 2.438 | erected, collapsed (gập 0.648m) |
| 22 | **`45P3`** | flatrack | 40ft Flat Rack High Cube (45P3) | 12.192×2.438×2.896 | 11.652×2.228×2.260 | 0.620 | 5,240 | 52,500 | 47,260 | 58.7 | 11.985 / 2.438 | erected, collapsed (gập 0.648m) |
| 23 | **`L5P3`** | flatrack | 45ft Flat Rack High Cube (L5P3) | 13.716×2.438×2.896 | 13.176×2.228×2.260 | 0.620 | 5,950 | 52,500 | 46,550 | 66.3 | 11.985/13.509 / 2.438 | erected, collapsed (gập 0.648m) |
| 24 | **`22P1`** | flatrack | 20ft Flat Rack Vách Cố Định (22P1) | 6.058×2.438×2.591 | 5.618×2.228×2.213 | 0.362 | 2,740 | 34,000 | 31,260 | 27.7 | 5.853 / 2.438 | default (hỗ trợ OOG) |
| 25 | **`42P1`** | flatrack | 40ft Flat Rack Vách Cố Định (42P1) | 12.192×2.438×2.591 | 11.652×2.228×1.955 | 0.620 | 4,800 | 45,000 | 40,200 | 50.8 | 11.985 / 2.438 | default (hỗ trợ OOG) |
| 26 | **`22T6`** | tank | 20ft Bồn Lỏng ISO Tank (22T6) | 6.058×2.438×2.591 | 5.850×2.350×2.350 | 0.180 | 3,600 | 36,000 | 32,400 | 20.6 | 5.853 / 2.438 | default (bồn Ø2.35m) |
| 27 | **`22T8`** | tank | 20ft Bồn Khí Áp Lực ISO Gas Tank (22T8) | 6.058×2.438×2.591 | 5.850×2.350×2.350 | 0.180 | 6,500 | 36,000 | 29,500 | 20.6 | 5.853 / 2.438 | default (bồn Ø2.35m) |
| 28 | **`42T6`** | tank | 40ft Bồn Khung ISO Tank (42T6) | 12.192×2.438×2.591 | 11.850×2.350×2.350 | 0.180 | 6,200 | 36,000 | 29,800 | 41.6 | 11.985 / 2.438 | default (bồn Ø2.35m) |
| 29 | **`29P0`** | platform | 20ft Sàn Phẳng Platform (29P0) | 6.058×2.438×0.370 | 6.058×2.438×0.000 | 0.368 | 2,520 | 30,480 | 27,960 | 0.0 | 5.853 / 2.438 | default (hỗ trợ OOG) |
| 30 | **`42P0`** | platform | 40ft Sàn Phẳng Platform (42P0) | 12.192×2.438×0.648 | 12.192×2.438×0.000 | 0.646 | 4,200 | 45,000 | 40,800 | 0.0 | 11.985 / 2.438 | default (hỗ trợ OOG) |
| 31 | **`22G2`** | openside_pw | 20ft Cửa Hai Đầu Double Door (22G2) | 6.058×2.438×2.591 | 5.898×2.352×2.393 | 0.165 | 2,380 | 30,480 | 28,100 | 33.2 | 5.853 / 2.438 | default (chuẩn) |
| 32 | **`22G3`** | openside_pw | 20ft Mở Hông Open Side (22G3) | 6.058×2.438×2.591 | 5.898×2.280×2.350 | 0.165 | 2,950 | 30,480 | 27,530 | 31.6 | 5.853 / 2.438 | default (chuẩn) |
| 33 | **`45G3`** | openside_pw | 40ft HC Mở Hông Open Side (45G3) | 12.192×2.438×2.896 | 12.032×2.280×2.655 | 0.165 | 5,400 | 30,480 | 25,080 | 72.8 | 11.985 / 2.438 | default (chuẩn) |
| 34 | **`4EG1`** | openside_pw | 40ft HC Pallet-Wide 2.5m (4EG1) | 12.192×2.500×2.896 | 12.032×2.440×2.698 | 0.165 | 4,250 | 34,000 | 29,750 | 79.2 | 11.985 / 2.438 | default (chuẩn) |
| 35 | **`LEG1`** | openside_pw | 45ft HC Pallet-Wide 2.5m (LEG1) | 13.716×2.500×2.896 | 13.556×2.440×2.698 | 0.165 | 4,950 | 34,000 | 29,050 | 89.2 | 11.985/13.509 / 2.438 | default (chuẩn) |

- **Bất biến bảo toàn Container:** Flat Rack 20ft (`22P3`) gập vách bản lề trên `*_Erected.glb` giữ thớt đáy `~0.362 m` (`collapsedH = 0.400 m`) và tự bật ngược về `0°` nếu đang có hàng OOG trên sàn; mã định danh mặc định dùng White-Label `ISOU` + 6 số seri + Check Digit Mod-11 thật (VD `22G1 → ISOU2000816`, `45G1 → ISOU2001197`, `22T6 → ISOU2002486`).

---

## 6. HỆ 6 DÒNG THIẾT BỊ QC / STS CHUẨN ISO (`StsSuiteSpecs.js` & `StsSuiteAssembler.js` — PORT 1:1 TỪ `STS.html`)

### 6.1 Bảng Thông Số Kỹ Thuật 6 Dòng Thiết Bị QC / STS + Tandem Headblock (Nguồn Chân Lý Duy Nhất)

| # | Family ID | Mã Model | Tên Thiết Bị (White-Label SafeLift3D) | Tự trọng (t) | SWL Gù / Móc (t) | SWL Tai Cẩu Lugs (t) | Proof Load 1.25× (t) | Tọa độ Điểm Neo / Lifting Points Local (m) |
| :---: | :--- | :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| 1 | `twin_sts` | **`SL-TL65`** | Ngáng QC Ống Lồng Kép Twin-Lift (20/30/40/45ft & 2×20ft) | **12.2** | **41.0** đơn / **65.0** đôi | **40.0** (4×10t) | 81.25 | 4× OOG Pad-Eyes: `X = ±(xOuter-0.035), Y = +0.1742, Z = ±0.875` |
| 2 | `single_sts` | **`SL-SL41`** | Ngáng QC Ống Lồng Đơn Single-Lift (20/30/40/45ft) | **9.5** | **41.0** | **40.0** (4×10t) | 51.25 | 4× OOG Pad-Eyes: `X = ±(xOuter-0.035), Y = +0.1742, Z = ±0.875` |
| 3 | `tandem_sts` | **`SL-TD100`** | Ngáng QC Đôi Tandem (`2×40ft` / `4×20ft` Quad, Gap `120–1600mm`) | **26.0** | **100.0** (`2×50t / 4×25t`) | **80.0** (8×10t) | 125.00 | 8× OOG Pad-Eyes trên 2 làn `Z = ±(1.219 + gap/2) ± 0.875`; Inner Flipper `endface` |
| 4 | `ohf` | **`SL-OHF50`** | Khung Nâng Quá Khổ OHF (`20/40/45ft`, `#E66E00`, Clear H `2.00m`) | **2.3 / 3.2 / 3.6** | **50.0** | **40.0** | 62.50 | Gắn khít dưới `SL-TL65` tại `Y = 2.438 m`, 4 gù đáy tại `Y = 0.000 m`, phủ bì `<= 2.431 m` |
| 5 | `hook_beam` | **`SL-CHB65`** | Dầm Móc Cẩu Hạng Nặng Ramshorn (`DIN 15402B`, xoay `360°`, 2 lỗ càng `360×115mm`) | **4.5** | **65.0** | **50.0** (4×12.5t) | 81.25 | 2× Ramshorn Saddle: `X = ±0.314, Y = 0.844, Z = 0`; 4× Outer Pad-Eyes: `X = ±2.400, Y = 1.564, Z = ±0.800` |
| 6 | `headblock` | **`SL-HB65`** | Cụm Puly Đầu Ngáng Headblock (`Ø0.71m` Lathe V-groove, 8 cáp U-reeved, thang OSHA) | **5.5** | **65.0** | **50.0** (4×12.5t) | 81.25 | 4× Outboard Console Pad-Eyes: `X = ±2.320, Y = 1.584, Z = ±1.018` |
| + | `tandem_headblock` | **`SL-THB100`** | Đầu Ngáng Đôi Tandem Headblock + Cầu Thủy Lực Tách Ngang | **12.5** | **100.0** (`2×50t`) | **50.0** | 125.00 | Đồng bộ theo `tandemZ = 1.219 + tandemGap/2`, xoay puly `θ = hoistY / 0.324` |

### 6.2 3 Mẫu Khung Nâng Quá Khổ OHF (`public/models/OHF/`, gắn khít `0.000 m` dưới Ngáng STS)
- Tĩnh không OOG chuẩn: **`2.000 m`** (`2,000 mm`) · Đệm ngồi đáy `0.065 m` · Đỉnh gài STS `2.503 m` · Chiều cao xếp chồng cộng thêm `2.438 m` · SWL `50 t`.

| Cỡ | Chiều dài ISO (m) | Nhịp gù `spanX × spanZ` (m) | Tự trọng (t) | SWL (t) | File GLB |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **20ft** | 6.058 | 5.853 × 2.259 | 2.3 | 50.0 | `/models/OHF/ohf_20ft_overheight_frame.glb` |
| **40ft** | 12.192 | 11.985 × 2.259 | 3.2 | 50.0 | `/models/OHF/ohf_40ft_overheight_frame.glb` |
| **45ft** | 13.716 | 13.509 × 2.259 | 3.6 | 50.0 | `/models/OHF/ohf_45ft_overheight_frame.glb` |

### 6.3 Quy tắc liên kết Thiết bị Dưới Móc (Below-the-Hook & Port Protocol)
- **Dầm nâng / Spreader Beams:** Hỗ trợ 13 loại thẻ kỹ thuật (Dầm đơn I-Beam, Modular Spreader, H-Frame 4 điểm, Giàn 2–3 tầng 8 điểm `spatial8` & `inline8`, Ngáng chữ C, Ngáng STS + OHF); tự động chọn chiều dài dầm theo `AutoBeamLengthPolicy.js`.
- **Giao thức khớp nối Lego (`Port Protocol`):** Chỉ cho phép ghép `Port A ↔ Port B` khi khác giới tính (`male ↔ female` hoặc `SLING_WRAP`), dung sai chốt–lỗ `male.pinDiaMm + 1.0 <= female.holeDiaMm`, tải trọng `expectedLoadT <= min(A.wllT, B.wllT)`, khoảng cách tâm tiếp xúc thép–thép `= (rA + rB) / 1000`, khoảng cách tâm 2 nhánh trên Master Link `>= 2.4 * rC`.
- **Cáp & Xích mềm XPBD:** Dây đơn phương không giãn dây thun (giãn dọc `<= 1.5%`, chùng thì `T = 0 N` và tổng độ dài cung `∈ [0.98 L0, 1.015 L0]`); giảm bền uốn qua cạnh sắc `D/d`: có lót góc hoặc `D/d >= 6 → 1.00`, `[3, 6) → 0.80`, `[1, 3) → 0.65`, `< 1 → 0.50` (cảnh báo đỏ cáp vải).
- **Ma sát Khô / Mưa ướt (`rain > 5 mm/h`):** Thép–Thép `0.15 / 0.08`, Thép–Bê tông `0.40 / 0.25`, Thép–Gỗ kê `0.45 / 0.25`, Thép–Cao su `0.70 / 0.45`, Gỗ–Bê tông `0.42 / 0.24`, Hàng–Đất mềm `0.55 / 0.30`.

---

## 7. HỆ THỐNG KÝ HIỆU ISO 6346, 4 KHOANG CỬA SAU, 16 VÙNG GIẢI PHẪU & THƯ VIỆN TEM HÀNG HẢI

### 7.1 Phân khoang Cửa Sau Container 1:1 (`IsoDoorGeometryLayout.js` & `IsoDoorStencilRenderer.js`)
- Đo thực tế 4 thanh khóa `dark_steel/galv_steel` (`Rod #1` tại `Z_local ≈ -0.47 m`, `Rod #2` tại `-0.93 m` trên `Door_Left_Pivot`; `Rod #3` tại `+0.93 m`, `Rod #4` tại `+0.47 m` trên `Door_Right_Pivot`), ẩn sạch primitive decal cũ bị lỗi đen (`left_door_stencil`, `right_door_stencil`), vẽ lại bằng Canvas `1024 × 2048` tự đổi chữ Trắng/Đen tương phản WCAG 2.1, bám sát `+2.2 mm` gắn con trực tiếp cánh cửa:
  - **Bay L1 (Ngoài trái, giữa bản lề trái và Rod #1):** Trên = Logo trung tính `MARITIME LOGISTICS`; Dưới = **Biển Inox CSC/ACEP/TIR** (`235 × 270 mm`, cách `Rod #1 >= 25 mm`) + tem `PES` ngay phía trên.
  - **Bay L2 (Giữa cửa trái, giữa Rod #1 và Rod #2, rộng `~404 mm`):** Trên = Huy hiệu Đăng kiểm trung tính `INTL CLASS · ISO 1496`; Giữa = **Vùng sạch gắn Biển IMDG `250 × 250 mm`** (0 mm đè thanh khóa & bảng trọng lượng).
  - **Bay R1 (Giữa cửa phải, giữa Rod #3 và Rod #4):** Trên = Mã `ISOU` (`100 mm`); Giữa = 4 nhãn `MAX. GROSS`, `TARE`, `PAYLOAD`, `CU. CAP.` (`50 mm`).
  - **Bay R2 (Ngoài phải, giữa Rod #4 và bản lề phải):** Trên = 6 số seri + khung vuông Check Digit Mod-11 (`100 mm`, cách mép ron `>= 40 mm`) + Mã 4 ký tự Size/Type (`100 mm`); Giữa = 4 cặp số liệu KG/LB & CU.M/CU.FT thẳng hàng; Dưới = **Tam giác High Cube `2.9m / 9'6"`** (`220 mm`, chỉ HC) + nhãn `ISO-BUILD · CORTEN`.

### 7.2 Quy tắc Khóa Bề Mặt 0 mm Bay cho Seal, Vách Hông & ISO Tank (`SurfaceConformalDecal.js`)
- **2 Vị trí Niêm phong ISO 17712 / TIR trên `Door_Right_Pivot` (`Rod #3`):**
  - **#1 (Mặc định — Handle Retainer Hasp):** `(outerX + 0.024, handleY - 0.02, haspZ)` — cắm chốt thép xuyên tâm lẫy khóa tay cầm `Rod #3`.
  - **#2 (Tùy chọn Hải quan TIR — Lower Cam Eyelet):** `(outerX + 0.024, camBottomY, innerRodZ)` — gắn tại lỗ khoen cam đáy `Rod #3`.
  - **Thẻ treo bãi CY (`tag_3d_*`):** Móc vòng dây ôm cần tay nắm ngang `Rod #3` (`haspZ - 0.08 m`), làm con trực tiếp `Door_Right_Pivot` để xoay đồng bộ khi mở cửa.
- **Vách hông & Mặt trước Container Khô/Lạnh/OT/HT:** Raycast lưới **5 điểm** (tâm + 4 góc) vào `Body_Shell`, đẩy mặt tem ra đúng `maxDepth + 0.002 m` (2 mm trên đỉnh sóng tôn cao nhất, 0 mm bay/chìm).
- **ISO Tank (`22T6`, `22T8`, `42T6`) — v5.6 (0 thanh giá đỡ tự chế):**
  - Ẩn toàn bộ primitive tĩnh lỗi (`imdg_placard`, `tank_plate`, khung chữ thập cũ) và gỡ bỏ 100% `TankPlacardRack` / khay gài bay ngoài khung.
  - **Toàn bộ tem 2 mặt hông (`±Z` — IMDG `250×250 mm`, UN Cam 4 số `300×120 mm` tại `X = +0.36 m`, Ô nhiễm biển / Nhiệt độ / `FOODSTUFFS ONLY` tại `X = -0.44 m`):** Uốn cong đồng tâm lưới **`24 × 8` segments** trực tiếp lên thân trụ tròn `Tank_Vessel` tại `R_vessel + 0.0025 m`, pháp tuyến hướng tâm + `polygonOffset (-2, -2)` (**0 mm bay**).
  - **Tem 2 đầu trước/sau (`±X`):** Chiếu lưới **`12 × 12` segments** bằng Raycast trực tiếp bám sát mặt chỏm cầu cong của `Tank_Vessel` tại vùng thoáng đối diện thang leo (cách `ladderBBox >= 140 mm`, trên hộp van xả đáy) ở `+0.0025 m`.
  - **Biển áp suất `plate_iso_tank_data` (`300×200 mm`), CSC & Tam giác điện cao thế thu gọn (`115 mm`):** Ốp sát trực tiếp lên dầm thép có sẵn của `Tank_Frame` (`<= 3 mm` Raycast, `|Z| <= 1.219 m`, 0 thanh phụ).

### 7.3 Danh mục 16 Vùng Giải Phẫu Tương Tác (`ContainerAnatomyCatalog.js` — Hover 30 Hz + Callout)

| # | ID Vùng | Tiêu chuẩn | Tên hiển thị (VI) | Quy cách | Đổi động | Quy tắc vị trí |
| :---: | :--- | :--- | :--- | :---: | :---: | :--- |
| 1 | `iso_owner_code` | ISO 6346 Clause 4.1.1 | Mã Chủ Sở Hữu (Owner Code — 3 chữ cái) | 100 mm (ISO 6346) | — | Góc trên cửa phải (Bay R1), 2 vách hông, nóc và vách trước. |
| 2 | `iso_category_id` | ISO 6346 Clause 4.1.2 | Mã Danh Mục Thiết Bị (Category ID: U / J / Z) | 100 mm (ISO 6346) | — | Ký tự thứ 4 liền sau 3 chữ cái mã chủ sở hữu (VD: ISOU). |
| 3 | `iso_serial_number` | ISO 6346 Clause 4.1.3 | Số Sê-ri Container (Serial Number — 6 chữ số) | 100 mm (ISO 6346) | — | Góc trên bên phải cửa sau (Bay R2), cách mép ron cửa tối thiểu 40 mm. |
| 4 | `iso_check_digit` | ISO 6346 Annex A (Mod-11) | Số Kiểm Tra Chống Nhầm Lẫn (Check Digit) | 100 mm boxed (Mod-11) | — | Đặt ngay sau 6 số sê-ri trong khung chữ nhật nổi bật trên Bay R2. |
| 5 | `iso_size_type_code` | ISO 6346:1995 / 2022 | Mã Kích Thước & Chủng Loại (Size & Type Code) | 100 mm (ISO 6346) | — | Ngay dưới số sê-ri trên cửa phải (Bay R2) và gần mã ID trên vách hông. |
| 6 | `weight_max_gross` | ISO 6346 Clause 5.1 | Tổng Trọng Lượng Tối Đa (MAX. GROSS) | 50 mm (KG & LB) | — | Hàng 1 bảng trọng lượng cửa phải (Nhãn ở Bay R1, số liệu ở Bay R2). |
| 7 | `weight_tare` | ISO 6346 Clause 5.1 | Trọng Lượng Vỏ Rỗng (TARE) | 50 mm (KG & LB) | — | Hàng 2 bảng trọng lượng cửa phải (Bay R1 / Bay R2). |
| 8 | `weight_payload` | ISO 6346 Clause 5.1 | Tải Trọng Hàng Tối Đa (PAYLOAD / NET) | 50 mm (KG & LB) | — | Hàng 3 bảng trọng lượng cửa phải (Bay R1 / Bay R2). |
| 9 | `volume_cu_cap` | ISO 6346 Clause 5.1 | Thể Tích Hữu Ích Lòng Công (CU. CAP.) | 50 mm (CU.M & CU.FT) | — | Hàng 4 dưới cùng bảng thông số cửa phải (Bay R1 / Bay R2). |
| 10 | `hc_chevron_tape` | ISO 6346 Clause 6.1 | Băng Phản Quang Cảnh Báo Chiều Cao High Cube | 350 × 50 mm (Yellow/Black) | — | Chỉ gắn trên container cao > 2.6 m (High Cube 9'6") dọc mép dầm nóc trên. |
| 11 | `hc_warning_triangle` | ISO 6346 Clause 6.1 | Tam Giác Cảnh Báo Chiều Cao 2.9m / 9'6" | 220 mm triangle (2.9m / 9'6") | — | Góc dưới cửa phải (Bay R2, dưới CU. CAP.) và 2 vách hông trên container HC. |
| 12 | `csc_acep_plate` | CSC 1972 / TIR / ACEP | Biển Inox An Toàn CSC / ACEP / TIR / Timber | 235 × 270 mm (Stainless Steel) | — | Khoang ngoài dưới cửa trái (Bay L1), cách thanh khóa Rod #1 >= 25 mm & tay nắm >= 20 mm. |
| 13 | `classification_emblem` | ISO 1496 / Class Society | Huy Hiệu Tổ Chức Đăng Kiểm Kết Cấu | 140 × 140 mm (White-Label INTL CLASS) | — | Phía trên khoang giữa cửa trái (Bay L2, giữa Rod #1 và Rod #2). |
| 14 | `owner_and_repair_marks` | IICL / ISO 1496 | Nhận Diện Chủ Sở Hữu & Nhãn Nhà Sản Xuất | 420×120 mm · 140×60 mm | — | Logo ở Bay L1 phía trên cửa trái; nhãn sản xuất trung tính ISO-BUILD ở sát góc dưới Bay R2. |
| 15 | `seal_points_iso17712` | ISO 17712 / TIR Customs | 2 Vị Trí Niêm Phong Chuẩn ISO 17712 (Rod #3) | Ø18×85 mm · Ø12 mm Hasp/Cam | ✅ Có | Gắn trên Rod #3 cửa phải: #1 Tai khóa tay cầm (mặc định) & #2 Lỗ khoen cam đáy TIR. |
| 16 | `imdg_placard_and_marks` | IMDG Code Chapter 5.3 | Biển Hàng Nguy Hiểm IMDG & Bảng UN Cam | 250×250 mm · UN 300×120 mm | ✅ Có | Đủ 4 mặt (2 hông, trước, Bay L2 cửa trái); trên ISO Tank gắn khay nhôm hàn khung cách thang >= 120 mm. |

### 7.4 Toàn bộ 41 Vị trí Gắn Tem/Nhãn (`placement_matrix.json`)

| # | Slot ID | Mặt (`face`) | Pháp tuyến `(nx,ny,nz)` | Biểu thức tọa độ (`pos_expr`) | Mô tả nghiệp vụ |
| :---: | :--- | :---: | :---: | :--- | :--- |
| 1 | `imdg_side_left` | +Z | (0,0,1) | `x_rel=0, y_m=1.45, z_rel=0.5` | Vách hông trái (giữa vách, cao ~1.45m) |
| 2 | `imdg_side_right` | -Z | (0,0,-1) | `x_rel=0, y_m=1.45, z_rel=-0.5` | Vách hông phải (giữa vách, cao ~1.45m) |
| 3 | `imdg_front` | -X | (-1,0,0) | `x_rel=-0.5, y_m=1.45, z_rel=0` | Vách đầu trước (tâm ngang, cao ~1.45m) |
| 4 | `imdg_rear_door_left_bay2` | +X | (1,0,0) | `x_rel=0.5, y_m=1.32, z_rel=0.22` | Khoang giữa cửa trái Bay L2 (0 mm đè thanh khóa & bảng tải) |
| 5 | `imdg_un_panel_side_left` | +Z | (0,0,1) | `x_rel=0, x_off_m=0.38, y_m=1.45, z_rel=0.5` | Vách trái, sát cạnh Placard chính (+0.38m) |
| 6 | `imdg_un_panel_side_right` | -Z | (0,0,-1) | `x_rel=0, x_off_m=-0.38, y_m=1.45, z_rel=-0.5` | Vách phải, sát cạnh Placard chính (-0.38m) |
| 7 | `imdg_un_panel_front` | -X | (-1,0,0) | `x_rel=-0.5, y_m=1.15, z_rel=0` | Đầu trước, ngay dưới Placard chính |
| 8 | `imdg_un_panel_rear` | +X | (1,0,0) | `x_rel=0.5, y_m=1.15, z_rel=-0.24` | Cửa phải sau, ngay dưới Placard chính |
| 9 | `imdg_sub_side_left` | +Z | (0,0,1) | `x_rel=0, x_off_m=-0.4, y_m=1.45, z_rel=0.5` | Vách trái, cạnh trái Placard chính |
| 10 | `imdg_sub_side_right` | -Z | (0,0,-1) | `x_rel=0, x_off_m=0.4, y_m=1.45, z_rel=-0.5` | Vách phải, cạnh phải Placard chính |
| 11 | `imdg_sub_front` | -X | (-1,0,0) | `x_rel=-0.5, y_m=1.45, z_rel=0.18` | Đầu trước, cạnh Placard chính |
| 12 | `imdg_sub_rear` | +X | (1,0,0) | `x_rel=0.5, y_m=1.45, z_rel=0.24` | Cửa trái sau (đối xứng Placard chính) |
| 13 | `rear_door_left_lower` | +X | (1,0,0) | `x_rel=0.5, y_m=0.48, z_rel=0.28` | Góc dưới Cửa trái phía sau (vị trí biển CSC chuẩn) |
| 14 | `rear_door_left_lower_adj` | +X | (1,0,0) | `x_rel=0.5, y_m=0.7, z_rel=0.28` | Ngay trên biển CSC ở Cửa trái phía sau |
| 15 | `rear_door_left_mid` | +X | (1,0,0) | `x_rel=0.5, y_m=1.5, z_rel=0.24` | Giữa Cửa trái phía sau (tầm mắt) |
| 16 | `rear_door_right_mid` | +X | (1,0,0) | `x_rel=0.5, y_m=1.5, z_rel=-0.24` | Giữa Cửa phải phía sau (tầm mắt người mở cửa) |
| 17 | `rear_door_iot_recess` | +X | (1,0,0) | `x_rel=0.5, y_m=1.92, z_rel=0.26` | Hốc lõm phía trên cửa trái (tránh va chạm) |
| 18 | `front_bulkhead_upper` | -X | (-1,0,0) | `x_rel=-0.5, y_m=2.1, z_rel=0.28` | Góc trên vách đầu trước |
| 19 | `hc_tri_side_left` | +Z | (0,0,1) | `x_rel=0.34, y_rel=0.8, z_rel=0.5` | Góc trên phải vách trái High Cube |
| 20 | `hc_tri_side_right` | -Z | (0,0,-1) | `x_rel=-0.34, y_rel=0.8, z_rel=-0.5` | Góc trên phải vách phải High Cube |
| 21 | `hc_tri_rear_door` | +X | (1,0,0) | `x_rel=0.5, y_rel=0.82, z_rel=-0.32` | Góc trên cửa phải phía sau High Cube |
| 22 | `top_corner_rails` | +Z | (0,0,1) | `x_rel=0.44, y_rel=0.98, z_rel=0.5` | Dọc thanh xà dọc đỉnh sát 4 gù trên |
| 23 | `bottom_rail_center_left` | +Z | (0,0,1) | `x_rel=0, y_m=0.278, z_rel=0.5` | Giữa 2 lỗ càng xe nâng bên dầm trái |
| 24 | `bottom_rail_center_right` | -Z | (0,0,-1) | `x_rel=0, y_m=0.278, z_rel=-0.5` | Giữa 2 lỗ càng xe nâng bên dầm phải |
| 25 | `door_lock_handle` | +X | (1,0,0) | `x_rel=0.5, x_off_m=0.055, y_m=0.82, z_rel=-0.22` | Tay cầm thanh khóa cửa phải (treo dây kẽm) |
| 26 | `right_door_seal_hasp` | +X | (1,0,0) | `x_rel=0.5, x_off_m=0.052, y_m=0.78, z_rel=-0.18` | Tai khóa niêm phong (seal hasp) trên thanh khóa trong cửa phải |
| 27 | `tank_placard_4_sides` | +Z | (0,0,1) | `x_rel=0, y_m=1.3, z_rel=0.48` | 4 khay gài Placard trên khung ISO Tank (2 hông + 2 đầu) |
| 28 | `tank_sub_4_sides` | +Z | (0,0,1) | `x_rel=0, x_off_m=0.42, y_m=1.3, z_rel=0.48` | Cạnh khay Placard trên khung ISO Tank |
| 29 | `tank_ladder_base` | +X | (1,0,0) | `x_rel=0.5, y_m=1.25, z_rel=-0.34` | Chân thang leo nóc phía sau phải ISO Tank |
| 30 | `tank_rear_data_plate` | +X | (1,0,0) | `x_rel=0.5, y_m=0.72, z_rel=0.32` | Khung sau trái ISO Tank (cạnh hộp van xả đáy) |
| 31 | `tank_side_left_mid` | +Z | (0,0,1) | `x_rel=0, y_m=1.55, z_rel=0.46` | Giữa thân bồn mặt trái ISO Tank |
| 32 | `tank_side_right_mid` | -Z | (0,0,-1) | `x_rel=0, y_m=1.55, z_rel=-0.46` | Giữa thân bồn mặt phải ISO Tank |
| 33 | `tank_valve_box` | +X | (1,0,0) | `x_rel=0.5, x_off_m=0.04, y_m=0.42, z_rel=0` | Chốt khóa hộp van xả đáy ISO Tank |
| 34 | `reefer_machinery_front` | -X | (-1,0,0) | `x_rel=-0.5, y_m=1.25, z_rel=0.22` | Mặt trước cụm máy lạnh Reefer (gần tủ điều khiển) |
| 35 | `cargo_cog_4_sides` | +Z | (0,0,1) | `x_rel=0, y_rel=0.5, z_rel=0.5` | 4 mặt đứng kiện hàng đúng trục chiếu Trọng tâm CoG |
| 36 | `cargo_sling_points` | +Z | (0,0,1) | `x_rel=0.3, y_rel=0.18, z_rel=0.5` | Mép dưới 2 mặt đối diện ngay điểm luồn cáp cẩu |
| 37 | `cargo_upper_corners` | +Z | (0,0,1) | `x_rel=-0.35, y_rel=0.8, z_rel=0.5` | Góc trên bên trái các mặt đứng kiện hàng |
| 38 | `cargo_side_front` | +Z | (0,0,1) | `x_rel=0, y_rel=0.55, z_rel=0.5` | Mặt hông chính kiện hàng |
| 39 | `cargo_side_back` | -Z | (0,0,-1) | `x_rel=0, y_rel=0.55, z_rel=-0.5` | Mặt hông đối diện kiện hàng |
| 40 | `cargo_lower_sides` | +Z | (0,0,1) | `x_rel=0, y_rel=0.2, z_rel=0.5` | Mép dưới các mặt cấm đút càng xe nâng |
| 41 | `cargo_oog_corners` | +Z | (0,0,1) | `x_rel=0.4, y_rel=0.78, z_rel=0.5` | 4 góc nhô ra của kiện hàng quá khổ OOG |

### 7.5 Toàn bộ 70 Mẫu Tem, Biển, Nhãn & Seal 3D (`public/models/maritime-tags/catalog.json`)

| # | Tag ID | Nhóm | Tên tiếng Việt | Tiêu chuẩn / IMDG | Kích thước W×H (m) | Slot gắn chuẩn |
| :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| 1 | `imdg_1_1_explosive` | `01_imdg_placards` | Nhóm 1.1 – Chất nổ (Nổ khối) | IMDG Code Ch. 5.3 / 5.2 · Class 1.1 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 2 | `imdg_1_2_explosive` | `01_imdg_placards` | Nhóm 1.2 – Chất nổ (Nguy cơ văng mảnh) | IMDG Code Ch. 5.3 / 5.2 · Class 1.2 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 3 | `imdg_1_3_explosive` | `01_imdg_placards` | Nhóm 1.3 – Chất nổ (Cháy / Nổ nhẹ) | IMDG Code Ch. 5.3 / 5.2 · Class 1.3 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 4 | `imdg_1_4_explosive` | `01_imdg_placards` | Nhóm 1.4 – Chất nổ (Ít nguy hiểm) | IMDG Code Ch. 5.3 / 5.2 · Class 1.4 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 5 | `imdg_1_5_explosive` | `01_imdg_placards` | Nhóm 1.5 – Chất nổ rất kém nhạy | IMDG Code Ch. 5.3 / 5.2 · Class 1.5 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 6 | `imdg_1_6_explosive` | `01_imdg_placards` | Nhóm 1.6 – Vật phẩm cực kém nhạy nổ | IMDG Code Ch. 5.3 / 5.2 · Class 1.6 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 7 | `imdg_2_1_flammable_gas` | `01_imdg_placards` | Nhóm 2.1 – Khí dễ cháy | IMDG Code Ch. 5.3 / 5.2 · Class 2.1 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 8 | `imdg_2_2_non_flammable_gas` | `01_imdg_placards` | Nhóm 2.2 – Khí không cháy, không độc | IMDG Code Ch. 5.3 / 5.2 · Class 2.2 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 9 | `imdg_2_3_toxic_gas` | `01_imdg_placards` | Nhóm 2.3 – Khí độc | IMDG Code Ch. 5.3 / 5.2 · Class 2.3 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 10 | `imdg_3_flammable_liquid` | `01_imdg_placards` | Nhóm 3 – Chất lỏng dễ cháy | IMDG Code Ch. 5.3 / 5.2 · Class 3 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 11 | `imdg_4_1_flammable_solid` | `01_imdg_placards` | Nhóm 4.1 – Chất rắn dễ cháy | IMDG Code Ch. 5.3 / 5.2 · Class 4.1 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 12 | `imdg_4_2_spontaneously_combustible` | `01_imdg_placards` | Nhóm 4.2 – Chất dễ tự bốc cháy | IMDG Code Ch. 5.3 / 5.2 · Class 4.2 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 13 | `imdg_4_3_dangerous_when_wet` | `01_imdg_placards` | Nhóm 4.3 – Gặp nước sinh khí dễ cháy | IMDG Code Ch. 5.3 / 5.2 · Class 4.3 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 14 | `imdg_5_1_oxidizing` | `01_imdg_placards` | Nhóm 5.1 – Chất oxy hóa | IMDG Code Ch. 5.3 / 5.2 · Class 5.1 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 15 | `imdg_5_2_organic_peroxide` | `01_imdg_placards` | Nhóm 5.2 – Peroxit hữu cơ | IMDG Code Ch. 5.3 / 5.2 · Class 5.2 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 16 | `imdg_6_1_toxic` | `01_imdg_placards` | Nhóm 6.1 – Chất độc | IMDG Code Ch. 5.3 / 5.2 · Class 6.1 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 17 | `imdg_6_2_infectious` | `01_imdg_placards` | Nhóm 6.2 – Chất lây nhiễm | IMDG Code Ch. 5.3 / 5.2 · Class 6.2 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 18 | `imdg_7a_radioactive_i` | `01_imdg_placards` | Nhóm 7A – Phóng xạ Cấp I (Nhãn kiện) | IMDG Code Ch. 5.3 / 5.2 · Class 7A | 0.1414×0.1414 | `cargo_side_front, cargo_side_back` |
| 19 | `imdg_7b_radioactive_ii` | `01_imdg_placards` | Nhóm 7B – Phóng xạ Cấp II (Nhãn kiện) | IMDG Code Ch. 5.3 / 5.2 · Class 7B | 0.1414×0.1414 | `cargo_side_front, cargo_side_back` |
| 20 | `imdg_7c_radioactive_iii` | `01_imdg_placards` | Nhóm 7C – Phóng xạ Cấp III (Nhãn kiện) | IMDG Code Ch. 5.3 / 5.2 · Class 7C | 0.1414×0.1414 | `cargo_side_front, cargo_side_back` |
| 21 | `imdg_7d_radioactive_placard` | `01_imdg_placards` | Nhóm 7D – Biển Phóng xạ (Vỏ container) | IMDG Code Ch. 5.3 / 5.2 · Class 7D | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 22 | `imdg_7e_fissile` | `01_imdg_placards` | Nhóm 7E – Vật liệu phân hạch (Nhãn kiện) | IMDG Code Ch. 5.3 / 5.2 · Class 7E | 0.1414×0.1414 | `cargo_side_front, cargo_side_back` |
| 23 | `imdg_8_corrosive` | `01_imdg_placards` | Nhóm 8 – Chất ăn mòn | IMDG Code Ch. 5.3 / 5.2 · Class 8 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 24 | `imdg_9_miscellaneous` | `01_imdg_placards` | Nhóm 9 – Hàng nguy hiểm khác | IMDG Code Ch. 5.3 / 5.2 · Class 9 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2, tank_placard_4_sides` |
| 25 | `imdg_9a_lithium_battery` | `01_imdg_placards` | Nhóm 9A – Nhãn kiện Pin Lithium/Sodium-ion | IMDG Code Ch. 5.3 / 5.2 · Class 9A | 0.1414×0.1414 | `cargo_side_front, cargo_side_back` |
| 26 | `mark_orange_panel_blank` | `02_imdg_subsidiary_marks` | Bảng số UN nền cam (Trống) | IMDG Code 5.3.2.1 | 0.3×0.12 | `imdg_un_panel_side_left, imdg_un_panel_side_right, imdg_un_panel_front, imdg_un_panel_rear` |
| 27 | `mark_orange_panel_un1203` | `02_imdg_subsidiary_marks` | Bảng UN 1203 – Xăng / Nhiên liệu dễ cháy | IMDG Code 5.3.2.1 · UN 1203 | 0.3×0.12 | `imdg_un_panel_side_left, imdg_un_panel_side_right, imdg_un_panel_front, imdg_un_panel_rear` |
| 28 | `mark_orange_panel_un1993` | `02_imdg_subsidiary_marks` | Bảng UN 1993 – Chất lỏng dễ cháy N.O.S. | IMDG Code 5.3.2.1 · UN 1993 | 0.3×0.12 | `imdg_un_panel_side_left, imdg_un_panel_side_right, imdg_un_panel_front, imdg_un_panel_rear` |
| 29 | `mark_orange_panel_un1824` | `02_imdg_subsidiary_marks` | Bảng UN 1824 – Dung dịch Xút ăn mòn (NaOH) | IMDG Code 5.3.2.1 · UN 1824 | 0.3×0.12 | `imdg_un_panel_side_left, imdg_un_panel_side_right, imdg_un_panel_front, imdg_un_panel_rear` |
| 30 | `mark_orange_panel_un3082` | `02_imdg_subsidiary_marks` | Bảng UN 3082 – Chất lỏng nguy hại môi trường | IMDG Code 5.3.2.1 · UN 3082 | 0.3×0.12 | `imdg_un_panel_side_left, imdg_un_panel_side_right, imdg_un_panel_front, imdg_un_panel_rear` |
| 31 | `mark_marine_pollutant` | `02_imdg_subsidiary_marks` | Tem Ô nhiễm biển (250mm) | IMDG Code 5.3.2.3 | 0.3536×0.3536 | `imdg_sub_side_left, imdg_sub_side_right, imdg_sub_front, imdg_sub_rear` |
| 32 | `mark_limited_quantities` | `02_imdg_subsidiary_marks` | Tem Số lượng hạn chế – LQ (250mm) | IMDG Code 3.4.5.5 | 0.3536×0.3536 | `imdg_side_left, imdg_side_right, imdg_front, imdg_rear_door_left_bay2` |
| 33 | `mark_elevated_temperature` | `02_imdg_subsidiary_marks` | Tem Nhiệt độ cao (Tam giác 250mm) | IMDG Code 5.3.2.2 | 0.25×0.2165 | `tank_sub_4_sides` |
| 34 | `mark_fumigation_un3359` | `02_imdg_subsidiary_marks` | Biển Cảnh báo Hun trùng – UN 3359 (400×300mm) | IMDG Code 5.5.2.3 · UN 3359 | 0.4×0.3 | `rear_door_right_mid, rear_door_left_mid` |
| 35 | `mark_coolant_asphyxiation` | `02_imdg_subsidiary_marks` | Biển Cảnh báo Khí ngạt / Đá khô (150×250mm) | IMDG Code 5.5.3.6 · UN 1845 | 0.15×0.25 | `rear_door_right_mid` |
| 36 | `mark_lithium_battery_un3480` | `02_imdg_subsidiary_marks` | Tem Pin Lithium – UN 3480 (100×100mm) | IMDG Code 5.2.1.10 · UN 3480 | 0.1×0.1 | `cargo_side_front` |
| 37 | `mark_excepted_quantities` | `02_imdg_subsidiary_marks` | Tem Số lượng miễn trừ – EQ (100×100mm) | IMDG Code 3.5.4.2 | 0.1×0.1 | `cargo_side_front` |
| 38 | `plate_csc_combined` | `03_container_technical_plates` | Biển An toàn CSC / ACEP / TIR Inox (235×270mm 3D) | CSC 1972 / ISO 6346 | 0.235×0.27 | `rear_door_left_lower` |
| 39 | `decal_acep_pes_inspection` | `03_container_technical_plates` | Tem gia hạn kiểm định ACEP / PES (120×50mm) | CSC 1972 Reg. 2 | 0.12×0.05 | `rear_door_left_lower_adj` |
| 40 | `decal_high_cube_29m` | `03_container_technical_plates` | Tam giác cảnh báo High Cube 2.9m / 9'6" (220mm) | ISO 6346 Clause 6.3 | 0.22×0.1905 | `hc_tri_side_left, hc_tri_side_right, hc_tri_rear_door` |
| 41 | `decal_high_cube_tape` | `03_container_technical_plates` | Băng phản quang vàng-đen High Cube (350×50mm) | ISO 6346 Clause 6.3 | 0.35×0.05 | `top_corner_rails` |
| 42 | `decal_electrical_danger` | `03_container_technical_plates` | Cảnh báo Điện cao thế trên không (Tam giác 150mm) | ISO 6346 Clause 6.2 | 0.15×0.1299 | `tank_ladder_base` |
| 43 | `decal_forklift_empty_only` | `03_container_technical_plates` | Tem nâng rỗng FORKLIFT EMPTY LIFT ONLY (700×90mm) | ISO 1496-1 / 1496-5 | 0.7×0.09 | `bottom_rail_center_left, bottom_rail_center_right` |
| 44 | `holder_iso_tank_placard_3d` | `03_container_technical_plates` | Khay gài biển nguy hiểm nhôm 3D cho ISO Tank (265×265mm) | ISO 1496-3 / IMDG | 0.3748×0.3808 | `tank_placard_4_sides` |
| 45 | `plate_iso_tank_data` | `03_container_technical_plates` | Biển Thông số & Kiểm định Áp suất ISO Tank (300×200mm 3D) | ISO 1496-3 / IMDG 6.7 | 0.3×0.2 | `tank_rear_data_plate` |
| 46 | `sign_tank_foodstuffs_only` | `03_container_technical_plates` | Biển Bồn chuyên dụng: FOODSTUFFS ONLY (450×100mm) | ISO Tank Operational | 0.45×0.1 | `tank_side_left_mid, tank_side_right_mid` |
| 47 | `decal_reefer_pti_passed` | `03_container_technical_plates` | Tem kiểm tra máy lạnh: PTI PASSED (120×80mm) | IICL Reefer Ops | 0.12×0.08 | `reefer_machinery_front` |
| 48 | `decal_reefer_ca_warning` | `03_container_technical_plates` | Cảnh báo Khí quyển kiểm soát CA – Thiếu Oxy (250×180mm) | Reefer Safety / IMDG | 0.25×0.18 | `rear_door_right_mid` |
| 49 | `decal_reefer_high_voltage` | `03_container_technical_plates` | Cảnh báo Điện 380/440V & Quạt tự khởi động (150×100mm) | IEC / Reefer Safety | 0.15×0.1 | `reefer_machinery_front` |
| 50 | `iso780_center_of_gravity` | `04_iso780_handling_and_oog` | ISO 780 – Tâm trọng lực CoG (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_cog_4_sides` |
| 51 | `iso780_sling_here` | `04_iso780_handling_and_oog` | ISO 780 – Vị trí móc cáp cẩu (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_sling_points` |
| 52 | `iso780_fragile` | `04_iso780_handling_and_oog` | ISO 780 – Hàng dễ vỡ (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_upper_corners` |
| 53 | `iso780_this_way_up` | `04_iso780_handling_and_oog` | ISO 780 – Chiều đặt kiện hướng lên (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_upper_corners` |
| 54 | `iso780_keep_dry` | `04_iso780_handling_and_oog` | ISO 780 – Tránh mưa ẩm (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_side_front, cargo_side_back` |
| 55 | `iso780_keep_away_heat` | `04_iso780_handling_and_oog` | ISO 780 – Tránh nhiệt / Ánh nắng (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_side_front, cargo_side_back` |
| 56 | `iso780_use_no_hooks` | `04_iso780_handling_and_oog` | ISO 780 – Không dùng móc tay (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_side_front, cargo_side_back` |
| 57 | `iso780_do_not_stack` | `04_iso780_handling_and_oog` | ISO 780 – Không xếp chồng (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_side_front, cargo_side_back` |
| 58 | `iso780_no_forklift` | `04_iso780_handling_and_oog` | ISO 780 – Cấm nâng bằng xe nâng (150mm) | ISO 780:2015 | 0.15×0.15 | `cargo_lower_sides` |
| 59 | `mark_ispm15_ippc` | `04_iso780_handling_and_oog` | Dấu Kiểm dịch Gỗ Quốc tế ISPM 15 – IPPC (150×75mm) | FAO ISPM 15 | 0.15×0.075 | `cargo_side_front, cargo_side_back` |
| 60 | `banner_heavy_lift` | `04_iso780_handling_and_oog` | Biển cảnh báo CAUTION – HEAVY LIFT (400×180mm) | Heavy Lift / Rigging Ops | 0.4×0.18 | `cargo_side_front, cargo_side_back` |
| 61 | `banner_oog_overwidth` | `04_iso780_handling_and_oog` | Biển Hàng quá khổ OUT OF GAUGE (OOG) (400×150mm) | OOG Maritime Ops | 0.4×0.15 | `cargo_oog_corners` |
| 62 | `stencil_project_shipping_mark` | `04_iso780_handling_and_oog` | Bảng Shipping Mark Kiện Hàng Dự Án (400×250mm) | Project Cargo Standard | 0.4×0.25 | `cargo_side_front, cargo_side_back` |
| 63 | `tag_3d_damaged_bad_order` | `05_terminal_tags_and_seals_3d` | Thẻ treo 3D: HƯ HỎNG / CHỜ SỬA CHỮA (80×160mm) | Terminal / Depot CY Ops | 0.08×0.2059 | `door_lock_handle` |
| 64 | `tag_3d_customs_hold` | `05_terminal_tags_and_seals_3d` | Thẻ treo 3D: HẢI QUAN GIỮ / KIỂM HÓA (80×160mm) | Terminal / Depot CY Ops | 0.08×0.2059 | `door_lock_handle` |
| 65 | `tag_3d_clean_food_grade` | `05_terminal_tags_and_seals_3d` | Thẻ treo 3D: SẠCH / ĐẠT CHUẨN FOOD GRADE (80×160mm) | Terminal / Depot CY Ops | 0.08×0.2059 | `door_lock_handle` |
| 66 | `tag_3d_quarantine` | `05_terminal_tags_and_seals_3d` | Thẻ treo 3D: CÁCH LY / KIỂM DỊCH (80×160mm) | Terminal / Depot CY Ops | 0.08×0.2059 | `door_lock_handle` |
| 67 | `tag_3d_empty_dispatch` | `05_terminal_tags_and_seals_3d` | Thẻ treo 3D: RỖNG / SẴN SÀNG CẤP CONT (80×160mm) | Terminal / Depot CY Ops | 0.08×0.2059 | `door_lock_handle` |
| 68 | `seal_3d_iso17712_bolt` | `05_terminal_tags_and_seals_3d` | Chì cối niêm phong 3D ISO 17712 (85mm) | ISO 17712:2013 (H) | 0.0216×0.085 | `right_door_seal_hasp` |
| 69 | `seal_3d_cable_seal` | `05_terminal_tags_and_seals_3d` | Chì cáp niêm phong 3D (ISO 17712) | ISO 17712:2013 (H) | 0.0495×0.1345 | `right_door_seal_hasp, tank_valve_box` |
| 70 | `device_3d_iot_smart_tracker` | `05_terminal_tags_and_seals_3d` | Thiết bị định vị thông minh IoT / GPS 3D (160×80×28mm) | Smart Container / ISO 18185 | 0.184×0.084 | `rear_door_iot_recess, front_bulkhead_upper` |

---

## 8. CÁC NHÓM VẬT THỂ 3D KHÁC TRONG HỆ THỐNG (PROJECT CARGO, CẨU, ĐÀ KÊ & `/studio/`)

| Nhóm vật thể 3D | Thành phần chính | Quy tắc tỷ lệ & liên kết |
| :--- | :--- | :--- |
| **Hàng dự án (Project Cargo)** | Máy công nghiệp (`machinery`), Ống/Cuộn thép (`pipe`, `coil`), Du thuyền (`boat`), Ô tô (`car`), Biến áp (`transformer`), Hộp gỗ OOG trên Flat Rack/Open Top | Đơn vị mét SI tự do điều chỉnh `L×W×H`, `Mass`, lệch tâm `CoG (X,Y,Z)`; riêng hàng OOG trên Flat Rack có ma sát trượt Coulomb & dây chằng đứt thật khi nghiêng/va đập |
| **Custom Lego Asset (`/studio/`)** | Chuẩn gói `model.glb + manifest.json` (tách chunk riêng `41.3 kB`), kéo thả điểm nâng 3D 0 mm + nhân 4 góc đối xứng | Tự sinh Compound Colliders + Port Protocol + kiểm thử thả rơi Rapier3D trước khi đưa sang `/app/` |
| **Cần cẩu & Biên móc tham chiếu** | 4 cấu hình tham chiếu (Mobile/All-Terrain, Crawler, Port Pedestal/STS, Overhead Bridge) + Dual-Hook 2 móc đồng bộ | Không mang tên hãng thứ 3; Móc cẩu điều khiển Kinematic nối cáp mềm XPBD & Rapier3D Rope/Spring Constraint |
| **Hiện trường, Nền dốc & Đà kê** | Sàn bê tông 200 m (`Y = 0`), Nền dốc 3D `DynamicSlopeWedge3D` (hiện khối tức thì), Đà kê gỗ/thép (`dunnage`), Môi trường thời tiết (Gió Beaufort + Mưa ướt đổi ma sát), Vật cản hiện trường & Dây dẫn hướng Tagline | Sàn & đà kê là Fixed Colliders trong Rapier3D; đà gỗ bị nén vỡ khi va đập quá tải (`evaluateDunnageContactAndCrush`) |

---

## 9. VẬT LÝ NỔI SINH ĐƠN NGUỒN, TÁCH KHỐI LÕM GLB & PHÁ HỦY XUNG LỰC THẬT (v8.0)

| Cơ chế / Module | Quy tắc hình học & vật lý bất biến |
| :--- | :--- |
| **Tách khối lõm GLB theo hệ trục gốc (`ConcaveGlbSubMeshSplitter.js`)** | Tự động tách sub-mesh gộp lõm thành hộp lồi sát thịt: đầu kéo (`cab` + `chassis`), rơ-moóc (`gooseneck` + `deck` + `rear`), 8 gù góc container (`Corner_Castings_Mesh` theo 8 góc phần tám) và thùng Open-Top 5 tấm vách đặc (`floor + 4 walls`). |
| **Đồng bộ 1 Thế giới Rapier3D (`UniversalSolidColliderSync.js` + `PhysicsAuthorityGuard.js`)** | Toàn bộ Container, OOG Payload, Dầm ngáng (gồm H-Beam 3 thanh), Rơ-moóc/Đầu kéo A/B và Đà kê chạy chung 1 thế giới Rapier3D (`collectBodyContactPairs`); khóa `physicsAuthority = 'rapier'` cấm bộ giải legacy ghi đè tọa độ. |
| **Cáp chùng phẳng trọng lực (`SlackCatenaryArc.js` + `CableArcLengthGuard.js`)** | Dây chùng (`chord < 0.995 × L0`) bắt buộc võng xuống dưới trong mặt phẳng thẳng đứng trọng lực (`midY < chordMidY`, `lateralBulge <= 5% L0`, chiều dài cung `[0.985..1.012] × L0`, `tensionT === 0`). |
| **Thùng gỗ đa mảnh & Phá hủy xung lực thật (`DestructibleCrateAssembler.js` + `WoodenCrateShatterPhysics.js`)** | Thùng gỗ lắp ghép 6 cụm thật ngay từ Frame 0 (`bottom_skid_pallet`, `left/right_hull_half`, `top_lid_panels`, `steel_straps`, `inner_machinery_core`), kích nổ theo xung lực tiếp xúc thật (`v_impact >= 2.2 m/s` hoặc lực đè `>= 35 kN`) văng 16–24 thanh ván dài (`aspect >= 4.0`). |
| **Tòa án Kiểm định Phổ quát (`AaaUniversalPhysicsOracle.js` + `v80_chaos_physics_fuzzer.spec.js`)** | 4 luật phổ quát `AAA-U1..U4` (`12 mm`, `5% L0`, `0.45 m/frame`, `aspect >= 3.5`) chạy song song 4 worker Intel Arc `1920×1080` trên 24 Seed Baseline (`1..24`) + 12 Seed Holdout (`101..112`), xuất `auto_memory/CHAOS_PHYSICS_AUDIT_V80.md` và `test-results/v80_chaos_sheets/contact_sheet.html`. |
