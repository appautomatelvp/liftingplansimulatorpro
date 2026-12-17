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

## 1B. HỒ SƠ TÀI KHOẢN TRIỂN KHAI (CLOUD TARGETS — CHỐNG ĐẨY NHẦM NICK)
> AI đối chiếu bảng này với máy bằng `./scripts/auto_cloud.ps1` TRƯỚC mọi lần push/deploy (Mục 7B). Để trống thì AI sẽ hỏi và điền giúp.

| Nền tảng | Tài khoản / Project ĐÚNG của dự án (điền vào đây) |
| :--- | :--- |
| GitHub (User / Email / Repo URL) | appautomatelvp / appautomate.lvp@gmail.com / https://github.com/appautomatelvp/liftingplansimulatorpro.git |
| Vercel (Account / Team / Project) | appautomatelvp-7563 / team_koxBm6NR0V5l4mKd72zroDwj / prj_8ZakUgX3ekEA6gvFZMnTn9BydMft |
| Cloudflare (Email / Account / Pages Project) | appautomate.lvp@gmail.com / safelift3d (nối GitHub, production branch `main`; xác minh qua API vì máy chưa cài wrangler) |
| Firebase (Email Google / Project ID) | safelift3d |
| Cloud khác (nếu có) |  |

---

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
- **Nhánh hiện tại:** `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (nền `v9.5` `bea9bdf`; **`[LOCK-01..06]` KHÓA CỨNG `LOCK_DIFF_FILES = 0`**).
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
