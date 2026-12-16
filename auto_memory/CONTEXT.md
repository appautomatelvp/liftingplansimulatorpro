# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.3` — Chuỗi Khối Lượng Thực Tế, Quán Tính Tời & Khí Động Học, Va Chạm Biến Dạng Dẻo & Phản Ứng Khung Gầm Đa Vật Thể trên nền `v9.2`)**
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
- [2026-12-16] **V9.3 ĐẠI TU CHUỖI KHỐI LƯỢNG THỰC TẾ, QUÁN TÍNH TRỌNG TRƯỜNG, VA CHẠM BIẾN DẠNG DẺO & PHẢN ỨNG KHUNG GẦM (`feat/safelift3d-v9-3-hyper-realistic-mass-impact-physics`, `LOCK_DIFF = 0`):** (1) `RealisticMassAndLoadChainPolicy.js` (thuần SI) sửa lỗi đọc `maxGrossKg = undefined`, chuẩn hóa `tareT/maxGrossT` 35 mã ISO (4 dải tải), khóa `CoG` trong `spec.int`, Ten-xơ rỗng vs đặc, khối lượng hàng dự án theo thể tích×tỷ trọng, chuỗi tải dưới móc & ghép cặp `Realistic Ops` vs `Stress Test`; (2) `AerodynamicDragAndHoistInertiaSolver.js` + `CascadeSnapAndSwingDynamics.js` giữ `L0.1` `-9.81 m/s²`, lực cản khí động học theo tiết diện chiếu 3D lên mảnh nhẹ/vật rơi, quán tính đề-pa tời & xung phanh rùng khi nhả tay bấm (`!state.demoActive`), đứt cáp dây chuyền theo $U = T^2 L_0 / (2 EA)$; (3) `PlasticImpactRestitutionModel.js` + `DirectionalImpactDentHelper.js` nảy đàn-dẻo Thornton (`e <= 0.04` @ `30.48t`, hấp thụ `>99.8%`), móp hướng 3D + trầy sơn + nghiền đà gỗ & phục hồi `<0.0001m` khi Reset; (4) `HeavyDropChassisShockSolver.js` + `FailureLabContrastPresets.js`: nhún bầu hơi 2 vùng (`6–10 mm` @ `2.25t` vs `45–70 mm` @ `30.48t`, cầu sau đầu kéo `15–30 mm`, `0.0 mm` lún gù), gối cao su bump-stop, móp sàn & cắt Kingpin `125 kN` + 3 preset đối chứng 1 chạm.
- [2026-12-16] **V9.2 MASTER OVERHAUL (`feat/safelift3d-v9-2-aaa-mechanical-visual-realism`, `LOCK_DIFF = 0`):** (1) `IsoMarkingEligibilityPolicy.js` + `IsoBakedMarkingSanitizer.js`: 0 chữ Forklift trên `40/45ft`/Tank/Platform/công không lỗ càng, chuẩn High-Cube & `IMDG×Tank`; (2) `FleetWheelAndAxleStandardizer.js` + `SuspensionBellowsAndLeafRig.js`: lốp `~1.050m` (`0.76–0.85m` sàn thấp/SPMT) `Y=0`, hàn cứng gù Twistlock vào `chassisSprungGroup` (`0.0mm`), bầu hơi nén/phồng + nhíp lá & nhún cầu sau đầu kéo; (3) Ma ní 1-DOF (`<=2mm`), `Teardrop Thimble`, ống bấm chì, dầm mặt bích + `Drop-Link`, móc khóa lò xo & đai đỡ bụng `boat`; (4) GTAO + Bóng `2048` Texel-Snapped + Bloom + MSAA, `DPR >= 1.0`, `Anisotropy 16x`, bãi cảng PBR + mưa + sương `>86m` (`avg 45.9–47.4 FPS`, `125/125` Vitest, `24/24` Chaos Fuzzer).
- [2026-12-16] **V9.1 BƯỚC 2–4 KHÓA SỔ NỀN VẬT LÝ & DEMO (`feat/safelift3d-v9-1-iso-datum-physics`):** (1) Khôi phục `bus.obj` (`car`), ISO 668/1161 SSOT `scale=1.000` (`IsoFleetScaleNormalizer.js`), `106/106` Contracts (`calibrationHash`), `55/55` Pairwise L3.2 Rapier3D thật, `97/97` Fleet-Pair PASS, Chaos Fuzzer **`24/24` PASS** (`0/24` lệch); (2) `FlexibleDemoMotionGuard.js` + `FlexibleRigDemoStabilizer.js`: khóa trần móc `<=21.2m`, nội suy `CoG`, mở 4/4 gù trước nâng, tua `Act 1..8` mượt (`6/6` Demo E2E 1080p PASS, `60 FPS`).
- [2026-12-16] **V9.0 TACTICAL UI, PHA 0.1B/0.2 GATE & V8.9 IP CLEANUP:** Design System *Maritime Command & Steel*, `test:physics` (`p95 <= 4.0ms`, guard commit), gói 5 file `auto_memory/_SEND_TO_GEMINI/` (`npm run sync:gemini`), trung tính hóa 100% chuẩn trả phí (`NeutralStandardsLabels.js`, `ip_and_trademark_guard.test.js`).
- [2026-12-15..16] **V3.0 → V8.8 NỀN TẢNG VẬT LÝ, FLEET/ISO/STS 6 DÒNG & KIT V8.2 (`main`):** Rapier3D+XPBD (`1/60s`), `test/physics_truth/` (`L0–L4`), `AaaUniversalPhysicsOracle.js`, `AaaSceneRealityWatchdog.js`, 35 mã ISO (46 `.glb` v8), 63 `.glb` Meshopt (18 Đầu kéo × 32 Moóc), 6 dòng STS/OHF, `ChassisLandingProfile.js`, `UniversalSocketAndLockGraph.js` (`250 kN`), `/academy/` & `/studio/` chunk riêng.

## 6. Quy ước riêng & Điều CẤM
- Đơn vị trong `/src/core/`: chuẩn SI (`m, kg, s, N, rad`); chỉ đổi đơn vị ở UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **Pháp lý/IP 3.0 & v8.9:** 0% tên hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); 0% trích dẫn/tuyên bố tuân thủ tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`...); giữ disclaimer mô phỏng giáo dục & credit nhạc Aylex miễn phí 100%.
- CẤM gọi thẳng vật lý ngoài `/src/core/physics-world/`; CẤM sửa `[LOCK-01..06]`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.
