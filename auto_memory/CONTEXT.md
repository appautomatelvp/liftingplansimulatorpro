# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v7.2`)**
- Định vị chiến lược 3.0: Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật 2D công khai (Miễn phí 100% cho cộng đồng kỹ sư; thương mại hóa ở tầng **B2B Enterprise Custom**: Quản lý kho & kế hoạch kiểm định dụng cụ, Custom 3D Asset, Hồ sơ Method Statement PDF thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án làm hàng (Appointed Person / Rigging Engineer), cảng biển, công ty vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Khung 8B + 8A: Three.js r170 + Rapier3D / Cannon Physics + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Dữ liệu & Auth: Firebase (`safelift3d`, Staging: `safelift3d-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết từng file ở `auto_memory/MAP.md` — 670+ file)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/` (RiggingRuleEngine, wireRope, chain, slingAngle), `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js vào đây.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `EnvironmentManager.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Mô hình cáp XPBD, trạng thái & vòng lặp mô phỏng.
- `src/saas/` : Tầng đăng nhập, workspace, admin dashboard, môi trường triển khai.
- `src/ui/`, `src/app/`, `src/studio/` : Giao diện điều khiển `/app/` & Xưởng chuẩn hóa `/studio/` (tách chunk riêng).
- `test/`, `e2e/` : Kiểm thử tự động Vitest & Playwright Chromium thật.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm khi nâng cấp)
- **Firestore Collections (`firestore.rules`):**
  - `users/{uid}`: Hồ sơ người dùng (`role`: `user|admin|support|catalog-editor`, `tier`: `free|premium|pro|enterprise`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`: `active|locked|banned`).
  - `trial_devices/{fpHash}`: Chống nhận lại Trial 24h trên cùng thiết bị; `system_config/feature_locks`: ma trận khóa 3 trạng thái realtime (`active|tier_locked|upgrading`).
  - `users/{uid}/equipment/{itemId}`: Thiết bị cá nhân (slot `1..20` free, `1..200` pro/trial).
  - `users/{uid}/liftPlans/{itemId}`: Phương án nâng hạ (`snapshot` JSON ≤ 48 KB, tăng `revision` mỗi lần lưu).
  - `users/{uid}/meta/usage`: Bộ đếm quota ghi mỗi ngày (`DAILY_WRITE_LIMIT = 200`).
  - `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage Keys:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên) — chi tiết đầy đủ xem `auto_memory/HISTORY.md`
- [2026-12-15] **V7.2 HỆ THỐNG DEMO HƯỚNG TẬP TÍNH CẢNG SOP, VẬT LÝ GAME AAA & ĐẠO DIỄN ĐIỆN ẢNH:** Tạo `src/core/demo/EntityTraitRegistry.js` (`207L`) & `PortSopChoreographyCompiler.js` (`203L`, thuần SI 4 nhánh A/B/C/D, giảm `40%` gia tốc chống slosh ISO Tank, bỏ gù moóc cho Bomb Cart/SPMT, pha sự cố `JAMMED_CORNER_RR_RECOVERY` vs `WIND_AND_CABLE_EVENT`); tạo `DemoActuatorInterpolator.js` (`202L`), `DemoMechanicalAudioCues.js` (`156L`, 5 âm CC0), `DemoShotGrammar.js` (`127L`, 6 cỡ cảnh `<=0.22 rad/s`), `TraitDrivenDemoRunner.js` (`225L`) & nối hook mỏng vào `DemoDirector/CameraRig/HudOverlay`; xanh 10 tổ hợp SOP (`v72_*.test.js` `8/8`) + `npm run test:aaa` `4/4 PASS` (`0` vi phạm), `0` chạm `[LOCK-01..06]`.
- [2026-12-15] **V7.1 & V7.1.1 AAA WATCHDOG (1920×1080), TINH GỌN TEST & TRIỆT TIÊU 5 LỖI 3D/VẬT LÝ THẬT:** Dựng `AaaSceneRealityWatchdog.js` + `AaaWatchdogRules.js` (6 Luật AAA, `?aaa_probe=1`, 0% overhead thường), `aaa_mechanics_ground_truth.test.js`, `e2e/aaa_visual_physics_watchdog.spec.js` (`1920×1080`), `npm run test:aaa` và dọn 28 file test cũ (`123 → 96` Vitest, `552/552` PASS); sửa triệt để 5 lỗi thật (`CoGGizmoHelper.js`, `TrailerSuspensionVisualRig.js`, `FullResetHealHelper.js`, `CableArcLengthGuard.js`, `draw_update.js`, `TransportRigBuilder.js`, `TrailerTwistlockVisuals.js`, `SceneRenderer.js`) không nới lỏng ngưỡng → **`npm run test:aaa` 4/4 PASS (0 vi phạm)**, `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V7.0 UNREAL AAA AUTONOMOUS MULTIBODY SANDBOX, ĐỒ THỊ SOCKET ISO 1161 & 50-SEED CHAOS MONTE-CARLO:** Tạo `UniversalSocketAndLockGraph.js` tự bắt/khóa/nhả/đứt `250 kN` ISO 1161 (`<=35mm`, `<=4°`) & Padeye/Shackle cho N vật thể; nâng `PerTrailerContactForceSolver.js` đọc trực tiếp Rapier3D Contact Pairs; mở tối thiểu `[LOCK-01]` (`RiggingMultibodyBridge.js`: Active Anti-Sway, gia tốc tời hữu hạn, `registerDynamicEntity`, `collectBodyContactPairs` rồi khóa cứng lại); tạo `StochasticScenarioEngine.js` (Mulberry32 PRNG 35 ISO + 8 Project + 142 cặp Xe–Moóc + CoG ẩn + kẹt gù + gió/mưa + Black-Box Scorer) & `RandomScenarioSandboxPanel.js`; xanh 50-Seed Chaos Monte-Carlo (`0` xuyên sàn, `0` NaN), `123/123` Vitest (`683` tests), `0` chạm `[LOCK-02..06]`.
- [2026-12-14] **V6.2 GÙ MOÓC XE A/B + 4 GÓC TRÊN MENU & FLOATING DOCK, KHÓA MOÓC 40/45FT, STS HỒI 4 & DEMO HUD:** `TrailerTwistlockQuickBar.js` tách rõ `Gù STS` vs `Gù Moóc Xe A/B` + 4 góc `FL/FR/RL/RR` (`0 px` chồng đè); `isTrailerCompatibleWithCargo` chặn moóc 20ft cho 40/45ft; Demo Hồi 4 tự đấu 4 cáp STS & `HỒI 1..8` trọn khung. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V6.1 CARGO-CENTRIC STS↔HOOK, NHÚN 3-DOF XE A/B, AUTO-CONTRAST & FULL-WIDTH 16:9:** `UnifiedLiftDatumSolver.js` đồng nhất `targetCargoBottomY` + khóa mở gù STS `0°`; `PerTrailerContactForceSolver.js` 3-DOF cô lập Xe A ≠ Xe B; Auto-Contrast WCAG mặc định Tab 3 & `/app/`; Full-Width 16:9 (`1760px/95vw`) & `0 px` chồng đè dock đáy. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V6.0 PARABOL 4–5M, HỆ THỐNG TREO NHÚN RƠ-MOÓC, WORKSPACE 16:9 + SMART TOGGLE, TƯƠNG PHẢN 4 NHÓM & SEO/GEO:** Khống chế đỉnh Parabol `[4.0, 5.0] m` + Demo HUD `<= 10 Hz`; hệ treo rơ-moóc bậc 2; Workspace 16:9 + Floating Dock 3 nút Smart Toggle; bảng tương phản 4 nhóm + `Subtle Edges 28°` + `Neutral Studio`; SEO/GEO (`llms.txt`, JSON-LD `@graph` + E-E-A-T Lê Việt Phương CMIT, 0 PII). `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.9 TỐI ƯU 60 FPS DIỆT ĐƠ/LAG HỆ STS, GẮN 100% CONTAINER ISO `.glb` v8.0 VÀO TAB 3 & ĐẠI TU DEMO PARABOL + CĂN GÙ THỰC TẾ:** Xóa 3 file thừa v5.7; PBR `256×256/3-oct` Singleton Cache (`<0.01 ms`), Lazy Per-Family Build (`shadowCasters<=69`), Zero-Rebuild `/app/`, Idle Sleep Tab 3; nối Tab 3 vào 35 mã ISO `.glb` v8.0 thật + tem/sơn WCAG 2.1; lõi `DemoCraneMotionProfile.js` 5 pha + Chụp/Nhả Ngáng STS. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.8 XÓA SẠCH 100% STS CŨ & BỘ 6 DÒNG THIẾT BỊ QC/STS 1:1 TỪ `STS.html`:** Xóa 3 file STS cũ (`StsBromma*`, `StsStinis*`, `StsFleetCadLoader`), gom về `StsSuiteSpecs.js` + `StsForceChainEngine.js` & 12 module `src/graphics/sts/*` đủ 6 dòng (`SL-TL65/SL41/TD100/OHF50/CHB65/HB65`), đồng bộ Tab 3 `/academy/` & `/app/`. `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.7 TÍCH HỢP KÉP `STS.html`, TI BEN 4 ĐỐT 0°↔45°, CLEAR DECK 17 MOÓC & DEMO FULL-TRACK 8 HỒI:** Port lõi `STS.html` vào Tab 3 `/academy/` & `/app/`; Ti Ben thủy lực 4 đốt `0°↔45°` cho `CONTAINER_TIPPER_40FT`; Clear Deck 17 moóc (`MeshPenetrationGuard.js`) & Demo Full-Track 8 Hồi khớp 100% nhạc (`tNorm∈[0,1]`, `slopeDeg===0`). `0` chạm `[LOCK-01..06]`.
- [2026-12-14] **V5.0–V5.6 THƯ VIỆN 3D FLEET/TAGS/STS, KHỚP NỐI 4/4 CỔNG, ISO 6346 ANATOMY & 6-DOF XE–MOÓC:** Nén Meshopt+WebP 63 GLB (`454→74 MB`), 18 Đầu kéo × 32 Moóc (`142` cặp chuẩn 4/4, Ro-Ro 3 mảnh, SPMT 1-1), Forged Twistlock `0°↔90°` 4 góc khít `<=3mm`; 35/35 mã ISO + CSC/UN 4 số động + ISO Tank dán thân trụ `24×8` + Anatomy Inspector `/app/` & `/academy/`; Single-World Rapier3D CCD (`substeps=8`), Kingpin `125 kN` + móp lưới + Reset 100%; Demo gỡ nền dốc (`slopeDeg===0`).
- [2026-12-03..14] **V3.0–V4.7 NỀN TẢNG VẬT LÝ, `/studio/`, 6 TAB & KIT V8.2:** Rapier3D+XPBD (`1/60`), 10 Họ · 35 Mã ISO · 46 `.glb`, Khung OHF (`+2.0m`), `/academy/`, `/studio/` tách chunk riêng (Port Protocol, `RoomEnvironment`), 6 Tab (3×2) + 13 SVG, GPU Adaptive 3A, ma sát mưa/Tagline, dầm nhiều tầng 8 nhánh, PRODUCTION + quy chuẩn dữ liệu VN & 6 cổng `auto_verify.ps1`.

## 6. Quy ước riêng & Điều CẤM của app này
- Đơn vị tính toán trong `/src/core/`: chuẩn SI (mét, kg, giây, Newton); chỉ đổi đơn vị ở tầng hiển thị UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **CẤM vi phạm Pháp lý/IP 3.0:** CẤM dùng tên thương hiệu bên thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); CẤM tuyên bố *"Compliant with ASME/DNV/EN"* (phải gắn *Reference Calculation + Disclaimer*); CẤM khóa tính năng dùng nhạc miễn phí Aylex sau gói trả phí.
- CẤM gọi thẳng thư viện vật lý bên ngoài `/src/core/physics-world/`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.
