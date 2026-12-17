# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT
> **Xuất tự động:** 2026-12-17 09:05 | **Nhánh:** `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` | **HEAD:** `801effe`

## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)
# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D v9.5 — MẶT BÃI CẦU CẢNG TỰ NHIÊN, SƠN VẠCH CHỮ L, DIỆT GIẬT NHÁY CÁP/MA NÍ & CÁP CẤN GÃY KHÚC / MÓP CẠNH 0MM XUYÊN
STATUS: COMPLETED
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (tách từ `09504f7`)
QUY TẮC: Khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa nhị phân `.glb`/`.obj`, `src/core/` thuần SI (0 DOM/Three.js), mọi file code mới `<= 245` dòng có `// @purpose:`, không nới ngưỡng kiểm định, `DPR >= 1.0`, `0%` thương hiệu hãng thứ 3.

---

## CHẶNG 1 — Mặt Bãi Bê Tông Cầu Cảng Tự Nhiên (0 Ô Bàn Cờ), Xóa Tấm Nền Tách Biệt Dưới Hàng, Sơn Vạch Chữ L & Hoạt Cảnh Công Trường
- [x] Tạo `src/graphics/pbr/NaturalQuaySurfaceMaps.js` (`<= 215L`): sinh map PBR bê tông cảng nhám lì khô (`roughness = 0.90`, `metalness = 0.0`, 0 phản chiếu xanh giả khi `rain = 0`), khe co giãn `10–14mm` tro sẫm tinh tế, vết nứt Voronoi/Perlin thưa (`~12–18%`), vệt lốp cong & cát đá mỏng, vũng ẩm chỉ bật khi `rain > 0`, shader world-XZ macro noise (`18m` + `47m` + `0.8m` grit) phá lặp UV hoàn toàn và đồng bộ địa chất nền (Bê tông / Nhựa đường / Đất cát-đá dăm).
- [x] Nâng cấp `src/graphics/PortQuayPbrGroundBuilder.js` (`<= 155L`) & `src/graphics/TechGridFloor.js` (`<= 220L`): nối `NaturalQuaySurfaceMaps`, lưới 3D `TECH_GRID_3D_REALISTIC_OPACITY = 0.072` siêu mảnh phai mượt theo khoảng cách (vẫn giữ `0.64` ở Light/2D CAD/Ruler).
- [x] Xóa bỏ hoàn toàn tấm nền xanh xám tách biệt dưới đáy kiện hàng trong `src/graphics/JobsiteSiteVisuals.js` trên nền phẳng; nâng cấp `src/sim/scene/CompassAndHomePadMarks.js` (`<= 225L`) thành 4 vạch chữ L vàng sơn phun phong hóa bám khít bê tông `+1.5 mm` (`polygonOffset`, matte `MeshStandardMaterial`).
- [x] Tạo `src/graphics/PortJobsitePerimeterProps.js` (`<= 220L`) và nối vào `src/sim/scene/WorldEnvironmentBuilder.js`: dựng cụm phân làn bê tông Jersey (sọc cảnh báo + vấu cẩu + cụm sỏi chân), bích neo tàu gang, bó vỉa mép bến, chồng gỗ kê dự phòng & cọc tiêu bằng `<= 4` `InstancedMesh` trong vành đai `R = 26..58 m` (tự ẩn ở `dark_studio` / `print_plan` / `2D Orthographic`).
- [x] Kiểm chứng Chặng 1 (`tech_grid_floor.test.js`, `v92_aaa_graphics_governor_shadows_and_quay.test.js`, `jobsite_lashing_follow_regression.test.js`, `auto_check.ps1`) & commit sạch.

## CHẶNG 2 — Diệt Tận Gốc Giật Nháy Ma Ní, Cáp & Mắt Xích (`TRUE BEARING & ZERO-JITTER`)
- [x] Tạo `src/rigging/MechanicalBearingAndJitterGuard.js` (`<= 220L`): vòng trễ lực căng 2 chiều (`T_engage > T_release`) + bộ tích phân góc bản lề 1-DOF giảm chấn tới hạn có ma sát chốt Coulomb & ngủ cứng `< 0.004 rad/s` khi `CLEARANCE = 0.00 m`; ổn định trục chốt Padeye khi tải thấp; nội suy liên tục Slack↔Taut vùng `chord/L0 ∈ [0.990, 1.003]`; Khung Vận chuyển Song song Bishop chống lật `180°` gần thẳng đứng & deadzone vi mô `< 0.8 mm`.
- [x] Nối vào `ShackleHingeKinematicsSolver.js`, `UnifiedShackleSync.js`, `CatenaryAndPolylineUtils.js`, `SlingPerfHelper.js`, `step_engine.js`, `draw_update.js` (giữ mọi file chuẩn `<= 245L`, giữ nguyên 100% test hồi quy v9.2).
- [x] Kiểm chứng Chặng 2 (`v92_mechanical_rigging_hardware_kinematics.test.js`, `auto_check.ps1`) & commit sạch.

