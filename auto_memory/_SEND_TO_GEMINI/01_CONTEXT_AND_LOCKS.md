# 01 — NGỮ CẢNH DỰ ÁN, HỢP ĐỒNG KIẾN TRÚC & MA TRẬN KHÓA [LOCK-01..06]
> **Xuất tự động:** 2026-12-17 18:51 | **Nhánh:** `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` | **HEAD:** `4129685` | **Gói chuẩn 5 file (`auto_memory/_SEND_TO_GEMINI/`)**

## CHỈ THỊ CỐT LÕI CHO AI ĐỌC BỘ 5 FILE NÀY
1. **Không bịa đường dẫn / tên hàm / API:** Đối chiếu chính xác trong `03_CODEBASE_MAP.md`. Thiếu nội dung file cụ thể thì yêu cầu dán đúng file đó.
2. **Bất khả xâm phạm `[LOCK-01..06]`:** Tuyệt đối không sửa file có nhãn `[LOCKED]` khi chưa được Founder cho phép mở khóa có kiểm soát.
3. **Physics Quarantine & Ngân sách dòng:** `src/core/` thuần SI (`m, kg, s, N, rad`), **0 DOM, 0 Three.js** (`ui/graphics -> rigging/sim -> core`). File mới/sửa `<= 250` dòng (`// @purpose:` dòng 1); file `[NEAR-CAP]`/`[>300L]` phải tách module mới + hook mỏng.
4. **Anti-Cheat & IP 3.0 / v8.9:** Cấm nới ngưỡng Watchdog/Oracle/Perf (`12 mm`, `5% L0`, `0.45 m/frame`, `aspect >= 3.5`, `p95 <= 4.0 ms`), cấm dùng `lerp` giả vật lý; 0% thương hiệu hãng thứ 3, 0% tuyên bố tuân thủ tiêu chuẩn trả phí (`ASME/BTH-1/ISO 3874/DNV/EN/OSHA...`), 0% PII.

