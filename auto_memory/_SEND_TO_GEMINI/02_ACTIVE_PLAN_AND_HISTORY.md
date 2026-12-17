# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT
> **Xuất tự động:** 2026-12-17 19:49 | **Nhánh:** `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` | **HEAD:** `c4011d2`

## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)
# PLAN — SafeLift3D v9.9.3 (Triệt tiêu xuyên cáp Demo/OOG ở cả Tầng trên & Tầng dưới, Chắn bùn nhựa/cao su đen lì & Thép khung xe lì chuẩn PBR, Vành đai Côn 30m, Điều phối viên Áo phản quang & Chim biển Cảng)

STATUS: COMPLETED
BRANCH: feat/safelift3d-natural-quay-cable-bearing-zero-jitter

## Tổng quan 4 Chặng (Checkpointed Execution)
- [x] **Bước 1 (Triệt tiêu xuyên cáp Demo/chùng qua OOG & Kiện hàng):** Gỡ chặn `role === 'upper'` khỏi `CableAndGearBearingCrushSync.js`, `TwoWayCableCoupler.js`, `draw_update.js`; đồng bộ `deckH` giữa `ConvexEdgeCableDeflectionSolver.js` và `SlackSlingSolidDrapeGuard.js` + ưu tiên đẩy lên nóc OOG & né thân dầm khác; giữ `safeFloorY` trên nóc hàng ở `CableArcLengthGuard.js`; đồng bộ `DemoRiggingCoherenceSync.js`, `DemoSmoothTransitions.js` & `ChassisLandingDemoBridge.js`.
- [x] **Bước 2 (Chắn bùn đen lì & Thép kết cấu lì chuẩn trên toàn đội xe):** Tạo `src/graphics/FleetFenderAndSteelMaterialCalibrator.js` tách/hiệu chỉnh chắn bùn moóc & chắn bùn cầu sau đầu kéo thành cao su/nhựa đen lì, khử sọc kéo UV và mạ bóng giả trên khung thép/chân chống/sàn xe/mâm lốp; nối vào `SuspensionBellowsAndLeafRig.js`, `TrailerSuspensionVisualRig.js`, `TrailerFenderAndFlushBolsterAligner.js`, `TransportRigBuilder.js`.
- [x] **Bước 3 (Vành đai Côn An toàn 30m, 2 Điều phối viên & Môi trường Sống động):** Nâng cấp `PortJobsitePerimeterProps.js` dựng vành đai côn cảnh báo `R ≈ 29.5–30.6 m` cô lập vùng nâng; tạo `src/graphics/PortLivingEnvironmentAndBanksmenRig.js` thêm 2 Điều phối viên mặc áo phản quang đứng an toàn ngoài vành đai `>= 30 m`, đàn chim hải âu bay lượn, ống gió chỉ hướng gió và phao luồng; nối vào `graphics/index.js`, `WorldEnvironmentBuilder.js`, `MainAnimationLoop.js`.
- [x] **Bước 4 (Kiểm chứng Vitest, Ảnh Playwright 1080p & 6 Cổng Kit):** Thêm `test/v993_demo_cable_wrap_matte_fleet_and_30m_safety_zone.test.js` & `e2e/v993_demo_wrap_matte_fleet_and_living_port.spec.js`, soi trực tiếp 3 ảnh 1080p bằng `read_file`, chạy đủ `architecture:gate`, `ip_and_trademark_guard`, `npx vitest run` (`137/137` files, `726/726` tests), `npm run build`, `npm run check:dist`, Playwright E2E, `auto_done.ps1` + `npm run sync:gemini`.

---
## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)
## 2026-12-17 19:49 [feat] SafeLift3D v9.9.3: zero Demo upper-sling OOG penetration, matte black rubber fenders & satin structural steel fleet, 30m safety cone cordon with banksmen & coastal seagulls
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: c4011d2
- File: src/core/ConvexEdgeCableDeflectionSolver.js,src/rigging/DemoRiggingCoherenceSync.js,src/graphics/FleetFenderAndSteelMaterialCalibrator.js,src/graphics/PortJobsitePerimeterProps.js,src/graphics/PortLivingEnvironmentAndBanksmenRig.js

## 2026-12-17 18:51 [feat] v9.9.2: Can chinh do xa chan troi 420-1760m, nuoc cang 3 tang mau & tuong phan cau cang-bau troi chuan anh that
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 4129685
- File: SceneBootstrap.js,WorldEnvironmentBuilder.js,GroundHorizonFade.js,PortQuayPbrGroundBuilder.js,HorizonSkyDome.js,GtaAtmosphericSky.js,NaturalQuaySurfaceMaps.js,PortQuayWaterfrontRig.js,MaritimeWaterAndBollardHelper.js,EnvironmentManager.js,DemoTimeLapseSky.js,TechGridFloor.js

## 2026-12-17 18:34 [fix] Sửa 6 lỗi v9.9.1: mặt nước & chân trời hòa mượt + 19 cọc bích ULCV 20m, khử giật cáp Demo & mượt hóa tua sáng 60Hz, hạ khít 0.000m gù giữa Twin/Tandem STS và trả đúng trọng trường chúc đuôi moóc 3 trục khi kéo khóa gù
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: d4c91ef
- File: src/graphics/PortQuayWaterfrontRig.js,src/graphics/pbr/MaritimeWaterAndBollardHelper.js,src/graphics/GroundHorizonFade.js,src/rigging/DemoRiggingCoherenceSync.js,src/ui/demo/DemoTimeLapseSky.js,src/core/sts/StsTwinCargoSyncHelper.js,src/core/TransportPhysicsProfile.js,src/rigging/TransportMultibodyPhysics.js

