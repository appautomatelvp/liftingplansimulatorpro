# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT
> **Xuất tự động:** 2026-12-16 22:55 | **Nhánh:** `feat/safelift3d-v9-2-aaa-mechanical-visual-realism` | **HEAD:** `e1c3243`

## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)
# SafeLift3D v9.2 — CHẶNG 3/3 `[LENH_DONG_DOI_AI_WEB]`: Mây Mượt FBM, Khử Rỗ Hạt/Bóng Ma GTAO & Khử Giật Spawn/Đổi Khối 3D

- **STATUS:** `COMPLETED` — Đã hoàn tất `[LENH_DONG_DOI_AI_WEB]` CHẶNG 3/3 trên nhánh `feat/safelift3d-v9-2-aaa-mechanical-visual-realism` (`LOCK_DIFF_FILES = 0`, `106/106` `calibrationHash` bất biến, `125/125` Vitest `679/679` PASS, `npm run test:aaa` 4/4 `0 violations`, `npm run test:perf:browser` `avg 45.9 FPS / p5 29.9 FPS`, `build + check:dist` PASS, 6 ảnh `1080p` verified).
- [x] **Chặng 1/3:** Gom cụm bánh xe bất khả tách rời trước khi cắt lưới, khử lỗi `Int16Array` quantized, giữ DoubleSide vỏ xe, bịt kín `0.0 mm` khớp cơ khí rigging, viết test hình học trên GLB thật.
- [x] **Chặng 2/3:** Hàn chết Twistlock vào `Trailer_Chassis_Sprung` (`<= 0.0005m` drift), đồng bộ nhún nguyên khối Container+Gù+Moóc, giảm chấn van kép (`zetaJ=0.36 / zetaR=1.00`), khử pogo, trễ 1 frame & tra cứu O(1).
- [x] **Chặng 3/3:** Mây `uCloudNoiseMap` trilinear mượt + IGN dither (`0` banding/vỡ hạt), sửa `initComposer` full physical pixel + `setSceneClipBox` + lọc clutter riêng trong `GTAOPass` + đồng bộ pha `ShadowMap ↔ GTAO` & ngưỡng rung 18cm + SMAA iGPU/dGPU + cache/prewarm chống giật khi spawn/đổi khối 3D.

## Lộ Trình Cuốn Chiếu 5 Chặng (Checkpointed Execution)

- [x] **Chặng 1 — Chuẩn hóa Tuyệt đối Tem Mác, Ký hiệu & Chữ trên 35 Mã Container ISO (46 `.glb`) theo Hình học Thật:**
  - `src/core/IsoMarkingEligibilityPolicy.js` (`< 210L`, thuần SI): Cổng lỗ càng xe nâng (`Forklift Pocket Gate`: cấm tuyệt đối trên `40/45ft`, Tank, Platform & mọi `.glb` không có hốc lỗ càng vật lý), cổng High-Cube (`ext.H >= 2.89 m`), luật IMDG × Tank (`22T8` chỉ Class 2, cấm `FOODSTUFFS × IMDG`), luật Reefer, Flat Rack/Platform (0 cửa sau lơ lửng, `CU. CAP. = —`), đọc thông số cửa sau & CSC 1:1 từ `IsoContainerCatalog`.
  - `src/graphics/IsoBakedMarkingSanitizer.js` (`< 190L`): Quét hình học dầm đáy `.glb` xác định `hasPhysicalForkliftPockets`, ẩn sạch mesh/decal nướng sẵn sai thực tế (`FORKLIFT` trên `40/45ft` hoặc HC sai chiều cao) ở cả `/app/` & `/academy/`.
  - Kiểm chứng & Commit Chặng 1: `test/v92_iso_markings_and_forklift_gate.test.js` + `auto_check.ps1`.