## CHẶNG 3 — Giải Cáp Gãy Khúc Cấn Cạnh Khối Rắn (`src/core/` Thuần SI), Móp Cạnh Chịu Lực & Chặn Ngáng/Móc Xuyên Hàng `0.0 mm`
- [x] Tạo `src/core/ConvexEdgeCableDeflectionSolver.js` (`<= 235L`, thuần SI, 0 DOM/Three.js): thu thập đủ mọi vật cản rắn (`cargo_shell`, `cargo_oog` thùng OOG trên `42P3`, `beams`, `trucks/trailers`), giải điểm cấn mép ngoài $\mathbf{P}_{\text{kink}}$ đường trắc địa ngắn nhất cho mọi nhánh cáp (`upper`, `hanger`, `leg`, `extra`, slack/broken) với bảo toàn chiều dài dây và ma sát bám mép $\mu_s$.
- [x] Tạo `src/rigging/CableAndGearBearingCrushSync.js` (`<= 210L`) + tăng mật độ lưới `crateBody`/`polyHood`/`band` trong `containers_iso.js`: tính $\mathbf{F}_{\text{bearing}}$ và $p_{\text{edge}}$ (xét `CornerProtector`), kích hoạt móp mép cục bộ khi $p_{\text{edge}} > \sigma_y$ (`45 MPa` gỗ / `180 MPa` tôn) và neo khớp $\mathbf{P}_{\text{kink}}$ trong rãnh móp mà vẫn giữ `0.0 mm` xuyên; hỗ trợ móp do ngáng/móc/đầu cáp đứt quật trúng.
- [x] Tạo `src/rigging/GearOnCargoSolidRestSolver.js` (`<= 195L`) và nối vào `BeamSolidDepenetration.js`, `hoist_contacts.js`, `step_engine.js`, `draw_update.js`, `TwoWayCableCoupler.js`: chặn cứng `Modular_Spreader` / `H-Beam` / `HookBlock` / Ma ní không xuyên nóc thùng OOG / Container khi hạ sâu (`0.0 mm` xâm nhập, tựa thật trên nóc hàng, cáp trên chùng tự nhiên).
- [x] Kiểm chứng Chặng 3 (unit test OOG/kink/depenetration, `auto_check.ps1`) & commit sạch.

## CHẶNG 4 — Kiểm Định Định Lượng Kịch Bản Tham Chiếu, Ảnh 1080p & Chốt Toàn Bộ Cổng Hệ Thống
- [x] Tạo `test/v95_natural_quay_zero_jitter_and_edge_kink.test.js` (`<= 225L`) & `e2e/v95_quay_cable_kink_and_jitter_audit.spec.js` (`<= 225L` @ `1920x1080`), chụp ảnh chứng thực tại `artifacts/v95_natural_quay_and_kink_audit/`.
- [x] Chạy xanh 100%: `auto_check.ps1`, `npm run architecture:gate` (`LOCK_DIFF_FILES = 0`), `npx vitest run`, `npm run build && npm run check:dist`, `e2e/v95`, `npm run test:physics`, `npm run test:aaa`, `npm run test:perf:browser`.
- [x] Cập nhật `STATE.md`, `CONTEXT.md`, `PLAN.md`, commit sạch, chạy `auto_done.ps1` & `npm run sync:gemini`.

