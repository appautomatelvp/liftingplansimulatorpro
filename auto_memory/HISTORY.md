# Nhật ký thay đổi (mới nhất Ở TRÊN CÙNG). Ghi bằng scripts/auto_log.ps1, không sửa tay.
<!-- LOG_START -->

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

## 2026-12-15 21:29 [fix] SafeLift3D v8.4: Zero-Offset Trailer Twistlock & Corner Casting Alignment (SSOT TwistlockAlignmentSolver, 100% static twistlock hide across 17 trailer GLBs, bolsterCenterWorld suspension fix & 6-combo 0.00mm 3D visual audit)
- Nhánh: feat/safelift3d-v8-4-twistlock-zero-offset | Commit trước đó: 21060ad
- File: TwistlockAlignmentSolver.js,TrailerTwistlockPlacementHelper.js,TractorTrailerCoupler.js,TrailerTwistlockVisuals.js,TransportRigBuilder.js,TrailerSuspensionVisualRig.js,TransportPhysicsProfile.js,TwistlockJointConstraintBuilder.js,TransportMultibodyPhysics.js,TransportScenarioPanel.js,v84_twistlock_17trailers_alignment.test.js,v84_twistlock_visual_audit.spec.js

## 2026-12-15 20:56 [feat] SafeLift3D v8.3: Realistic Chassis Landing (4-phase ground vs 7-phase skeleton trailer, 2-DOF inertia lag, Over-Travel Slack-Off, Landing Pin interlock, 2-stage suspension rebound, CHASSIS_BOLSTER_SIGHTLINE & 2 CC0 audio cues)
- Nhánh: feat/safelift3d-v8-3-realistic-chassis-landing | Commit trước đó: 86e7f00
- File: ChassisLandingProfile.js,TrailerSuspensionPhysics.js,TrailerSuspensionVisualRig.js,StsLandingPinAndSlackController.js,StsSpreaderSeating.js,StsHeadblockAndTwistlock.js,DemoShotGrammar.js,DemoMechanicalAudioCues.js,ChassisLandingDemoBridge.js,DemoStsAndParabolicRunner.js,DemoSmoothTransitions.js,TraitDrivenDemoRunner.js,DemoTransportActions.js,PortSopChoreographyCompiler.js,l2_chassis_landing_interaction.test.js

## 2026-12-15 20:26 [feat] Hoan tat SafeLift3D v8.2 Chang 3 (Production-Truth Bridge): diet #8/#19/#101/#107 (14/14 Dual Probe 0.0mm U1), sua Oracle U3 Loai B + Mutation Test 3/3, Benchmark canh nang Pha 5F (p95=3.29ms, 52.2 FPS Chromium), Ablation Pha 5G (-87L lop va chet), 2x24 Regression 21/24 (0/24 diff), Pairwise 30/55 ca chạy vật lý thật (25 ca hàng dự án mở rộng chưa có mô hình headless), Sealed Holdout 201..224 18/24 (0 sua code sau mo), test:physics 39/39, test:aaa 4/4, auto_verify 6/6 (109/109 Vitest), LOCK_DIFF=0
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 9f34e1e
- File: ProductionColliderBuilder.js,AaaUniversalPhysicsOracle.js,l4_oracle_u3_mutation.test.js,v82_heavy_scene_benchmark.mjs,v82_heavy_scene_fps.spec.js,v82_sealed_holdout_manifest.json,V82_ABLATION_REPORT.md,CHAOS_PHYSICS_AUDIT_V80.md,V82_INTEGRITY_AUDIT.md,physics_report.md

_(Các mục lịch sử cũ hơn được lưu đầy đủ nguyên vẹn tại auto_memory/HISTORY_ARCHIVE.md)_