---
## PHẦN A — NGỮ CẢNH CỐT LÕI (`auto_memory/CONTEXT.md`)
# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.6 Chặng 3/3` — Đạo Diễn Demo 80–85% Bao Quát Đảo Hướng & Trung Cận `>=4.0m` + Chốt E2E/Physics/AAA)**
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
- [2026-12-17] **V9.6 CHẶNG 3/3 ĐẠO DIỄN 80–85% BAO QUÁT TOÀN CẢNH ĐẢO HƯỚNG MƯỢT & TỐI ĐA 20% TRUNG CẬN THOÁNG `>=4.0m` (`LOCK_DIFF = 0`):** (1) `DemoMasterEnvelopeSolver.js` (`170L`) + `StudioDirectorArchetypes.js` (`197L`): 6 phong cách đạt `81.7–85.0%` Wide (`40°–48°`), đảo phương vị `50°–114°` phủ 4 góc phần tư, tối đa `1–2` trung cận cách `>=4` cảnh wide (`MEDIUM_CLOSE_MIN_DISTANCE_M = 4.2m`); (2) `StudioSightlineAndOcclusionSolver.js` (`209L` tiền lọc `ignoreRoot`/OBB) + `StudioCameraRigMovements.js` (`191L`, sàn `4.05m`, `WIDE_DIAGONAL_DOLLY` + `WIDE_HIGH_OVERVIEW`) + `BeatSyncedShotSequencer.js` (`231L`) + `DemoBeatCinemaDirector.js` (`120L`); (3) Gộp lưới STS (`StsSuiteLazyFactory.js`), Twistlock (`FlushForgedTwistlockMesh.js`), Dầm Modular (`ModularBeamAndMarineCradleBuilder.js` `245L`), stagger XPBD Demo (`draw_update.js`), tắt observer ẩn (`TabVisualPolishV9.js`); (4) `test/v86/v87/v93/v58/v84/v92/v96` (`27/27`), `e2e/v93` (`52.7–60.0 FPS`), `e2e/v86` (`59.5–60.0 FPS`, `wideRatio 0.816–0.850`), `e2e/v84` (`0mm`), `e2e/v95`, `e2e/v91` (`3/3`), `test:physics` (`p95=3.428ms`) & `test:aaa` (`0` vi phạm) PASS 100%.
- [2026-12-17] **V9.6 CHẶNG 2/3 KHÓA LIỀN MẠCH `0mm` CHUỖI CÁP–MA NÍ–TAI CẨU & DIỆT GIẬT NHÁY DEMO (`LOCK_DIFF = 0`):** (1) `DemoRiggingCoherenceSync.js` (`199L`) + `DemoRiggingCoherenceAudit.js` (`76L`): khóa `[Padeye -> Ma ní 1-DOF -> Bẹn/Đốt cuối -> Dây -> Móc/Dầm] <= 2.0mm` ngay trước render & giữ sàn lực căng ma ní (`computeSustainedSlingTensionN`); (2) `MainAnimationLoop.js` + `DemoDirector.js` (`hudOnly`) + `draw_update.js` + `telemetry.js` + `step_engine.js`: khóa `SafeLiftDemo.onFrame(SIM_STEP)` trước `stepPhysicsEngine()`, tắt `rafStagger`/`new PCS()` trong Demo; (3) `SlingStaticDrawCache.js` (bỏ `allowDemoReuse` lag `140–180mm`), `MechanicalBearingAndJitterGuard.js` (`slackHold >= 4`), `UnifiedShackleSync.js` (bỏ kẹp X), `XpbdFrameOrchestrator.js` (`substeps = 16`); (4) `test/v96` (`3/3` 240f wire/chain/web), `e2e/v91` (`3/3`), `e2e/v93` (`53.4–60.0 FPS` @ 1080p) PASS 100%.
- [2026-12-17] **V9.6 CHẶNG 1/3 GÙ TWISTLOCK PHẲNG SÀN `0.0mm` & NHÚN NGUYÊN KHỐI RƠ-MOÓC + ĐẦU KÉO (`LOCK_DIFF = 0`):** (1) `FlushForgedTwistlockMesh.js` + `TrailerTwistlockInterlock.js` (`TWISTLOCK_HOUSING_SEAT_OFFSET_M = 0`) + `TwistlockAlignmentSolver.js` (`resolveTrailerCargoSeatY`): xóa 4 cục hộp đế đen `+38mm`, container tựa `0.0mm` trên bolster, gù hàn chết `Trailer_Chassis_Sprung` (`<=0.5mm` drift); (2) `SuspensionBellowsAndLeafRig.js` (`CHASSIS_PRIORITY_RE`) + `RigidGroupStaticBatcher.js` (giữ hậu tố `_fw_mid/_low_r`) + `CoupledFleetSuspensionCalibrator.js` (`mmPerTonne=1.18, dampingRatio=0.78`): nhún đầm moóc+hàng `12–28mm` & cầu sau đầu kéo `10–20mm`, bánh bám `Y=0`; (3) `106/106` Contracts, `97/97` Fleet-Pair, `e2e/v84` (`0mm`), `e2e/v86b` (`tractorRearMaxY=1.187, rebound=41.6mm`), `38/38` Vitest PASS.
- [2026-12-17] **V9.5 MẶT BÃI CẦU CẢNG TỰ NHIÊN, SƠN VẠCH CHỮ L, ZERO-JITTER & CÁP CẤN GÃY KHÚC (`LOCK_DIFF = 0`):** (1) `NaturalQuaySurfaceMaps.js` + `PortQuayPbrGroundBuilder.js`: bê tông khô nhám (`roughness=0.90, metalness=0`), vũng ẩm khi `rain>0`, phá lặp `18m+47m`, xóa tấm nền xanh (`JobsiteSiteVisuals.js`), 4 vạch chữ L `+1.5mm` (`CompassAndHomePadMarks.js`), đạo cụ biên `R=26..58m` (`PortJobsitePerimeterProps.js`); (2) `MechanicalBearingAndJitterGuard.js` + `ShackleHingeKinematicsSolver.js` + `telemetry.js`: trễ `[T_release,T_engage]`, giảm chấn 1-DOF, ngủ `<0.8mm` (`<0.02°`@180f); (3) `ConvexEdgeCableDeflectionSolver.js` (SI) + `CableAndGearBearingCrushSync.js` + `GearOnCargoSolidRestSolver.js`: giải cáp gãy khúc OOG & tựa nóc `0mm`; (4) `test/v95`, `e2e/v95`, `131/131` Vitest (`699/699`) PASS.
- [2026-12-17] **V9.4 60 FPS @ 1080P, ZERO-FREEZE LOADING & ZERO-GC VFX (`LOCK_DIFF = 0`):** `TacticalLoadingController.js` + `AsyncTimeSlicedPrewarmer.js` (CSS GPU 4 pha); `InteriorPolygonPrunerAndCuller.js` + `RigidGroupStaticBatcher.js` + `GlbShaderSignatureUnifier.js` (gỡ nội thất khuất, giữ `DoubleSide` Container ISO); `Native1080p60FpsBudgetHelper.js` (`DPR=1.0`, `Anisotropy 16x`, Shadow Freeze `1.5mm`, pacer `58 FPS`); `InstancedImpactSmokeAndSparksPool.js` + `VolumetricDustShaderMaterial.js`; `test:aaa` 0 vi phạm.
- [2026-12-16] **V9.3 STUDIO CINEMA DEMO OVERHAUL (`LOCK_DIFF = 0`):** `DemoSceneDnaScanner.js` (SI) + `LiveMechanicalAnchorResolver.js` lọc điểm neo theo 4 trục DNA (`0` shot xe khi `yard_ground_only`); `StudioSightlineAndOcclusionSolver.js` (Raycast 360°, ép lệch `>=40°`) + `StudioCameraRigMovements.js` + `StudioDirectorArchetypes.js` (6 phong cách) + `BeatSyncedShotSequencer.js` (`<=25ms` Beat) + HUD `#btn-demo-cycle-archetype` -> `FPS 52.7–60.0` @ 1080p.
- [2026-12-16] **V9.3 ĐẠI TU CHUỖI KHỐI LƯỢNG, QUÁN TÍNH TỜI, MÓP DẺO & PHẢN ỨNG KHUNG GẦM (`LOCK_DIFF = 0`):** `RealisticMassAndLoadChainPolicy.js` (SI, `tareT/maxGrossT` 35 mã ISO, Ten-xơ rỗng/đặc, `Realistic Ops` vs `Stress Test`); `AerodynamicDragAndHoistInertiaSolver.js` + `CascadeSnapAndSwingDynamics.js` (`L0.1 -9.81 m/s²`, đứt dây chuyền); `PlasticImpactRestitutionModel.js` + `DirectionalImpactDentHelper.js` (Thornton `e<=0.04` @ `30.48t`, móp 3D); `HeavyDropChassisShockSolver.js` + `FailureLabContrastPresets.js` (nhún `6–10mm`/`45–70mm`, cắt Kingpin `125 kN`).
- [2026-12-16] **V9.2 OVERHAUL (`feat/safelift3d-v9-2-aaa-mechanical-visual-realism`):** `IsoMarkingEligibilityPolicy` + `IsoBakedMarkingSanitizer` (0 Forklift trên `40/45ft`/Tank/Platform); `FleetWheelAndAxleStandardizer` (`1.050m` `Y=0`, bầu hơi/nhíp & cầu sau đầu kéo, `0mm` lún gù); ma ní 1-DOF, `Teardrop Thimble`, dầm mặt bích + `Drop-Link`, đai `boat`; GTAO + Shadow `2048` + Bloom + MSAA (`avg 45.9–47.4 FPS`, `125/125` Vitest, `24/24` Chaos).
- [2026-12-16] **V9.1 ISO-DATUM & DEMO (`feat/safelift3d-v9-1-iso-datum-physics`):** Khôi phục `bus.obj` (`car`), ISO 668/1161 `scale=1.000`, `106/106` Contracts, `55/55` Pairwise L3.2, `97/97` Fleet-Pair, **`24/24` Chaos Fuzzer**; `FlexibleDemoMotionGuard` + `FlexibleRigDemoStabilizer` (`6/6` Demo E2E 1080p PASS).
- [2026-12-15..16] **V3.0 → V9.0 NỀN TẢNG & KIT V8.2 (`main`):** Rapier3D+XPBD (`1/60s`), `L0–L4`, `test:physics` (`p95 <= 4.0ms`), 35 mã ISO (46 `.glb`), 18 Đầu kéo × 32 Moóc, 6 dòng STS/OHF, `AaaUniversalPhysicsOracle`/`Watchdog`, 0% hãng thứ 3/chuẩn trả phí (`NeutralStandardsLabels.js`), Tactical UI v9.0, 5 file `_SEND_TO_GEMINI/`.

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
- **Nhánh hiện tại:** `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (nền `v9.5` `bea9bdf`, nối tiếp Chặng 1/3 `4e23d81` & Chặng 2/3 `762379c`; **`[LOCK-01..06]` KHÓA CỨNG `LOCK_DIFF_FILES = 0`**).
- **✅ V9.6 Chặng 3/3 — Đạo Diễn Demo 80%–85% Bao Quát Toàn Cảnh Đảo Hướng Mượt (`40°–48°`), Tối Đa 15%–20% Trung Cận Thoáng (`>= 4.0m–7.0m`), Gộp Lưới STS/Twistlock/Modular Beam & Chốt E2E/Physics/AAA:** (1) `DemoMasterEnvelopeSolver.js` (`170L`) + `StudioDirectorArchetypes.js` (`197L`): 6 phong cách đạt `81.7%–85.0%` Wide (`40°–48°`), đảo phương vị `50°–114°` phủ 4 góc phần tư, tối đa `1–2` cảnh trung cận cách `>= 4` cảnh wide (`MEDIUM_CLOSE_MIN_DISTANCE_M = 4.2 m`, cấm `< 3.5 m`); (2) `StudioSightlineAndOcclusionSolver.js` (`209L`, tiền lọc `ignoreRoot` & OBB ray-box) + `StudioCameraRigMovements.js` (`191L`, sàn `4.05 m`, `WIDE_DIAGONAL_DOLLY` + `WIDE_HIGH_OVERVIEW`) + `BeatSyncedShotSequencer.js` (`231L`) + `DemoBeatCinemaDirector.js` (`120L`); (3) Tối ưu VSync headroom @ `1920x1080`: `StsSuiteLazyFactory.js` (`121L`, batch đệ quy STS/Headblock), `FlushForgedTwistlockMesh.js` (`122L`), `ModularBeamAndMarineCradleBuilder.js` (`245L`, gộp bu-lông/gân & lỗ chốt), `draw_update.js` (`xpbdIters=6`, stagger `& 3` Demo), `TabVisualPolishV9.js` (`168L`, nghỉ observer khi Demo chạy); (4) `test/v86/v87/v93/v58/v84/v92/v96` PASS 100%, 5 bộ E2E tuần tự 1080p PASS (`e2e/v93` `52.7–60.0 FPS`, `e2e/v86` `59.5–60.0 FPS`, `e2e/v84` `0mm`, `e2e/v95`, `e2e/v91` `3/3`), `npm run test:physics` (`106/106`, `46/46` L0–L4, `55/55` Pairwise, `p95 = 3.428 ms`), `npm run test:aaa` (`0` vi phạm) PASS 100%.
- **✅ V9.6 Chặng 2/3 — Khóa Liền Mạch `0.0 mm` Chuỗi Tai Cẩu – Ma Ní – Bẹn/Xích – Cáp & Triệt Tiêu Giật Nháy Khi Chạy Demo:** (1) `DemoRiggingCoherenceSync.js` (`199L <= 210L`) + `DemoRiggingCoherenceAudit.js` (`76L`) + `src/rigging/index.js`: khóa chuỗi `[Tai cẩu Padeye -> Chốt & Cung Ma ní 1-DOF -> Bẹn/Đốt cuối -> Thân Cáp -> Móc/Dầm]` sát trước render (`<= 2.0 mm`) & duy trì lực căng sàn không làm sai lệch `cable.tensionT` (`DEMO-P4`); (2) `MainAnimationLoop.js` + `DemoDirector.js` (`hudOnly`) + `reconstruction_export.js` + `telemetry.js` + `step_engine.js` + `draw_update.js`: khóa `SafeLiftDemo.onFrame(SIM_STEP)` chạy trước `stepPhysicsEngine()`, tắt `rafStagger`/`new PCS()` thừa khi Demo chạy; (3) `SlingStaticDrawCache.js` (bỏ `allowDemoReuse` lag `140–180 mm`), `MechanicalBearingAndJitterGuard.js` (`slackHold >= 4` + `isSuspendedLoad`), `UnifiedShackleSync.js` (bỏ kẹp `beamHalfLimitX`), `XpbdFrameOrchestrator.js` (giữ `substeps = 16` khi Demo chạy); (4) `test/v96_demo_rigging_chain_coherence.test.js` (`3/3`), `e2e/v91` (`3/3` 9000f), `e2e/v93` (`53.4–60.0 FPS` @ 1080p) PASS 100%.
- **✅ V9.6 Chặng 1/3 — Gù Twistlock Phẳng Ngang Mặt Sàn Moóc (`0.0 mm`) & Nhún Đầm Nguyên Khối Cả Rơ-moóc + Đầu Kéo:** (1) `TrailerTwistlockInterlock.js` (`TWISTLOCK_HOUSING_SEAT_OFFSET_M = 0.000`), `TwistlockAlignmentSolver.js` (`resolveTrailerCargoSeatY`), `TransportPhysicsProfile.js`, `DemoTransportActions.js`: loại bỏ hoàn toàn 4 cục hộp đế đen nhô cao `+38 mm` & vòng phao; `FlushForgedTwistlockMesh.js` (`96L`) + `TrailerTwistlockVisuals.js` + `TrailerTwistlockPlacementHelper.js` dựng mặt bích thép đồng màu sàn (`0x334155`, `max.y = 0.000`) + hốc âm trong dầm + chỉ đầu nấm `+42 mm` nhô vào hốc Corner Casting, hàn cứng vào `Trailer_Chassis_Sprung` (`0.000 mm` tự nhún/trôi riêng); (2) `SuspensionBellowsAndLeafRig.js` (`CHASSIS_PRIORITY_RE`) + `RigidGroupStaticBatcher.js` (bảo toàn hậu tố phân vùng `_fw_mid/_cab_up/_low_r`): chặn lọt sàn/dầm sang `wheelsAxlesGroup`; (3) `CoupledFleetSuspensionCalibrator.js` (`54L`, thuần SI, `mmPerTonne = 1.18, dampingRatio = 0.78, reboundDampingRatio = 1.08`), `TransportRigBuilder.js` (`242L`), `TrailerLiveSupportSync.js`, `TransportMultibodyPhysics.js`, `UnifiedPhysicsRuntime.js`: nhún đầm nguyên khối rơ-moóc + hàng/ngáng (`12–28 mm`) đồng bộ mâm kéo Fifth-Wheel cầu sau đầu kéo (`10–20 mm`), toàn bộ bánh lốp bám cứng `Y = 0.000 m`; (4) `physics-contract-gate` `106/106`, `v84/v92/v94/v53/v60/v86b/v93/l2` (`38/38`), `97/97` Fleet-Pair, `e2e/v84` (`maxH=0mm, maxV=0mm`), `e2e/v86b` (`tractorRearMaxY=1.187m, rebound=0.0416m, sag=-0.0419m`), `architecture:gate` & `auto_check.ps1` PASS 100%.
- **✅ V9.5 Mặt Bãi Cầu Cảng Tự Nhiên, Sơn Vạch Chữ L, Zero-Jitter Ma Ní/Cáp & Cáp Cấn Gãy Khúc/Móp Cạnh 0mm Xuyên (4 Chặng):** (1) `NaturalQuaySurfaceMaps.js` + `PortQuayPbrGroundBuilder.js` + `TechGridFloor.js`: bê tông cảng nhám lì khô (`roughness = 0.90`, `metalness = 0.0`, vũng ẩm chỉ bật khi `rain > 0`), phá lặp world-XZ `18m + 47m`, khe `10–14mm` mảnh, nứt Voronoi thưa ~15%, vệt lốp cong & đồng bộ địa chất, lưới 3D `0.072`; xóa tấm nền xanh dưới hàng (`JobsiteSiteVisuals.js`), 4 vạch chữ L sơn phong hóa `+1.5 mm` (`CompassAndHomePadMarks.js`), đạo cụ biên `R = 26..58 m` `<= 4` `InstancedMesh` (`PortJobsitePerimeterProps.js`, `excludeFromGtao = true`); (2) `MechanicalBearingAndJitterGuard.js` + `ShackleHingeKinematicsSolver.js` + `UnifiedShackleSync.js` + `telemetry.js`: trễ 2 chiều `[T_release, T_engage]`, giảm chấn tới hạn 1-DOF ngủ cứng `< 0.004 rad/s`, $C^1$ Slack↔Taut, khung Bishop, ngủ vi mô `< 0.8 mm`, bỏ skip `perfLevel === 0` (`< 0.02°` @ 180f); (3) `ConvexEdgeCableDeflectionSolver.js` (thuần SI, 0 DOM/Three) + `CableAndGearBearingCrushSync.js` + `GearOnCargoSolidRestSolver.js`: giải cáp gãy khúc cấn cạnh OOG/hàng rắn, móp mép `p_edge > σ_y` & tựa ngáng/móc `0.0 mm` xuyên nóc OOG; (4) `test/v95` (3/3), `e2e/v95` 1080p (3 ảnh PNG), `131/131` Vitest (`699/699`), `auto_check.ps1`, `architecture:gate` & `build/check:dist` PASS.
- **✅ V9.4 60 FPS @ Native 1080p, Zero-Freeze Loading & Zero-GC Impact VFX (5 Chặng):** (1) `TacticalLoadingController.js` + `tactical_loading_overlay.css` (Full-Stage STS Lab/Boot + Compact Transition Bar `>120ms` debounce, `pointer-events: none !important`, animations GPU `transform/opacity`) & `AsyncTimeSlicedPrewarmer.js`; (2) `InteriorPolygonPrunerAndCuller.js` (gỡ đa giác nội thất khuất giữ nguyên `Box3` ngoài `0.000m`, bảo toàn `100% DoubleSide` Container ISO `frontSideShellCount === 0`, tắt bóng `<75mm`, LOD `<35mm >22m`) + `RigidGroupStaticBatcher.js` + `GlbShaderSignatureUnifier.js` (hợp nhất chữ ký PBR D3D11 + gộp lưới tĩnh theo lát cắt kết cấu & khử trùng lặp vật liệu); (3) `Native1080p60FpsBudgetHelper.js` (`DPR = 1.0` @ `1920x1080`, trần `<= 2.16 MP` HiDPI, `Anisotropy 16x/4x`, pacer `58 FPS`, Shadow Freeze `1.5 mm`, cache mipmap `PortQuayPbrGroundBuilder.js`); (4) `InstancedImpactSmokeAndSparksPool.js` + `VolumetricDustShaderMaterial.js` (<=2 draw calls `ImpactDustPlumePool` 256 FBM + `ImpactSparkStreamPool` 384 tia HDR Selective Bloom, nảy `e=0.45`, Zero-GC `BrokenCableWhipXPBD`/`TwoWayCableCoupler`/`DynamicRuptureHandler`/`UniversalSolidColliderSync`); (5) `test/v94_loading_pruner_batcher_and_vfx_pool.test.js`, `capture-v94-60fps-vfx-audit.mjs` (3 ảnh 1080p), `v93` Cinema Demo (`50.1–58.7 FPS`), `test:aaa` (`0` vi phạm / 15 luật), `test:perf:browser` (`avg 30.0 FPS` cảnh nặng 2 xe + đứt cáp trên Balanced CPU `1.70 GHz`, `0` timeout).
- **✅ V9.3 Studio Cinema Demo Overhaul (4 Chặng):** (1) `DemoSceneDnaScanner.js` (`201L`, thuần SI) quét 4 trục (`cargoDna`, `riggingDna`, `supportDna`, `physicsDramaDna`) + `LiveMechanicalAnchorResolver.js` đọc tọa độ thế giới thực của 15 loại điểm neo cơ khí (0 shot xe khi `yard_ground_only`, 0 shot Flipper khi không dùng STS); (2) `StudioSightlineAndOcclusionSolver.js` giải cự ly theo $R_{\text{anchor}}/\text{FOV}$ + quét 360° 12 cung × 2 cao độ × 5 tia `Raycaster` chống che khuất + ép lệch `>= 40°` & `StudioCameraRigMovements.js` với 7 chuyển động máy zero-alloc; (3) `StudioDirectorArchetypes.js` (6 phong cách Random chống lặp), `BeatSyncedShotSequencer.js` (cắt đúng phách mạnh `<= 25 ms`) + nút HUD `#btn-demo-cycle-archetype` và tối ưu `SlingStaticDrawCache` 2-slot + prewarm/GPU (`FPS 52.7–60.0` @ `1920x1080`, `v93` + `v86` + `v91` + `test:aaa` + `129/129` Vitest PASS 100%).
- **✅ V9.3 Hyper-Realistic Mass Chain, Inertial Hoist, Elastoplastic Impact & Chassis Shock (4 Chặng):** (1) `RealisticMassAndLoadChainPolicy.js` (thuần SI): sửa lỗi `maxGrossKg = undefined`, chuẩn hóa `tareT/maxGrossT` 35 mã ISO, 4 dải tải, khóa `CoG` trong `spec.int`, Ten-xơ rỗng vs đặc, hàng dự án theo thể tích×tỷ trọng, chuỗi tải dưới móc & ghép cặp `Realistic Ops` vs `Stress Test` (`StochasticScenarioEngine.js`, `RandomScenarioSandboxPanel.js`, `RiggingMassBreakdown.js`); (2) `AerodynamicDragAndHoistInertiaSolver.js` + `CascadeSnapAndSwingDynamics.js`: lực cản khí động học theo $A_{\text{proj}}(\mathbf{q},\hat{\mathbf{v}})$ (bảo toàn `L0.1` `-9.81 m/s²`), quán tính tời theo tải & xung rùng phanh khi nhả tay bấm (`!state.demoActive`), mô-men chúi & đứt cáp dây chuyền; (3) `PlasticImpactRestitutionModel.js` + `DirectionalImpactDentHelper.js`: nảy đàn-dẻo Thornton (`e <= 0.04` @ `30.48t` vs `>= 0.14` @ `12kg`), móp lưới 3D đúng hướng pháp tuyến, trầy sơn lộ thép, nghiền đà gỗ & phục hồi `< 0.0001 m` khi Reset; (4) `HeavyDropChassisShockSolver.js` + `FailureLabContrastPresets.js`: nhún bầu hơi 2 vùng (`6–10 mm` @ `2.25t` vs `45–70 mm` @ `30.48t`, cầu sau đầu kéo `15–30 mm`, `0.0 mm` lún gù), gối cao su bump-stop, móp sàn & cắt Kingpin `125 kN` + 3 preset đối chứng 1 chạm trong Failure Lab.
- **✅ V9.2 Master Overhaul 5 Chặng (Cơ khí Dưới Móc + Bánh Xe/Bầu Hơi + Tem ISO Hình Học Thật + Đồ Họa Bãi Cảng AAA `>= 40 FPS`):** (1) Kiểm duyệt tem ISO theo hình học thật (`IsoMarkingEligibilityPolicy.js` + `IsoBakedMarkingSanitizer.js`: 0 chữ Forklift trên `40/45ft`/công không lỗ càng, 0 xung đột `FOODSTUFFS × IMDG`); (2) Đồng bộ bánh đơn/đôi `1.050m` (`0.76–0.85m` sàn thấp/SPMT) & hệ treo bầu hơi/nhíp thật + nhún cầu sau đầu kéo (`0.0 mm` lún gù Twistlock); (3) Ma ní thép rèn 1-DOF (`<=2mm`), bẹn cáp `Teardrop Thimble` + ống bấm chì đuôi `2d`, dầm mặt bích 10 bu-lông + `Drop-Link`, móc cẩu lẫy khóa lò xo & khung đai bẹ chữ V cho `boat`; (4) Mặt bãi bê tông cảng PBR tấm `6m` + mưa ướt + hòa sương pixel-fade `>86m`, bóng Mặt trời `2048` khóa bước texel + GTAO + Selective Bloom `>=0.92`, khóa `DPR >= 1.0` + `Anisotropy 16x`, **`avg 45.9–47.4 FPS`**.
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