---
## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)
## 2026-12-17 08:58 [feat] SafeLift3D v9.5: Bãi bê tông tự nhiên + hoạt cảnh cảng, xóa tấm nền xanh, Zero-Jitter ma ní/cáp và giải thuần SI cáp cấn cạnh gãy khúc/móp mép 0mm xuyên
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 321f4bf
- File: src/core/ConvexEdgeCableDeflectionSolver.js,src/graphics/pbr/NaturalQuaySurfaceMaps.js,src/graphics/PortJobsitePerimeterProps.js,src/rigging/MechanicalBearingAndJitterGuard.js,src/rigging/CableAndGearBearingCrushSync.js,src/rigging/GearOnCargoSolidRestSolver.js,src/rigging/CableArcLengthGuard.js,src/rigging/UnifiedShackleSync.js,test/v95_natural_quay_zero_jitter_and_edge_kink.test.js,e2e/v95_quay_cable_kink_and_jitter_audit.spec.js

## 2026-12-17 07:13 [feat] Hoàn tất SafeLift3D v9.4: Tối ưu 60 FPS @ 1080p (cắt tỉa đa giác nội thất khuất, tiền biên dịch shader GLB/VFX D3D11, gộp lưới tĩnh & cache VBO đội xe bảo toàn subMeshLocalBoxes, pacer 1080p), màn hình Tactical Loading chống đơ và khói bụi FBM + tia lửa HDR Zero-GC
- Nhánh: feat/safelift3d-60fps-1080p-loading-and-impact-vfx | Commit trước đó: 3bb236e
- File: src/ui/TacticalLoadingController.js,src/graphics/InteriorPolygonPrunerAndCuller.js,src/graphics/RigidGroupStaticBatcher.js,src/graphics/GlbShaderSignatureUnifier.js,src/graphics/Native1080p60FpsBudgetHelper.js,src/graphics/vfx/InstancedImpactSmokeAndSparksPool.js,test/v94_loading_pruner_batcher_and_vfx_pool.test.js

## 2026-12-17 03:52 [feat] v9.3 Studio Cinema Demo: Dao dien 6 phong cach Random, DNA hien truong 4 truc, 360 Raycast chong che khuat & khop Beat <=25ms
- Nhánh: feat/safelift3d-v9-3-studio-cinema-demo-overhaul | Commit trước đó: 7a1fa70
- File: src/core/demo/DemoSceneDnaScanner.js,src/core/demo/StudioDirectorArchetypes.js,src/ui/demo/studio/LiveMechanicalAnchorResolver.js,src/ui/demo/studio/StudioSightlineAndOcclusionSolver.js,src/ui/demo/studio/StudioCameraRigMovements.js,src/ui/demo/studio/BeatSyncedShotSequencer.js,src/ui/demo/choreography/DemoBeatCinemaDirector.js,src/ui/demo/choreography/DemoPrewarmAndAntiCull.js,src/ui/demo/DemoDirector.js,src/ui/demo/DemoHudOverlay.js,src/rigging/SlingStaticDrawCache.js

## 2026-12-17 00:00 [feat] v9.3: Chuoi khoi luong thuc te, quan tinh toi/khi dong hoc, va cham bien dang deo & phan ung khung gam da vat the
- Nhánh: feat/safelift3d-v9-3-hyper-realistic-mass-impact-physics | Commit trước đó: 4dcacb8
- File: src/core/RealisticMassAndLoadChainPolicy.js,src/core/AerodynamicDragAndHoistInertiaSolver.js,src/core/PlasticImpactRestitutionModel.js,src/graphics/DirectionalImpactDentHelper.js,src/rigging/CascadeSnapAndSwingDynamics.js,src/rigging/HeavyDropChassisShockSolver.js,src/ui/FailureLabContrastPresets.js

## 2026-12-16 22:55 [feat] v9.2 Chang 3/3: May FBM trilinear muot 0 banding, loc clutter GTAO + dong bo pha Shadow<->GTAO + SMAA full physical DPR & cache/prewarm chong giat khi spawn/doi khoi 3D (45.9 FPS)
- Nhánh: feat/safelift3d-v9-2-aaa-mechanical-visual-realism | Commit trước đó: e1c3243
- File: src/graphics/SmoothSkyCloudGenerator.js,src/graphics/AssetSpawnPrewarmAndSpikeGuard.js,src/graphics/GtaAtmosphericSky.js,src/graphics/HorizonSkyDome.js,src/graphics/AaaFrameBudgetAndSharpnessGovernor.js,src/graphics/TightFocusShadowAndGtaoRig.js,src/graphics/ShadowFreezeAndGpuProfile.js,src/graphics/SceneRenderer.js

