# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.0` — trên nền `v8.8/v8.9`)**
- Định vị 3.0: Nền tảng mô phỏng vật lý 3D giáo dục & tham khảo kỹ thuật **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định, Custom 3D Asset `/studio/`, PDF Method Statement thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án nâng hạ (Appointed Person / Rigging Engineer), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Three.js r170 + Rapier3D WASM / XPBD + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Firebase (`safelift3d`, Staging: `safelift3d-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết ở `auto_memory/MAP.md` & `_SEND_TO_GEMINI/03_CODEBASE_MAP.md`)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/`, `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Vật lý đa vật thể Rapier3D, cáp XPBD, phá hủy xung lực & vòng lặp mô phỏng.
- `src/saas/`, `src/ui/`, `src/app/`, `src/studio/`, `test/`, `e2e/` : Auth/Firestore, UI `/app/`, Xưởng `/studio/` (chunk riêng), kiểm thử Vitest & Playwright.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm)
- **Firestore (`firestore.rules`):** `users/{uid}` (`role`, `tier`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`), `trial_devices/{fpHash}`, `system_config/feature_locks`, `users/{uid}/equipment/{itemId}`, `users/{uid}/liftPlans/{itemId}` (`snapshot` ≤ 48 KB), `users/{uid}/customCargos/{itemId}` (`≤ 48 KB`), `sharedPlans/{shareId}` (`≤ 48 KB`), `users/{uid}/meta/usage` (`DAILY_WRITE_LIMIT = 200`), `system_config/tier_entitlements`, `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên — lịch sử cũ ở `auto_memory/HISTORY.md`)
- [2026-12-16] **V9.0 TACTICAL INDUSTRIAL UI & PHA 0.1B/0.2 PHYSICS/PERF GATE (`feat/safelift3d-v9-0-tactical-ui`, `LOCK_DIFF = 0`):** (1) Design System *Maritime Command & Steel* (`tactical_ui_v9.css`, `tactical_panels_v9.css`, `TabVisualPolishV9.js`), gom `<details>` tinh chỉnh sâu, đồng bộ trang công khai, hiện rõ Ánh sáng Giờ VN 1 chạm (`116/116` Vitest, `16/16` E2E, `test:aaa` 4/4 `0` lỗi); (2) Pha 0.1b nâng cấp `npm run test:physics` (warm-up + trung vị `N=5` + calib `<=1.3`, `p95=2.58ms <= 4.0ms`, tách `test:perf:browser`, guard chặn commit báo cáo FAIL/cũ); (3) Pha 0.2 đối chiếu Chaos Fuzzer HEAD (`13/24` vs `FINAL_V82` `21/24`, tất định `0/24` lệch), bisect xác định 3 mốc gây hồi quy (`17a54fb` v8.6B, `d4ab01f` v8.7.2, `5cb0a15` v8.9 xóa `bus.obj`), đo kép collider↔mesh & dựng Fleet-Pair Static Audit `142` cặp (`117/142` ĐỎ trước khi sửa `src/`); (4) Quy hoạch `auto_memory/_SEND_TO_GEMINI/` xuất gói 5 file chuẩn (`npm run sync:gemini`).
- [2026-12-16] **V8.9 IP & COPYRIGHTED STANDARDS CLEANUP:** Trung tính hóa 100% tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`, `FEM`, `BS`, `CIRIA`...) qua `NeutralStandardsLabels.js` & `EngineeringDisclaimer.js` (mô phỏng giáo dục & tham khảo cơ học phổ quát, khóa cứng bằng `test/ip_and_trademark_guard.test.js`); giữ nguyên các chuẩn kích thước/ký hiệu container hàng hải (`ISO 668 / 6346 / 1161 / 1496 / CSC / IMDG`).
- [2026-12-16] **V8.8 FULL-VIEWPORT UX, 6-FAMILY STS SHOWCASE, CAI MEP STORY & PAINTED-ON STENCIL (MERGED `main`, TAG `stable-v8.8-fullwidth-ux-stencil-story`, LIVE):** Edge-to-Edge `max-width: none`, Phòng Lab 3D STS `calc(100vh - 110px)` (`>=78%`), 6 ảnh `public/images/sts-thumbs/` mở nhanh ngay màn đầu `/academy/`, câu chuyện 14 năm khu vực cảng nước sâu Cái Mép (0% `CMIT`/`E-E-A-T`/PII), chữ sơn phun 3D trong suốt `BrandDecalHelper.js`.
- [2026-12-15..16] **V8.6 → V8.7.2 BEAT-SYNCED CINEMA DEMO 60 FPS, ISO 1:1 SCALE & GUARD-DRIVEN STS FSM:** Prewarm & Anti-Cull (`60.3–61.4 FPS`), Beat-Grid `100 BPM` (`144s`), Single Transform Authority `StsTransformAuthority.js` + `StsDemoStateMachine.js` (`DEMO-P1..P6=0`), chuẩn hóa bánh tròn `1.05m` (`VehicleWheelNormalizer.js`), trình tự Flippers SOP & khóa liên động chống nhả ngáng trên không.
- [2026-12-15] **V8.3 → V8.5 CHASSIS LANDING 7 PHA, ZERO-OFFSET TWISTLOCK & SMART UI WCAG AA (MERGED `main`):** `ChassisLandingProfile.js` + `StsLandingPinAndSlackController.js`, SSOT `TwistlockAlignmentSolver.js` (`0.00 mm` trên 17 moóc), `ContextualControlConsolidator.js` giảm `39–48%` nút & đạt WCAG AA `>=4.5:1`.
- [2026-12-15] **V8.0 → V8.2 SINGLE-TRUTH RAPIER3D, PHYSICS CONTRACTS SI & CHAOS FUZZER (MERGED `main`, TAG `stable-v8.2-production-truth`):** Kim tự tháp `test/physics_truth/` (`L0–L4` `44/44`), `106/106` Physics Contracts SI, `ProductionColliderBuilder.js`, `AaaUniversalPhysicsOracle.js` (`AAA-U1..U4`), `ConcaveGlbSubMeshSplitter.js`, `DestructibleCrateAssembler.js`, khóa cứng lại `[LOCK-01..06]`.
- [2026-12-03..15] **V3.0 → V7.7 NỀN TẢNG VẬT LÝ, FLEET/ISO/STS 6 DÒNG, SANDBOX 6-DOF & KIT V8.2:** Rapier3D+XPBD (`1/60s`), 35 mã ISO (46 `.glb` v8), 63 `.glb` Meshopt (18 Đầu kéo × 32 Moóc = 142 cặp), 6 dòng STS, 70 Tem hàng hải, `UniversalSocketAndLockGraph.js` (`250 kN`), `AaaSceneRealityWatchdog.js` (`1920×1080`), `/studio/` chunk riêng.

## 6. Quy ước riêng & Điều CẤM
- Đơn vị trong `/src/core/`: chuẩn SI (`m, kg, s, N, rad`); chỉ đổi đơn vị ở UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **Pháp lý/IP 3.0 & v8.9:** 0% tên hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); 0% trích dẫn/tuyên bố tuân thủ tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`...); giữ disclaimer mô phỏng giáo dục & credit nhạc Aylex miễn phí 100%.
- CẤM gọi thẳng vật lý ngoài `/src/core/physics-world/`; CẤM sửa `[LOCK-01..06]`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.
