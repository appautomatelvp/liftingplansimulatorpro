# 01 — NGỮ CẢNH DỰ ÁN, HỢP ĐỒNG KIẾN TRÚC & MA TRẬN KHÓA [LOCK-01..06]
> **Xuất tự động:** 2026-12-16 21:45 | **Nhánh:** `feat/safelift3d-v9-2-aaa-mechanical-visual-realism` | **HEAD:** `54c80ea` | **Gói chuẩn 5 file (`auto_memory/_SEND_TO_GEMINI/`)**

## CHỈ THỊ CỐT LÕI CHO AI ĐỌC BỘ 5 FILE NÀY
1. **Không bịa đường dẫn / tên hàm / API:** Đối chiếu chính xác trong `03_CODEBASE_MAP.md`. Thiếu nội dung file cụ thể thì yêu cầu dán đúng file đó.
2. **Bất khả xâm phạm `[LOCK-01..06]`:** Tuyệt đối không sửa file có nhãn `[LOCKED]` khi chưa được Founder cho phép mở khóa có kiểm soát.
3. **Physics Quarantine & Ngân sách dòng:** `src/core/` thuần SI (`m, kg, s, N, rad`), **0 DOM, 0 Three.js** (`ui/graphics -> rigging/sim -> core`). File mới/sửa `<= 250` dòng (`// @purpose:` dòng 1); file `[NEAR-CAP]`/`[>300L]` phải tách module mới + hook mỏng.
4. **Anti-Cheat & IP 3.0 / v8.9:** Cấm nới ngưỡng Watchdog/Oracle/Perf (`12 mm`, `5% L0`, `0.45 m/frame`, `aspect >= 3.5`, `p95 <= 4.0 ms`), cấm dùng `lerp` giả vật lý; 0% thương hiệu hãng thứ 3, 0% tuyên bố tuân thủ tiêu chuẩn trả phí (`ASME/BTH-1/ISO 3874/DNV/EN/OSHA...`), 0% PII.

