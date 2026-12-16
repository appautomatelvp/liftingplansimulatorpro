# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v8.7.2`)**
- Định vị 3.0: Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định, Custom 3D Asset, PDF Method Statement thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án nâng hạ (Appointed Person / Rigging Engineer), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Three.js r170 + Rapier3D WASM / XPBD + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Firebase (`safelift3d`, Staging: `safelift3d-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết ở `auto_memory/MAP.md`)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/`, `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Vật lý đa vật thể Rapier3D, cáp XPBD, phá hủy xung lực & vòng lặp mô phỏng.
- `src/saas/`, `src/ui/`, `src/app/`, `src/studio/`, `test/`, `e2e/` : Auth/Firestore, UI `/app/`, Xưởng `/studio/` (chunk riêng), kiểm thử Vitest & Playwright.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm)
- **Firestore (`firestore.rules`):** `users/{uid}` (`role`, `tier`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`), `trial_devices/{fpHash}`, `system_config/feature_locks`, `users/{uid}/equipment/{itemId}`, `users/{uid}/liftPlans/{itemId}` (`snapshot` ≤ 48 KB), `users/{uid}/meta/usage` (`DAILY_WRITE_LIMIT = 200`), `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên — lịch sử cũ ở `auto_memory/HISTORY.md`)
- [2026-12-16] **V8.7.2 ISO FIXED SCALE, BÁNH XE TRÒN ĐỒNG ĐỀU 1.05M, LIVE STS FLIPPERS & ZERO MID-AIR DROP (`feat/safelift3d-v8-6-beat-synced-cinema-demo`, CHỜ FOUNDER DUYỆT MERGE `main`):** (1) Khóa chuẩn tỷ lệ ISO Container 1:1 (`IsoFleetScaleNormalizer.js`, `VehicleWheelNormalizer.js`), bỏ mọi non-uniform scale trên Bomb Cart/Roll Trailer, sửa `ConcaveGlbSubMeshSplitter` dùng `wheelCutY = max(0.96, deckY - 0.16)` diệt cắt đôi lốp khi phuộc nhún `-4.8 cm` (đạt tỷ lệ tròn `1.000`, `1.05 m` đồng đều); (2) Nối `stsSuiteHandle` lên `b.group.userData` (`hoist_contacts.js:870`), hiện rõ trình tự Quay Crane SOP: cụp Flippers `180°→0°` dẫn hướng → chụp nóc & khóa LED Xanh → mới thu gọn Flippers `0°→180°`; (3) Mở 4/4 gù Moóc A (vòng LED Đỏ→Vàng→Xanh + `TWISTLOCK_MACRO`) trước khi nâng, chặn tuyệt đối `demoStsReleaseSpreader` hủy chuyến bay giữa không trung (`queueOrStartRelease` + Hard Grounded Interlock `groundClearance <= 0.06m` đặt khít trên Moóc B); (4) Diệt vòng lặp `seatStsSpreaderToCargo` chế độ cáp (`step_engine.js:406`), dọn zombie `transitions` khi `stop/start`, bỏ sàn ảo `+1.74m` live XPBD, sửa Định luật III Newton `PerTrailerContactForceSolver` & `TrailerSuspensionVisualRig` (`sag=-4.34cm, pitch=-0.0109rad`). Kết quả: `v871` 3/3 (`8/8` kịch bản 144s, `DEMO-P1..P6=0` + 4 chứng cứ SOP), `v84` 6/6 (`0mm`), `v86` 4/4 (`60 FPS`), `v86b` PASS, `test:aaa` 4/4 (`0` lỗi), `auto_verify.ps1` PASS (`116/116` Vitest, `44/44` L0–L4, `p95=2.99ms`, `LOCK_DIFF=0`).
- [2026-12-15] **V8.7.1 STS-CORRECT DEMO PHYSICS (`feat/safelift3d-v8-6-beat-synced-cinema-demo`):** Chẩn đoán gốc + 5 ablation (`V871_STS_ROOT_CAUSE.md`), Single Transform Authority `StsTransformAuthority.js`, `LoadCentricDatumDriver.js`, `StsDemoStateMachine.js`, `AaaDemoPhysicsRules.js` (`DEMO-P1..P6=0`, `<=2` writers).
- [2026-12-15] **V8.7 BEAT-GRID MASTER COVERAGE & ZERO-CLIP CINEMATOGRAPHY (`feat/safelift3d-v8-6-beat-synced-cinema-demo`):** Waveform `safelift-demo-theme.mp3` (`144.005s`, `100 BPM`, `beatOffset=0.045s`) → `DemoBeatGridSpec.js` (Pre-Roll `0.20–1.20s`), `DemoMasterEnvelopeSolver.js` (Master Wide 1.32× + Telephoto `FOV 24–30° >=1.8m`), `DemoBeatCinemaDirector.js` (Single Camera Authority 80/20, Hard Cut `<=57ms`), `DemoSmartOverlayScheduler.js` (Show-One Clear-One), `60.3–61.4 FPS`, `DPR=1.0`, `culled=0`, NDC `<=0.75`.
- [2026-12-15] **V8.6 / V8.6B ZERO-LAG CINEMA DEMO, ISO 1161 8-GÙ TWIN-LIFT & GIẢM XÓC 3-DOF LIVE:** `DemoPrewarmAndAntiCull.js` (`frustumCulled=false`, O(1) BoundingSphere), tối ưu XPBD self-collision & xen kẽ xích (`11→60.4 FPS`); giữ nguyên lốp/cầu sau đầu kéo (`tractorRearMaxY=1.33m`), bảo toàn VBO `stsSuiteHandle.group` (`417` mesh), chuẩn hóa tâm hốc gù GLB & 8 gù Twin-Lift `2×20ft`, kích hoạt `stepFleetSuspensions` 60 Hz (`-4.8/+4.8 cm`, bánh `Y=0.000m`).
- [2026-12-15] **V8.5 SMART UI CONSOLIDATION & WCAG AA CONTRAST (ĐÃ MERGE `main`, TAG `stable-v8.5-smart-ui`):** Quy hoạch 3 vùng UI (`ContextualControlConsolidator.js`, `ui_design_tokens_v85.css`), giảm `39–48%` số nút, `0` lỗi tương phản WCAG AA `>=4.5:1`.
- [2026-12-15] **V8.4 ZERO-OFFSET TRAILER TWISTLOCK (ĐÃ MERGE `main`, TAG `stable-v8.4-twistlock-zero-offset`, LIVE `safelift3d.com`):** SSOT `TwistlockAlignmentSolver.js` (`0.00 mm`), ẩn 100% gù tĩnh trên 17 `.glb` rơ-moóc.
- [2026-12-15] **V8.3 REALISTIC CHASSIS LANDING (ĐÃ MERGE `main`, TAG `stable-v8.3-chassis-landing`, LIVE):** Phân tách 4 pha hạ bãi đất vs 7 pha hạ rơ-moóc (`ChassisLandingProfile.js`, trễ 2-DOF, Over-Travel `-4.6 cm`, 4 Landing Pins LED Vàng `StsLandingPinAndSlackController.js`).
- [2026-12-15] **V8.1–V8.2 PHYSICS TRUTH & PRODUCTION-TRUTH BRIDGE (ĐÃ MERGE `main`, TAG `stable-v8.2-production-truth`, LIVE):** Kim tự tháp `test/physics_truth/` (`L0–L4`), `106/106` Physics Contracts SI, `ProductionColliderBuilder.js`, Determinism `0/24` lệch, Đo kép `14/14` U1=`0.0mm`, Heavy Benchmark `p95=3.35ms`, khóa cứng lại `[LOCK-01..06]`.
- [2026-12-15] **V8.0 EMERGENT SINGLE-TRUTH PHYSICS & CHAOS FUZZER:** `AaaUniversalPhysicsOracle.js` (`AAA-U1..U4`), Chaos Fuzzer `24+12` Seeds, `UniversalSolidColliderSync.js`, `ConcaveGlbSubMeshSplitter.js`, `DestructibleCrateAssembler.js`, `AAA-U2=0`, `AAA-U4=0`.
- [2026-12-14..15] **V7.0–V7.7 SANDBOX ĐA VẬT THỂ, DEMO SOP, PHÁ HỦY ĐỘNG NĂNG & QA WATCHDOG:** `UniversalSocketAndLockGraph.js`, `EntityTraitRegistry`, `PortSopChoreographyCompiler`, `ImpactEnergyDamageModel.js`, `HollowShellCollisionGuard.js`, `AaaSceneRealityWatchdog.js` (`1920×1080`).
- [2026-12-14] **V5.0–V6.2 THƯ VIỆN 3D FLEET/TAGS/STS 6 DÒNG, NHÚN 3-DOF, CARGO-CENTRIC & SEO/GEO:** 63 GLB Meshopt (`74 MB`), 18 Đầu kéo × 32 Moóc, 35 ISO + CSC/UN động, 6 dòng STS (`PBR 256×256` 60 FPS), Parabol `4–5m`, Workspace 16:9, GEO `llms.txt` & JSON-LD (0 PII).
- [2026-12-03..14] **V3.0–V4.7 NỀN TẢNG VẬT LÝ, `/studio/`, 6 TAB & KIT V8.2:** Rapier3D+XPBD (`1/60`), 46 `.glb` container v8, OHF (`+2.0m`), `/academy/`, `/studio/` chunk riêng, GPU Adaptive 3A, PRODUCTION + `auto_verify.ps1`.

## 6. Quy ước riêng & Điều CẤM
- Đơn vị trong `/src/core/`: chuẩn SI (`m, kg, s, N, rad`); chỉ đổi đơn vị ở UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **Pháp lý/IP 3.0:** 0% tên hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); gắn *Reference Calculation + Disclaimer*; giữ nhạc Aylex miễn phí 100%.
- CẤM gọi thẳng vật lý ngoài `/src/core/physics-world/`; CẤM sửa `[LOCK-01..06]`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.