## 2026-12-17 17:24 [fix] v9.9: Khắc phục 10 lỗi ma ní Spreader, dầm ngồi bạt/OOG, xích chùng 0mm xuyên, tem bồn ISO né vòng inox, đổ hạt trọng lực, moóc khít 0mm/chắn bùn/chrome UV1 & cầu cảng giật cấp mặt nước -2.35m
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: bdf4363
- File: src/rigging/DemoRiggingCoherenceSync.js,src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js,src/graphics/IsoTankDecalBayResolver.js,src/rigging/destruction/BulkOrganicFlowMesh.js,src/graphics/TrailerFenderAndFlushBolsterAligner.js,src/graphics/GlbShaderSignatureUnifier.js,src/graphics/PortQuayWaterfrontRig.js,test/v99_founder_10defects_rigging_fleet_waterfront.test.js,e2e/v99_founder_10defects_visual_proof.spec.js

## 2026-12-17 15:47 [fix] Triệt tiêu 10 lỗi thực tế v9.8: vặn ngáng H-Beam cắt lệch, ma ní 0° & rũ thẳng đứng, cáp chùng tỳ khối & wire võng U, cửa công hướng xuống móp hộp tại chỗ/kéo lên mới đổ & 0 đen cửa, Headblock OHF +2.438m/đèn LED tách Twin/Flipper êm/Tandem khớp 20-40-45ft, 0 đè tem + SAFELIFT3D.COM đồng bộ & 0 nháy nền trời
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 48bc9c6
- File: src/core/AsymmetricBeamRollEquilibrium.js,src/rigging/AsymmetricBeamCutTorqueSync.js,src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js,src/rigging/destruction/DoorClearanceAndCrushedSpillHelper.js,src/graphics/sts/TandemCompanionContainerHelper.js,src/graphics/DiegeticBrandPlacementHelper.js,src/graphics/SceneRenderer.js

## 2026-12-17 14:09 [fix] Sua triet de 7 loi co khi xich-ma ni, chan bun-mooc khit san, Lab & Faults, xich xuyen bat, tem ISO Tank va lashing Flat Rack
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 764cfd8
- File: src/rigging/*,src/graphics/*,src/core/CargoTarpAndBeamObstacleHelper.js,src/ui/*

## 2026-12-17 12:19 [feat] SafeLift3D v9.6 Chặng 3/3: Đạo diễn Demo 80-85% góc bao quát toàn cảnh đảo hướng 45-120°, tối đa 15-20% góc trung cận >=4.0m (cấm <3.5m), gộp lưới STS/Twistlock/Modular Beam giữ FPS >=50 và chốt xanh trọn bộ E2E + Physics + AAA
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 53a5a0e
- File: src/core/demo/StudioDirectorArchetypes.js,src/core/demo/DemoMasterEnvelopeSolver.js,src/ui/demo/studio/BeatSyncedShotSequencer.js,src/ui/demo/studio/StudioSightlineAndOcclusionSolver.js,src/ui/demo/studio/StudioCameraRigMovements.js,src/ui/demo/choreography/DemoBeatCinemaDirector.js,src/graphics/sts/StsSuiteLazyFactory.js,src/graphics/FlushForgedTwistlockMesh.js,src/graphics/rigging/ModularBeamAndMarineCradleBuilder.js,src/sim/rigging/draw_update.js,src/ui/TabVisualPolishV9.js

## 2026-12-17 11:00 [feat] SafeLift3D v9.6 Chặng 2/3: Khóa liền mạch 0.0mm chuỗi Tai cẩu - Ma ní - Bẹn/Mắt cáp - Thân cáp và triệt tiêu 100% giật nháy khi chạy Demo
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 1c61150
- File: src/rigging/DemoRiggingCoherenceSync.js,src/rigging/DemoRiggingCoherenceAudit.js,src/rigging/SlingStaticDrawCache.js,src/rigging/MechanicalBearingAndJitterGuard.js,src/rigging/ShackleHingeKinematicsSolver.js,src/rigging/UnifiedShackleSync.js,src/sim/physics/beams/XpbdFrameOrchestrator.js,src/sim/library/modules/MainAnimationLoop.js,src/sim/rigging/draw_update.js,src/sim/telemetry.js,src/sim/physics/step_engine.js,test/v96_demo_rigging_chain_coherence.test.js

## 2026-12-17 09:39 [feat] SafeLift3D v9.6 Chặng 1/3: Gù Twistlock âm phẳng mặt sàn moóc 0.0mm (xóa hộp đế đen +38mm) và nhún đầm nguyên khối Rơ-moóc + Container + Đầu kéo
- Nhánh: feat/safelift3d-natural-quay-cable-bearing-zero-jitter | Commit trước đó: 21a68f3
- File: src/core/TrailerTwistlockInterlock.js,src/core/TwistlockAlignmentSolver.js,src/core/TractorTrailerCoupler.js,src/core/TransportPhysicsProfile.js,src/core/CoupledFleetSuspensionCalibrator.js,src/graphics/FlushForgedTwistlockMesh.js,src/graphics/TrailerTwistlockVisuals.js,src/graphics/SuspensionBellowsAndLeafRig.js,src/graphics/RigidGroupStaticBatcher.js,src/graphics/TransportRigBuilder.js,src/rigging/TrailerLiveSupportSync.js,test/v92_fleet_wheels_and_true_suspension.test.js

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