---
## PHẦN A — NGỮ CẢNH CỐT LÕI (`auto_memory/CONTEXT.md`)
# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.2` — AAA Mechanical, Fleet Suspension, ISO Geometry Markings & Port Quay Realism trên nền `v9.1`)**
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
- [2026-12-16] **V9.2 MASTER OVERHAUL 5 CHẶNG — ĐẠI TU CƠ KHÍ DƯỚI MÓC, BÁNH XE/HỆ TREO BẦU HƠI, TEM ISO HÌNH HỌC THẬT & ĐỒ HỌA BÃI CẢNG AAA `>= 40 FPS` (`feat/safelift3d-v9-2-aaa-mechanical-visual-realism`, `LOCK_DIFF = 0`):** (1) **Chặng 1:** `IsoMarkingEligibilityPolicy.js` (thuần SI) + `IsoBakedMarkingSanitizer.js` dò hốc lỗ càng vật lý trên 46 `.glb`, cấm tuyệt đối chữ `FORKLIFT` trên `40/45ft`/Tank/Platform/công không lỗ càng, khóa luật High-Cube `>= 2.89m` & `IMDG × Tank` (`22T8` chỉ Class 2, cấm `FOODSTUFFS × IMDG`); (2) **Chặng 2:** `FleetWheelAndAxleStandardizer.js` + `SuspensionBellowsAndLeafRig.js` đồng bộ lốp đơn/đôi `~1.050m` (`0.76–0.85m` nhóm sàn thấp/SPMT) trên `Y=0.000m`, hàn cứng gù Twistlock vào `chassisSprungGroup` (`0.0mm` lún gù), dựng bầu hơi cao su nén/phồng theo tải + nhíp lá `SKELETON_20FT` & nhún phối hợp cầu sau đầu kéo; (3) **Chặng 3:** Ma ní thép rèn tiết diện biến thiên + chốt bu-lông 4 phần + khớp bản lề 1-DOF (`<=2mm`), bẹn cáp `Teardrop Thimble` rãnh chữ U + ống bấm chì đuôi `2d`, dầm `Modular Spreader` mặt bích 10 bu-lông + `Drop-Link` lắc tự do, móc cẩu lẫy khóa lò xo + puly quay theo `ΔhookY` & khung 2 đai bẹ đỡ bụng chữ V cho `boat`; (4) **Chặng 4–5:** Mở GTAO + Bóng Mặt trời `2048` Texel-Snapped + Selective Bloom `>=0.92` + `2x MSAA` trên cả iGPU & dGPU, khóa `DPR >= 1.0` + `Anisotropy 16x`, mặt bãi bê tông cảng PBR đúc tấm `6m` + mưa ướt + sương pixel-fade `>86m` (`GroundHorizonFade.js`); xuất đủ 6 ảnh `1920×1080`, đạt **`avg 47.4 FPS`** cảnh nặng, `125/125` Vitest, `106/106` Contracts, `55/55` Pairwise, `97/97` Fleet-Pair, `24/24` Chaos Fuzzer & `4/4` AAA Watchdog PASS.
- [2026-12-16] **V9.1 BƯỚC 4 KHÓA BẢN: DIỆT TẬN GỐC NỔ XUNG LỰC / ĐỨT CÁP SỚM CINEMA DEMO CÁP MỀM + DẦM + FLAT RACK OOG + 2 XE (`feat/safelift3d-v9-1-iso-datum-physics`, `LOCK_DIFF = 0`):** (1) Xây dựng `FlexibleDemoMotionGuard.js` (thuần SI, `<200L`: khóa trần móc `<=21.2m`, nội suy mượt `CoG <=0.28 m/s`, giới hạn lệch tâm 40ft OOG `<18°` chống đứt đai chằng sớm, định cỡ `WLL/MBL` đủ tổng tải động `Tare + OOG + Beam` theo đúng số nhánh cáp trên thực tế 2 vs 4) & `FlexibleRigDemoStabilizer.js` (`<220L`: xóa 100% ghi đè `cargoQuat`, mở tức thời 4/4 gù rơ-moóc trước khi nâng, settle tại chỗ `0.000m` không nhảy khung khi tua nhanh HUD `Act 1..8`); (2) Sửa bán kính đường chéo 4 cáp trên `container_spreader` trong `computeAdaptiveTautHookY` & lọc mượt gia tốc đứng `STS_Cable`; (3) Khóa cứng 5 bất biến bằng `e2e/v91_flexible_oog_demo_stability.spec.js` (`<220L`), đạt `6/6` E2E Cinema Demo 1080p PASS (`57.8–60.5 FPS`), `4/4` AAA Watchdog `0` lỗi, bảo toàn `24/24` Chaos Fuzzer & `55/55` Pairwise L3.2.
- [2026-12-16] **V9.1 BƯỚC 2–3 KHÓA SỔ NỀN VẬT LÝ: ISO-DATUM SSOT, `55/55` PAIRWISE RAPIER3D THẬT, `97/97` FLEET-PAIR & `24/24` CHAOS FUZZER PASS (`feat/safelift3d-v9-1-iso-datum-physics`, `LOCK_DIFF = 0`):** (1) Khôi phục `public/assets/models/bus.obj` + `bus.mtl` (`car` sạch 0% thương hiệu), căn 1:1 `Collider === Mesh` qua `VehicleCargoAssetLoader.js` & `CargoSwitchStateGuard.js`; (2) Chuẩn hóa Container ISO 668/1161 (`scale = 1.000`, sai số 6 STS / 3 OHF / dầm `<= 2 mm`) làm SSOT thuần SI (`IsoFleetScaleNormalizer.js`, `TransportColliderDimensionsHelper.js`), nướng tam giác Meshopt `.glb` thật (`decode_glb_vertices_helper.mjs`), gỡ bỏ 100% trượt/cắt đỉnh lén lút trên Mesh, khóa `calibrationHash` `106/106` Contracts; (3) Nâng Pairwise L3.2 từ `30/55` lên **`55/55` ca mô phỏng Rapier3D thật** cho đủ 11 kiện hàng (`ProjectCargoContractRigBuilder.js`); (4) Triệt tiêu 3 ca xuyên khối cuối (`PlatformOogSkidColliderHelper.js` khóa bảo toàn khối tâm & động lượng cho `42P0 × cargo_oog` `#5`, đồng bộ `updateSceneAndTelemetry` cho `#3/#22` & `CONTAINER_TIPPER_40FT` `#204`, khóa 1:1 `PipeGroundCradles`); đạt **`97/97` Fleet-Pair PASS**, **`46/46` L0–L4 PASS** (`p95 <= 4.0 ms`), và **Chaos Fuzzer 2 lượt liên tiếp `24/24` PASS (`100%`, `0/24` lệch tất định, `AAA-U1..U4 = 0`, `#204/#219` xanh)**.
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