## 2026-12-16 22:20 [fix] Hàn cứng khóa gù Twistlock 0.000mm vào khung nhún moóc, đồng bộ nhún nguyên khối Container+Gù+Moóc trên giảm xóc van kép đầm chắc Chặng 2/3
- Nhánh: feat/safelift3d-v9-2-aaa-mechanical-visual-realism | Commit trước đó: 03c5f24
- File: src/core/TrailerSuspensionPhysics.js, src/core/PerTrailerContactForceSolver.js, src/graphics/TrailerTwistlockVisuals.js, src/graphics/TrailerSuspensionVisualRig.js, src/graphics/TransportRigBuilder.js, src/graphics/WheelAssemblyIslandExtractor.js, src/rigging/TrailerLiveSupportSync.js, src/rigging/TransportMultibodyPhysics.js, src/sim/physics/step_engine.js

## 2026-12-16 21:45 [fix] Sửa tách rời vành-lốp (gom đảo bánh xe nguyên khối & giải nén Int16 trước cắt lưới), kín vỏ DoubleSide và khít 0mm khớp cơ khí rigging Chặng 1/3
- Nhánh: feat/safelift3d-v9-2-aaa-mechanical-visual-realism | Commit trước đó: 54c80ea
- File: src/graphics/WheelAssemblyIslandExtractor.js, src/graphics/FleetWheelAndAxleStandardizer.js, src/graphics/TransportRigLoader.js, src/graphics/SuspensionBellowsAndLeafRig.js, src/graphics/ConcaveGlbSubMeshSplitter.js, src/graphics/rigging/*

## 2026-12-16 20:58 [feat] SafeLift3D v9.2 Master Overhaul (5 Chang): Chuan hoa tem ISO theo hinh hoc that (0 Forklift 40/45ft), banh xe don/doi 1.05m & he treo bau hoi/nhip that (0.0mm lun gu), ma ni thep ren 1-DOF <=2mm + ben cap Thimble/ong bam chi + dam mat bich Drop-Link + khung dai be boat, va bai cang be tong PBR + bong 2048 Texel-Snapped + Temporal GTAO >= 40 FPS (avg 46.8 FPS, p95 3.005ms, 125/125 Vitest, 24/24 Chaos Fuzzer, 6 anh 1080p)
- Nhánh: feat/safelift3d-v9-2-aaa-mechanical-visual-realism | Commit trước đó: aaf32cc
- File: src/core/IsoMarkingEligibilityPolicy.js, src/graphics/IsoBakedMarkingSanitizer.js, src/graphics/FleetWheelAndAxleStandardizer.js, src/graphics/SuspensionBellowsAndLeafRig.js, src/graphics/rigging/ForgedShackleAndPadeyeBuilder.js, src/rigging/ShackleHingeKinematicsSolver.js, src/graphics/rigging/SlingTerminationAndRopeDetailBuilder.js, src/graphics/rigging/ModularBeamAndMarineCradleBuilder.js, src/graphics/rigging/HookBlockLatchAndMasterLinkRig.js, src/graphics/AaaFrameBudgetAndSharpnessGovernor.js, src/graphics/TightFocusShadowAndGtaoRig.js, src/graphics/PortQuayPbrGroundBuilder.js, src/graphics/GroundHorizonFade.js, scripts/capture-v92-aaa-realism-audit.mjs

## 2026-12-16 18:46 [fix] SafeLift3D v9.1 Bước 4: Diệt nổ xung lực/đứt cáp sớm Cinema Demo cáp mềm + dầm ngáng + Flat Rack OOG + 2 xe, khóa 5 bất biến E2E & chốt báo cáo FPS trình duyệt
- Nhánh: feat/safelift3d-v9-1-iso-datum-physics | Commit trước đó: 771a343
- File: src/core/demo/FlexibleDemoMotionGuard.js, src/ui/demo/choreography/FlexibleRigDemoStabilizer.js, src/ui/demo/choreography/PhysicsDrivenDemoAdapter.js, src/ui/demo/DemoSmoothTransitions.js, src/ui/demo/DemoStsAndParabolicRunner.js, src/ui/demo/DemoTransportActions.js, src/ui/demo/DemoDirector.js, src/ui/demo/DemoSceneActions.js, src/rigging/StsUnifiedPhysicsAdapter.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/UnifiedCableSync.js, e2e/v91_flexible_oog_demo_stability.spec.js, test/v91_flexible_demo_motion_guard.test.js

## 2026-12-16 17:37 [feat] Khóa sổ nền vật lý SafeLift3D v9.1: nâng Pairwise L3.2 lên 55/55 ca Rapier3D thật, diệt dứt điểm 3 ca xuyên khối cuối (#3/#22, #5 42P0xOOG, #204 CONTAINER_TIPPER_40FT), đạt 24/24 Chaos Fuzzer PASS (0/24 lệch tất định) & 97/97 Fleet-Pair PASS
- Nhánh: feat/safelift3d-v9-1-iso-datum-physics | Commit trước đó: a0ff517
- File: src/core/ProjectCargoContractRigBuilder.js, src/core/PlatformOogSkidColliderHelper.js, src/core/ProductionColliderBuilder.js, src/rigging/UnifiedOogAndBeamSync.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/CargoPhysicsProfileRegistry.js, src/graphics/TrailerTipperRig.js, src/graphics/TransportRigBuilder.js, src/sim/session/prelift_reset.js, src/sim/telemetry.js, vite.config.js, STATE.md, auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md, test/physics_truth/l1_platform_42p0_oog_tilt.test.js, test/physics_truth/l3_covering_array_fuzz.test.js

## 2026-12-16 16:16 [feat] v9.1 ISO-Datum SSOT xuyen suot Baker-Contract-Runtime (calibrationHash 106/106), khoi phuc car (bus.obj), 100% PASS Fleet-Pair Static Audit (97/97 cap, 135/135 kich ban, 0mm xuyen, 0.7mm troi) & Chaos Fuzzer 21/24 (0/24 lech tat dinh)
- Nhánh: feat/safelift3d-v9-1-iso-datum-physics | Commit trước đó: 8d56a09
- File: src/core/IsoFleetScaleNormalizer.js, src/core/TransportCompatibilityMatrix.js, src/core/TransportPhysicsProfile.js, src/core/TransportColliderDimensionsHelper.js, src/graphics/TransportRigBuilder.js, src/graphics/ConcaveGlbSubMeshSplitter.js, src/graphics/VehicleCargoAssetLoader.js, src/sim/session/modules/CargoSwitchStateGuard.js, scripts/decode_glb_vertices_helper.mjs, scripts/bake_physics_colliders.mjs, scripts/physics-contract-gate.mjs

## 2026-12-16 14:25 [chore] Buoc 1: don 14.7GB backup/artifact cu, quy hoach auto_memory/archive & nang cap sync:gemini xuat goi 5 file _SEND_TO_GEMINI (0 cham src/)
- Nhánh: feat/safelift3d-v9-0-tactical-ui | Commit trước đó: 7ad81d8
- File: scripts/sync_claude_gemini_pack.ps1,package.json,STATE.md,auto_memory/CONTEXT.md,auto_memory/PLAN.md,auto_memory/SYSTEM_3D_SPECS_AND_LINKING_SPEC.md

## 2026-12-16 13:33 [docs] Pha 0.2: bisect (17a54fb v8.6B dau tien xau, d4ab01f v8.7.2 + 5cb0a15 v8.9 gop them), do kep collider/mesh, Fleet-Pair audit DO 117/142, FPS A/B khong thay hoi quy v9.0, sua 55/55
- Nhánh: feat/safelift3d-v9-0-tactical-ui | Commit trước đó: d9207ea
- File: test/physics_truth/helpers/fleet_pair_audit.js, test/physics_truth/l2_fleet_pair_static_audit_quick.test.js, test/chaos/*, auto_memory/CHAOS_PHYSICS_AUDIT_V80.md

## 2026-12-16 12:47 [feat] Pha 0.1b cong do hieu nang moi (warm-up, trung vi N=5, calib, PASS/FAIL/INCONCLUSIVE, test:perf:browser, guard bao cao) + Pha 0.2 buoc 1 fuzzer HEAD 13/24 vs FINAL_V82 21/24
- Nhánh: feat/safelift3d-v9-0-tactical-ui | Commit trước đó: cf62db8
- File: scripts/perf/*, scripts/run_physics_gate.mjs, scripts/run_perf_browser.mjs, scripts/lib/physics_report_commit_guard.ps1, test/perf_verdict.test.js, scripts/v90_fuzzer_compare.mjs

## 2026-12-16 09:12 [feat] SafeLift3D v8.8: Full-Viewport Edge-to-Edge UX, Instant 6-Family STS 3D Showcase, Human-First Cai Mep Story (0% CMIT/E-E-A-T/PII), Painted-On 3D Stencil & 5x 1920x1080 Audit
- Nhánh: feat/safelift3d-v8-8-fullwidth-ux-stencil-story | Commit trước đó: d4ab01f
- File: index.html, vi/index.html, academy/index.html, vi/cam-nang/index.html, gallery/index.html, vi/thu-vien-mau/index.html, src/seo/landing.css, src/academy/academy.css, src/academy/academy_sts_lab.css, src/academy/academy_sts_overview_cards.js, src/academy/academy_renderer.js, src/academy/academy_sts_lab.js, src/academy/academy_sts_lab_ui.js, src/seo/geo_structured_data.js, public/llms.txt, src/graphics/BrandDecalHelper.js, src/saas/viewport_watermark.js

## 2026-12-16 08:48 [fix] v8.7.2: ISO 1:1 fixed scale & uniform 1.05m circular wheels, live STS Flippers SOP (down->lock->up), visible Trailer A unlock before lift & 0 mid-air release on Trailer B
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 2fa587c
- File: IsoFleetScaleNormalizer.js, VehicleWheelNormalizer.js, ConcaveGlbSubMeshSplitter.js, StsDemoStateRunner.js, DemoCraneMotionProfile.js, StsTransformAuthority.js, hoist_contacts.js, step_engine.js, PerTrailerContactForceSolver.js, TrailerSuspensionVisualRig.js, v872_iso_scale_wheels_flippers_and_seat.test.js

## 2026-12-16 00:55 [feat] SafeLift3D v8.7.1 STS-Correct Demo Physics: Single Transform Authority (<=2 writers), Load-Centric Datum Driver, 17-state Guard-Driven STS FSM, fixed-step DEMO-P1..P6 & 8-combo pairwise E2E matrix (0 violations)
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 2029265
- File: src/rigging/StsTransformAuthority.js,src/core/demo/LoadCentricDatumDriver.js,src/core/demo/StsDemoStateMachine.js,src/ui/demo/choreography/StsDemoStateRunner.js,src/debug/AaaDemoPhysicsRules.js,test/v871_demo_physics_rules_and_fsm.test.js,e2e/v871_sts_demo_physics_matrix.spec.js

## 2026-12-15 23:39 [feat] v8.7: Beat-Grid 100BPM MP3 sync, Master Envelope NDC<=0.75 & Telephoto 26deg Single Camera Authority, Exclusive Show-One Overlay & 4-combo 12-shot 1080p audit
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 17a54fb
- File: DemoBeatGridSpec.js,DemoMasterEnvelopeSolver.js,DemoBeatCinemaDirector.js,DemoSmartOverlayScheduler.js,PortSopChoreographyCompiler.js,TraitDrivenDemoRunner.js,DemoDirector.js,DemoPrewarmAndAntiCull.js

## 2026-12-15 23:22 [fix] v8.6B: restore solid tractor rear & STS geometry, sync ISO 1161 8-lock Twin-Lift & GLB trailer pockets, activate live 3-DOF trailer suspension
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: e79b170
- File: ConcaveGlbSubMeshSplitter.js,hoist_contacts.js,StsSpreaderMeshBuilder.js,TwistlockAlignmentSolver.js,TransportCompatibilityMatrix.js,TrailerTwistlockVisuals.js,TrailerSuspensionVisualRig.js,TransportMultibodyPhysics.js,UnifiedPhysicsRuntime.js

## 2026-12-15 22:33 [feat] SafeLift3D v8.6 Zero-Lag Beat-Synced Adaptive Cinema Demo (60.3/60.4 FPS, DPR>=1.0, Anti-Cull, Show-Then-Hide TTL, Beat Frustum-Fit)
- Nhánh: feat/safelift3d-v8-6-beat-synced-cinema-demo | Commit trước đó: 9b486cf
- File: DemoPrewarmAndAntiCull.js, DemoSmartOverlayScheduler.js, DemoBeatCinemaDirector.js, DemoDirector.js, DemoCameraRig.js, DemoStsAndParabolicRunner.js, CableDynamicsXPBD.js, SlingStaticDrawCache.js, draw_update.js