- [x] **Chặng 2 — Chuẩn hóa Bánh xe Đơn/Đôi Toàn Đội Xe & Hệ thống Treo Bầu hơi / Nhíp Thật (`0.0 mm` Lún Gù):**
  - `src/graphics/FleetWheelAndAxleStandardizer.js` (`< 230L`): Chuẩn hóa 18 Đầu kéo + 32 Rơ-moóc (bù ngược `uniformScale` trên cụm bánh xe đầu kéo giữ lốp tròn `1.000`, tiếp đất `Y = 0.000 m`, đường kính `~1.050 m` cho nhóm tiêu chuẩn và `0.76–0.85 m` đồng nhất cho nhóm sàn thấp/SPMT; lốp đơn cầu lái trước + lốp đôi có khe kép cầu sau/moóc).
  - `src/graphics/SuspensionBellowsAndLeafRig.js` (`< 235L`): Hàn cứng `TrailerTwistlockVisuals` vào `chassisSprungGroup` (`0.000 m` lún gù tương đối với bolster), tách sạch `chassisSprungGroup` vs `wheelsAxlesGroup`, dựng Bầu hơi cao su nén/phồng theo `Δy` + ống giảm chấn + nhíp lá (`SKELETON_20FT_2AXLE`), truyền phản lực Fifth-Wheel làm nhún cầu sau Đầu kéo (`-1.5..-3.0 cm`).
  - Kiểm chứng & Commit Chặng 2: `test/v92_fleet_wheels_and_true_suspension.test.js` + `e2e/v84_twistlock_visual_audit.spec.js` + `e2e/v86b_iso_truck_sts_suspension_audit.spec.js` + `auto_check.ps1`.

- [x] **Chặng 3 — Cơ Khí Thép Rèn Dưới Móc Cẩu (Ma Ní 1-DOF, Bẹn Cáp/Ống Bấm Chì, Dầm Mặt Bích Bu-lông & Khung Cẩu Tàu/Xuồng):**
  - `src/graphics/rigging/ForgedShackleAndPadeyeBuilder.js` (`< 230L`) & `src/rigging/ShackleHingeKinematicsSolver.js` (`< 190L`): Ma ní Bow/Dee tiết diện rèn + chốt bu-lông lục giác/đai ốc/chốt chẻ, tai cẩu có má gia cường + vảy hàn, khớp bản lề 1-DOF (`Pin-in-Padeye <= 2 mm`: rũ trọng lực khi `T = 0`, bật thẳng theo phương cáp khi `T > 0`).
  - `src/graphics/rigging/SlingTerminationAndRopeDetailBuilder.js` (`< 230L`): Bẹn cáp giọt nước `Teardrop Thimble` + ống bấm chì vát côn + đuôi cáp `2d` + vân xoắn 6 tao; Hammerlock + cóc rút xích; đai vải bọc da + chỉ may zig-zag; phân hóa hình thái chùng theo độ cứng uốn $EI$.
  - `src/graphics/rigging/ModularBeamAndMarineCradleBuilder.js` (`< 235L`) & `src/graphics/rigging/HookBlockLatchAndMasterLinkRig.js` (`< 210L`): Dầm Modular Spreader mặt bích bu-lông + gân gusset + End-Unit côn + Drop-Link lắc tự do; khung ngáng + 2 dải đai bẹ bản rộng đỡ bụng chữ V cho `boat`; Móc cẩu có lẫy khóa lò xo + puly quay theo `ΔhookY` + Master Link ngồi yên móc.
  - Kiểm chứng & Commit Chặng 3: `test/v92_mechanical_rigging_hardware_kinematics.test.js` + `auto_check.ps1`.