---
## PHẦN B — TRẠNG THÁI, HỢP ĐỒNG DỮ LIỆU & CỤM KHÓA (`STATE.md`)
# BẢNG TRẠNG THÁI & BỘ NHỚ DỰ ÁN — LIFTING PLAN SIMULATOR PRO (V7)
> **CHỈ THỊ CHO AI:** Đọc kỹ file này cùng `auto_memory/CONTEXT.md` đầu tiên ở mọi phiên làm việc. Tuyệt đối cấm sửa các file `[LOCKED]` và phải giữ nguyên kiến trúc Physics Quarantine bên dưới.

---

## 1. HỒ SƠ DỰ ÁN
- **Tên dự án:** `LIFTING PLAN SIMULATOR PRO` (`SafeLift3D`)
- **Khung Kiến trúc áp dụng:** Khung 8B + 8A — 3D Engineering & Physics Quarantine + SaaS Multi-Tenant (`MODULE_3D`)
- **Định danh Firebase (`appId` / `tenantId`):** `safelift3d` (Staging: `safelift3d-staging`, Test Emulator: `safelift3d-rules-test`)
- **Chế độ Multi-Tenant:** Chia theo `users/{uid}` và phân quyền RBAC (`admin`, `support`, `catalog-editor`, `user`) trong `src/saas/`
- **Giai đoạn:** `PRODUCTION`
- **Trạng thái bản dựng:** `LIVE` (Cloudflare Pages `safelift3d` / `safelift3d.com`, nhánh `main` · local dev `http://localhost:5173`)

---

## 1B. HỒ SƠ TÀI KHOẢN TRIỂN KHAI (CLOUD TARGETS)
_Mục 1B (email & tài khoản Cloud cá nhân) đã được ẩn tự động khi xuất gói AI ngoài._

## 2. HỢP ĐỒNG KIẾN TRÚC & DỮ LIỆU (BACKWARD-COMPATIBLE 100%)
- **Vùng cách ly vật lý (`Physics Quarantine`):**
  - Toàn bộ tính toán vật lý & tiêu chuẩn kỹ thuật nằm trong `/src/core/`. Không chứa DOM hay Three.js.
  - Lớp `/src/graphics/` chỉ nhận tọa độ `(position, quaternion)` đã nội suy để vẽ.
