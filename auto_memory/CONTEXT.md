# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v8.1`)**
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
- [2026-12-15] **V8.1 PHYSICS TRUTH & SELF-VERIFYING PIPELINE (`feat/safelift3d-v8-1-physics-truth`):** Chẩn đoán gốc (`PHYSICS_ROOT_CAUSE_V81.md`) → Kim tự tháp Headless Node `test/physics_truth/` (`L0–L4`, `30/30 PASS` trong `~9s`) → Mở khóa có kiểm soát `[LOCK-01]` (Contact Manifold thật, `collisionGroups/solverGroups`, `refreshMassProperties`, OOG 1:1) rồi **khóa cứng lại** (`LOCK_DIFF = 0`) → Nướng offline `106/106` Physics Contracts SI (`physics:contract-gate`) → Khớp Twistlock P4 đúng bậc tự do + 4 đế gù `+38 mm`, gỡ kẹp recoil `12 kN`, xóa 42 dòng vá giả ở `UniversalSolidColliderSync.js` → Cổng tự động `npm run test:physics` (`p95 = 3.36 ms <= 4.0 ms`, `auto_memory/physics_report.md`), `npm run replay <id>`, `npm run new:physics-feature <ten>`. Chaos Fuzzer `FINAL_V81`: `AAA-U1` giảm `-95.4%` (`1874→86`), `AAA-U2=0`, `AAA-U4=0`, `artifacts/v81_chaos_sheets/contact_sheet.html` (`108` PNG). Hồ sơ AI ngoài gom 1 chỗ tại `auto_memory/GEMINI_CLAUDE_*.md`.
- [2026-12-15] **V8.0 EMERGENT SINGLE-TRUTH PHYSICS, IMPULSE DESTRUCTION & ANTI-CHEAT CHAOS FUZZER:** Dựng `AaaUniversalPhysicsOracle.js` (`AAA-U1..U4` quét OBB SAT N×N `>12mm`, cáp phẳng đứng trọng lực chống phình `<=5% L0`, trọng lực nổi sinh/anti-teleport, vỡ thùng gỗ thật `aspect>=3.5`) + `v80_chaos_physics_fuzzer.spec.js` (24 Seeds + 12 Holdout Seeds `101..112`) + `v80_contact_sheet_builder.mjs`; xây `UniversalSolidColliderSync.js` (H-Beam 3 thanh, FlatRack+OOG, Trailer/Tractor & Dunnage chung 1 thế giới Rapier3D qua `registerDynamicEntity`/`collectBodyContactPairs`), `ConcaveGlbSubMeshSplitter.js` (tách GLB lõm theo root-space), `PhysicsAuthorityGuard.js`, cáp võng phẳng đứng (`AAA-U2: 2742→0` trên 36/36 Seeds), và thùng gỗ lắp ghép đa mảnh `DestructibleCrateAssembler.js` (`16–24` ván dài `aspect>=4.0`). Kết quả: `AAA-U1` giảm **94.9%** (`1874→96`), `AAA-U2 = 0` (`36/36` Seeds), `AAA-U4 = 0`, `npm run test:aaa` **4/4 PASS (0 vi phạm cả 15 luật)**, `0` chạm `[LOCK-01..06]`.
- [2026-12-15] **V7.5–V7.7 TRỌNG LỰC DẦM NGÁNG, PHÁ HỦY THEO ĐỘNG NĂNG Ek & 11 LUẬT GAME QA:** Cấm dầm bay khi cáp trên chùng; `ImpactEnergyDamageModel.js` 3 mức năng lượng + `HollowShellCollisionGuard.js` 5 mặt đặc; phá hủy riêng từng họ ISO (`BulkOrganicFlowMesh.js` 2 lưới 6-DOF, `OpenTopRoofBreachPhysics.js`, Reefer cavity `0.80m`); 5 luật Game QA (`AaaDestructionQaProbe.js`), ép `DoubleSide` 100% vỏ container ISO, chống bung cửa trên không & `InextensibleCableGuard.js`.
- [2026-12-15] **V7.2–V7.4 DEMO SOP HƯỚNG TẬP TÍNH, HẠ TẦNG TEST INTEL ARC, KIỂM TOÁN SUB-MESH & PHÁ HỦY CÓ CẤU TRÚC:** `EntityTraitRegistry` + `PortSopChoreographyCompiler` (4 nhánh SOP, 8 Hồi điện ảnh); mở Intel Arc GPU 4 workers (`test:aaa ~26s`); triệt tiêu lỗi sub-mesh/ma ní A/B/C (`0/0/0`); đứt xích văng 2 nửa mắt chữ C EN 818 + bung cửa + Failure Lab 1 chạm (`PhysicsDrivenDemoAdapter.js`).
- [2026-12-14..15] **V7.0–V7.1.1 SANDBOX ĐA VẬT THỂ & AAA WATCHDOG:** `UniversalSocketAndLockGraph.js` ISO 1161 (`250 kN`), `StochasticScenarioEngine.js` (Mulberry32 50-Seed Monte-Carlo), `AaaSceneRealityWatchdog.js` + `AaaWatchdogRules.js` (`1920×1080`, `0%` overhead thường).
- [2026-12-14] **V5.0–V6.2 THƯ VIỆN 3D FLEET/TAGS/STS 6 DÒNG, NHÚN 3-DOF, CARGO-CENTRIC & SEO/GEO:** 63 GLB Meshopt (`74 MB`), 18 Đầu kéo × 32 Moóc (`142` cặp), 35 ISO + CSC/UN động + Anatomy Inspector, 6 dòng STS từ `STS.html` (PBR `256×256` 60 FPS), Parabol `4–5m`, nhún 3-DOF Xe A/B độc lập, Workspace 16:9, Auto-Contrast WCAG, GEO `llms.txt` & JSON-LD (0 PII).
- [2026-12-03..14] **V3.0–V4.7 NỀN TẢNG VẬT LÝ, `/studio/`, 6 TAB & KIT V8.2:** Rapier3D+XPBD (`1/60`), 46 `.glb` container v8, OHF (`+2.0m`), `/academy/`, `/studio/` tách chunk riêng, GPU Adaptive 3A, PRODUCTION + 6 cổng `auto_verify.ps1`.

## 6. Quy ước riêng & Điều CẤM
- Đơn vị trong `/src/core/`: chuẩn SI (`m, kg, s, N, rad`); chỉ đổi đơn vị ở UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **Pháp lý/IP 3.0:** 0% tên hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); gắn *Reference Calculation + Disclaimer*; giữ nhạc Aylex miễn phí 100%.
- CẤM gọi thẳng vật lý ngoài `/src/core/physics-world/`; CẤM sửa `[LOCK-01..06]`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.