- [x] **Chặng 4 — Đại Tu Đồ Họa Game Giả Lập AAA (Chống Mất Nét 100%, Đổ Bóng 2 Tầng + GTAO, Mặt Bãi Cảng Bê Tông PBR & Bộ Điều Nhịp `>= 40 FPS`):**
  - `src/graphics/AaaFrameBudgetAndSharpnessGovernor.js` (`< 215L`): Mở hiệu ứng AAA mặc định trên cả iGPU & dGPU, khóa `DPR = clamp(devicePixelRatio, 1.0, 1.5)` (`0` tụt `< 1.0` trên trình duyệt thật), ép `anisotropy = min(16, maxAnisotropy)` toàn cảnh, hạ ngưỡng can thiệp sang `38 FPS` (trễ `2.5 s`, chỉ hạ buffer AO ngầm `0.5x`), giữ `IdleFrameGovernor` nghỉ khi tĩnh.
  - `src/graphics/TightFocusShadowAndGtaoRig.js` (`< 225L`): Hộp bóng Mặt trời `2048×2048` bám sát cụm thực thể hoạt động (`26–32 m`) kèm `texel snapping` chống rung răng cưa + tinh chỉnh GTAO/SSAO gầm xe/lốp đôi/ma ní/đà gỗ.
  - `src/graphics/PortQuayPbrGroundBuilder.js` (`< 235L`): Mặt bãi bê tông cảng PBR đúc tấm lớn (khe co giãn nhựa đường, vệt lốp, dầu loang nhẹ, vạch sơn vàng cẩu, vũng nước mưa phản chiếu khi `rain > 0`, lưới `fwidth <= 0.10` ở 3D), đẩy sương mù ra `> 80 m` xóa mù cam đục & Selective Bloom `threshold >= 0.92`.
  - Kiểm chứng & Commit Chặng 4: Unit/E2E kiểm tra DPR/Anisotropy/Shadow Texel-Snap/PBR Ground + `auto_check.ps1`.

- [x] **Chặng 5 — Nghiệm Thu Tổng Thể Vật Lý + Đồ Họa + Hiệu Năng `>= 40 FPS` & Xuất Bộ 6 Ảnh Audit `1920×1080`:**
  - `scripts/capture-v92-aaa-realism-audit.mjs` (`< 150L`) xuất đủ 6 ảnh `artifacts/v92_aaa_realism_audit/01..06_*.png`.
  - Chạy đủ các cổng chốt sổ: `npm run test:perf:browser` (`avg >= 40 FPS`, `DPR >= 1.0`), `npm run test:physics` (`106/106`, `46/46`, `55/55`, `97/97`, `p95 <= 4.0 ms`), `24/24` Chaos Fuzzer, bộ E2E (`v91`, `v871`, `v84`, `v86b`), `npm run test:aaa` (`0` vi phạm), `auto_verify.ps1`, `auto_log.ps1` & `npm run sync:gemini`.

---

## Tóm Tắt Mốc Liền Trước (`v9.1` — `checkpoint-v9.1-physics-truth-locked`)
- **SafeLift3D v9.1 (`34cd078` / `b29194d`):** Chuẩn hóa SSOT tỷ lệ ISO-Datum `106/106` Contracts (`calibrationHash`), `55/55` Pairwise L3.2 Rapier3D thật, `97/97` Fleet-Pair Static Audit, `24/24` Chaos Fuzzer PASS (`0/24` lệch tất định), triệt tiêu nổ xung lực Cinema Demo cáp mềm + dầm + Flat Rack OOG + 2 xe (`6/6` Demo E2E PASS, `avg 60.0 FPS / p5 59.5 FPS`).

*(Lịch sử kế hoạch các mốc `v8.0 → v8.6` lưu tại `auto_memory/archive/PLAN_ARCHIVE_V8.md`).*

---
## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)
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

## 2026-12-15 19:24 [feat] v8.2 Stage 2 (Pha 5C+5D): 19/24 Chaos Fuzzer PASS (up from 16/24), 13/14 Dual Probe U1=0mm, 36/36 test:physics PASS (6/6 L1 bridge, 0 coarse contracts), 4/4 test:aaa PASS, 0 LOCK & 0 Oracle diff
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 872d976
- File: TransportPhysicsProfile.js,TransportMultibodyPhysics.js,ProductionColliderBuilder.js,UnifiedOogAndBeamSync.js,UnifiedHandoverController.js,AaaSceneRealityWatchdog.js,FailureLabQuickPopover.js,bake_fleet_parts_helper.mjs,V82_DUAL_PROBE_DIAGNOSTIC.md