- **Đường dẫn Firestore (`firestore.rules`):**
  - `users/{uid}`: Hồ sơ & quyền truy cập (`role`, `tier`, `status`, `entitlementOverrides`, `createdAt`, `lastLogin`).
  - `users/{uid}/equipment/{itemId}`: Thiết bị nâng hạ cá nhân (`schemaVersion: 1`, hạn mức động từ `system_config/tier_entitlements`).
  - `users/{uid}/liftPlans/{itemId}`: Phương án nâng hạ (`schemaVersion: 1`, `revision`, `snapshot` JSON ≤ 48 KB).
  - `users/{uid}/customCargos/{itemId}`: Kiện hàng 3D tự lắp ghép từ `3D Cargo Composer` (`schemaVersion: 1`, JSON ≤ 48 KB).
  - `sharedPlans/{shareId}`: Link xem trước 3D chỉ đọc (`/share/:id`, ẩn PII, payload ≤ 48 KB).
  - `system_config/tier_entitlements`: Ma trận gói 4 tầng (`free/trial/pro/enterprise`) đồng bộ realtime từ `/admin`.
  - `users/{uid}/meta/usage`: Quota ghi hàng ngày (`dayKey`, `writesToday <= 200`, `plansCount`, `equipmentCount`).
  - `config/featureFlags`, `system_config/feature_locks`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **Khóa `localStorage` đang dùng:**
  - `safelift_lang`, `safelift_auth_attempts_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.
- **Bản đồ cấu trúc:** Xem `auto_memory/MAP.md` (670+ file đã được đánh chỉ mục tự động).

---

## 3. DANH SÁCH FILE & MODULE ĐÃ KHÓA (`[LOCKED]` - BẤT KHẢ XÂM PHẠM)

| Mã Khóa | Đường dẫn File / Cụm | Chức năng cốt lõi | Quy tắc bảo vệ |
| :--- | :--- | :--- | :--- |
| **LOCK-01** | `/src/core/physics-world/*` (`PhysicsWorldManager.js`, `RapierBackend.js`, `CannonBackend.js`, `FixedStepLoop.js`, `ConstraintGraph.js`, `IPhysicsBackend.js`, `Units.js`, `RiggingMultibodyBridge.js`, `RiggingCompoundColliders.js`) | Lõi vật lý & vòng lặp bước cố định `1/60s` (`substeps=8`, Contact Manifolds thật, Collision Groups P4, `refreshMassProperties`, OOG 1:1, Hard Floor Guard) | `[LOCKED]` - Đã khóa cứng lại toàn bộ `[LOCK-01]` sau nâng cấp có kiểm soát v8.1 Pha 2 và pass 100% `test:physics` (`30/30` L0–L4 + `106/106` Contracts) & Golden Tests |
| **LOCK-02** | `/src/core/standards/*` (`RiggingRuleEngine.js`, `wireRope.js`, `chain.js`, `slingAngle.js`, `belowTheHook.js`, `hardware.js`, `steelGrades.js`, `syntheticSling.js`) | Công thức tham khảo cơ học cáp, xích, góc sling & phụ kiện dưới móc | `[LOCKED]` - Cấm đổi công thức khi chưa có lệnh |
| **LOCK-03** | `/src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` | Tính toán bảng tải cẩu, áp lực nền & giải cáp vật lý | `[LOCKED]` - Đã qua kiểm chứng 308 test |
| **LOCK-04** | `/firestore.rules` | Luật bảo mật Firestore nghiêm ngặt hiện có của dự án | `[LOCKED]` - Không tự ý nới lỏng rule |
| **LOCK-05** | `/src/sim/manifest.js` & các shim `/src/sim/{physics,session,cargo,library,gear,rigging}.js` | Hợp đồng lắp ghép runtime mô phỏng (`architecture:gate`) | `[LOCKED]` - Giữ nguyên thứ tự nạp |
| **LOCK-06** | `/src/utils/firestoreSanitize.js`, `/src/utils/localDataStore.js` | Bộ giáp lọc `undefined`/bí mật trước khi ghi Firestore & chống tràn 5MB `localStorage` | `[LOCKED]` - Bắt buộc đi qua khi lưu dữ liệu |

---

## 4. CÔNG VIỆC ĐANG LÀM DỞ & TRẠNG THÁI HIỆN TẠI (ONGOING WORK)
- **Nhánh hiện tại:** `feat/safelift3d-v9-2-aaa-mechanical-visual-realism` (tách từ mốc vàng `checkpoint-v9.1-physics-truth-locked` / `34cd078`; **`[LOCK-01..06]` KHÓA CỨNG `LOCK_DIFF_FILES = 0`**).
- **✅ V9.2 Master Overhaul 5 Chặng (Cơ khí Dưới Móc + Bánh Xe/Bầu Hơi + Tem ISO Hình Học Thật + Đồ Họa Bãi Cảng AAA `>= 40 FPS`):** (1) Kiểm duyệt tem ISO theo hình học thật (`IsoMarkingEligibilityPolicy.js` + `IsoBakedMarkingSanitizer.js`: 0 chữ Forklift trên `40/45ft`/công không lỗ càng, 0 xung đột `FOODSTUFFS × IMDG`); (2) Đồng bộ bánh đơn/đôi `1.050m` (`0.76–0.85m` sàn thấp/SPMT) & hệ treo bầu hơi/nhíp thật + nhún cầu sau đầu kéo (`0.0 mm` lún gù Twistlock); (3) Ma ní thép rèn 1-DOF (`<=2mm`), bẹn cáp `Teardrop Thimble` + ống bấm chì đuôi `2d`, dầm mặt bích 10 bu-lông + `Drop-Link`, móc cẩu lẫy khóa lò xo & khung đai bẹ chữ V cho `boat`; (4) Mặt bãi bê tông cảng PBR tấm `6m` + mưa ướt + hòa sương pixel-fade `>86m`, bóng Mặt trời `2048` khóa bước texel + GTAO + Selective Bloom `>=0.92`, khóa `DPR >= 1.0` + `Anisotropy 16x`, đạt **`avg 47.4 FPS`** cảnh nặng 1080p, xuất đủ 6 ảnh `artifacts/v92_aaa_realism_audit/01..06_*.png`, `125/125` Vitest + `24/24` Chaos Fuzzer + `4/4` AAA Watchdog PASS.
- **✅ V9.1 ISO-Datum Physics SSOT, Khôi phục `car` (`bus.obj`) & Khóa sổ Nền Vật Lý:** (1) Khôi phục `public/assets/models/bus.obj` + `bus.mtl` (0% metadata hãng thứ 3), khớp 1:1 `Collider === Mesh` qua `VehicleCargoAssetLoader.js` & `CargoSwitchStateGuard.js`; (2) Chuẩn hóa cây thước gốc Container ISO 668/1161 (`scale = 1.000`, tâm gù 6 dòng STS / 3 khung OHF / dầm khớp `<= 2 mm`) xuyên suốt Offline Baker (`decode_glb_vertices_helper.mjs` + `bake_physics_colliders.mjs`) ↔ `106/106` Physics Contracts (`calibrationHash`) ↔ Runtime Mesh (`0` biến hình/trượt/cắt gọt sau nướng); (3) Fleet-Pair Static Audit đạt **`97/97` cặp hợp lệ (`135/135` kịch bản, phủ đủ `32/32` rơ-moóc) PASS 100%** (`0.0 mm` xuyên, `0.7 mm` trôi); (4) Nâng tầng L3.2 Pairwise Covering-Array lên **`55/55` ca chạy vật lý Rapier3D thật** (`ProjectCargoContractRigBuilder.js`).
- **✅ V9.0 Tactical Industrial UI & Cổng Hiệu năng (`feat/safelift3d-v9-0-tactical-ui`):** Design System *Maritime Command & Steel* (`tactical_ui_v9.css`, `tactical_panels_v9.css`, `TabVisualPolishV9.js`), cổng `npm run test:physics` warm-up + trung vị `N=5` (`p95 <= 4.0 ms`) + guard `physics_report_commit_guard.ps1`.
- **✅ Quy hoạch Bộ nhớ & Gói 5 File Gemini Web:** Xuất tự động ra `auto_memory/_SEND_TO_GEMINI/01..05_*.md` qua `npm run sync:gemini` (`scripts/sync_claude_gemini_pack.ps1`). Chi tiết kế hoạch xem `auto_memory/PLAN.md`, lịch sử xem `auto_memory/HISTORY.md`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Mọi file code mới `<= 250` dòng, mở đầu `@purpose`, không sinh `patch*.js` (xác minh bởi `./scripts/auto_check.ps1`).
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI; `[LOCK-01..06]` khóa cứng) và qua `npm run architecture:gate`.
- [x] Qua trọn bộ `./scripts/auto_verify.ps1` (Vitest + `test:physics` L0–L4 `p95 <= 4.0 ms` + Build + `check:dist`) và `npm run test:aaa` (`0` vi phạm / 15 luật @ `1920x1080`).
- [x] Sạch 100% thương hiệu hãng thứ 3, tiêu chuẩn trả phí (`ip_and_trademark_guard.test.js`) và 0% rò rỉ PII / tài khoản Cloud cá nhân.

---
## PHẦN C — DANH SÁCH ĐẦY ĐỦ TỪNG FILE `[LOCKED]` TRÊN MÃ NGUỒN SỐNG (35 file)
- `firestore.rules` (307L) **[LOCKED]** — Luật bảo mật Firestore Production
- `src/core/CraneLoadChartEngine.js` (281L) **[LOCKED]**
- `src/core/DeformableSteelStructure.js` (245L) **[LOCKED]**
- `src/core/GroundPressureEngine.js` (237L) **[LOCKED]**
- `src/core/PhysicalCableSolver.js` (199L) **[LOCKED]**
- `src/core/physics-world/CannonBackend.js` (185L) **[LOCKED]**
- `src/core/physics-world/ConstraintGraph.js` (158L) **[LOCKED]**
- `src/core/physics-world/FixedStepLoop.js` (73L) **[LOCKED]**
- `src/core/physics-world/index.js` (24L) **[LOCKED]**
- `src/core/physics-world/IPhysicsBackend.js` (106L) **[LOCKED]**
- `src/core/physics-world/PhysicsWorldManager.js` (210L) **[LOCKED]**
- `src/core/physics-world/RapierBackend.js` (248L) **[LOCKED]** — Cầu nối Rapier3D WASM (CCD, 16 solver iterations, Compound Colliders, Generic/Spherical/Fixed/Rope Joints & Hard Floor Clamp)
- `src/core/physics-world/RiggingCompoundColliders.js` (246L) **[LOCKED]** — Xây dựng Compound Colliders chuẩn hình học trong Rapier3D (thuần SI, không DOM/Three.js) cho Flat Rack chữ U (sàn + 2 vách đầu), kiện gỗ OOG độc lập và dầm Spreader/H-Beam để va chạm rắn & chồng đè thật
- `src/core/physics-world/RiggingMultibodyBridge.js` (246L) **[LOCKED]** — Cầu nối đa vật thể Rapier3D WASM (CCD + FixedStepLoop substeps=6 + Compound Colliders + Hard RopeJoint) xây dựng chuỗi Dynamic Rigid Body (Hook, Shackles, Spreader, Flat Rack U-frame, OOG Payload, Cargo, Sàn/Đà kê) — thuần SI, không DOM/Three.js
- `src/core/physics-world/Units.js` (46L) **[LOCKED]**
- `src/core/standards/belowTheHook.js` (141L) **[LOCKED]**
- `src/core/standards/chain.js` (160L) **[LOCKED]**
- `src/core/standards/hardware.js` (133L) **[LOCKED]**
- `src/core/standards/index.js` (15L) **[LOCKED]**
- `src/core/standards/RiggingRuleEngine.js` (250L) **[LOCKED]**
- `src/core/standards/slingAngle.js` (81L) **[LOCKED]**
- `src/core/standards/steelGrades.js` (99L) **[LOCKED]**
- `src/core/standards/syntheticSling.js` (112L) **[LOCKED]**
- `src/core/standards/wireRope.js` (101L) **[LOCKED]**
- `src/seo/mini_tools_engine.js` (228L) **[LOCKED]** — Cầu nối hàm thuần giữa 4 công cụ tính nhanh công khai và lõi tiêu chuẩn [LOCKED] (slingAngle, wireRope, chain, syntheticSling, GroundPressureEngine) + sinh đường dẫn mở thẳng vào Xưởng 3D /app/
- `src/sim/cargo.js` (6L) **[LOCKED]**
- `src/sim/gear.js` (6L) **[LOCKED]**
- `src/sim/library.js` (6L) **[LOCKED]**
- `src/sim/manifest.js` (39L) **[LOCKED]**
- `src/sim/physics.js` (6L) **[LOCKED]**
- `src/sim/rigging.js` (6L) **[LOCKED]**
- `src/sim/session.js` (6L) **[LOCKED]**
- `src/utils/firestoreSanitize.js` (39L) **[LOCKED]** — Bộ lọc làm sạch dữ liệu Firestore, loại bỏ undefined và trường nhạy cảm, giữ nguyên Timestamp/Date
- `src/utils/localDataStore.js` (46L) **[LOCKED]** — Đọc ghi LocalStorage an toàn chống tràn 5MB và tự gọt ảnh DataURL
- `test/seo_mini_tools.test.js` (69L) **[LOCKED]** — Golden Test kiểm chứng 4 công cụ tính nhanh SEO miễn phí khớp chuẩn lõi [LOCKED] và hàm tạo/đọc tham số mở Xưởng 3D