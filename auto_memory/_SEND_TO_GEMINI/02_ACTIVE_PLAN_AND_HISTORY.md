# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT
> **Xuất tự động:** 2026-12-16 14:27 | **Nhánh:** `feat/safelift3d-v9-0-tactical-ui` | **HEAD:** `7ad81d8`

## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)
# SafeLift3D v9.0 — Tactical Industrial UI, Physics/Perf Gate & Memory Hygiene

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL)` — Nhánh `feat/safelift3d-v9-0-tactical-ui` (trên nền `v8.8 / v8.9`), **`[LOCK-01..06]` KHÓA CỨNG (`V90_VS_V89_LOCK_DIFF = 0`)**:

## 1. Hạng mục Đã Hoàn Tất trên Nhánh `v9.0`
- [x] **UI/UX Pha 1 — Design System "Maritime Command & Steel" (`src/styles/tactical_ui_v9.css` `226L`):** Bảng màu Dark Command (`#0B111A`, `rgba(15,23,36,0.82)`, `blur(12px)`, Safety Amber `#F59E0B`, Radar Cyan `#38BDF8`) & Light Blueprint (`#EEF2F6`, `#D97706`, `#0284C7`), typography `tabular-nums`, WCAG AA `>= 4.5:1`.
- [x] **UI/UX Pha 2 — Tinh gọn 6 Tab, Popover & Dock (`src/styles/tactical_panels_v9.css` `148L`, `src/ui/TabVisualPolishV9.js` `151L`):** Sub-Card có khoảng thở, gom tinh chỉnh sâu (Tab 1/4/6) vào `<details>`, Popover kính mờ `max-width: 340px`, Top Bar/Dock LED `6px`, Telemetry HUD 3×2.
- [x] **UI/UX Pha 3 — Đồng bộ Trang Công Khai & Ánh sáng Giờ VN 1 chạm:** Đồng bộ token sang `landing.css`, `academy.css`, `academy_sts_lab.css`; hiện rõ nút `🌤️ Giờ VN & Đồ Họa` trên Top Bar / `VisualContrastPopover.js`; PASS `116/116` Vitest, `16/16` E2E, `test:aaa` (`0` vi phạm), 5 ảnh `artifacts/v90_ui_polish_audit/`.
- [x] **Physics/Perf Pha 0.1b — Cổng đo Hiệu năng & Guard báo cáo (`scripts/perf/*`, `scripts/run_physics_gate.mjs`, `scripts/run_perf_browser.mjs`):** Warm-up + trung vị `N=5` + `calib <= 1.3`, phân định `PASS / FAIL / INCONCLUSIVE`, giữ cứng ngưỡng `p95 <= 4.0 ms/frame` (đo thực `2.58 ms`), tách `npm run test:perf:browser`, chặn commit báo cáo `physics_report.md` cũ/FAIL.
- [x] **Physics/Perf Pha 0.2 — Đối chiếu Chaos Fuzzer HEAD, Bisect & Fleet-Pair Audit (`CHAOS_PHYSICS_AUDIT_V80.md` Mục 5–6, `0` chạm `src/`):** Đối chiếu HEAD `13/24` vs `FINAL_V82` `21/24` (`0/24` lệch tất định); bisect xác định 3 commit gây hồi quy (`17a54fb` v8.6B, `d4ab01f` v8.7.2, `5cb0a15` v8.9 xóa nhầm `bus.obj`); dựng Fleet-Pair Static Audit `142` cặp (`117/142` ĐỎ làm baseline trước khi sửa `src/`).
- [x] **Quy hoạch Dung lượng & Bộ nhớ `auto_memory/_SEND_TO_GEMINI/`:** Dọn `>14.7 GB` backup/artifact cũ (chỉ giữ 2 `.zip` mới nhất & artifact `v9.0` + JSON), gom báo cáo 1 lần vào `auto_memory/archive/`, nâng cấp `npm run sync:gemini` xuất đúng **5 file chuẩn không trùng lặp** cho Gemini Web (`0` chạm `src/`).

---

## 2. Tóm tắt 2 Mốc Liền Trước (`v8.9` & `v8.8`)
- **SafeLift3D v8.9 — Gỡ Tiêu chuẩn Trả phí & Chuẩn hóa Miễn trừ Giáo dục (`d42287b..3503d21`):**
  - Tạo từ điển nhãn tham khảo trung tính `src/core/NeutralStandardsLabels.js`, đổi tên `DnvFourPointLift.js → FourPointLiftReference.js`, gỡ 100% tham chiếu tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`, `FEM`, `BS`, `CIRIA`...) khỏi UI/code/PDF/SEO (khóa tự động bằng `test/ip_and_trademark_guard.test.js`), giữ nguyên tiêu chuẩn container hàng hải (`ISO 668 / 6346 / 1161 / 1496 / CSC / IMDG`) và thống nhất `EngineeringDisclaimer.js`.
- **SafeLift3D v8.8 — Full-Viewport Industrial UX, 6-Family STS Showcase & Painted-On 3D Stencil (`MERGED main`, tag `stable-v8.8-fullwidth-ux-stencil-story`, LIVE `safelift3d.com`):**
  - Giao diện tràn màn hình `max-width: none`, Phòng Lab 3D STS `calc(100vh - 110px)` (`>= 78%`), 6 ảnh `public/images/sts-thumbs/` mở nhanh ngay màn đầu `/academy/`, câu chuyện 14 năm khu vực cảng nước sâu Cái Mép (0% `CMIT`/`E-E-A-T`/PII), chữ sơn phun 3D trong suốt `BrandDecalHelper.js`.

*(Lịch sử kế hoạch chi tiết các mốc `v8.0 → v8.6` được lưu trữ tại `auto_memory/archive/PLAN_ARCHIVE_V8.md`).*

---
## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)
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

## 2026-12-15 18:59 [feat] v8.2 Stage 1 (Pha 5A+5B): 24/24 bit-exact browser determinism, ProductionColliderBuilder SSOT, 6 L1 production-bridge tests (4 PASS/2 RED), dual Collider-Mesh probe & tightened contract-gate (0 LOCK diff)
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 6012b7c
- File: ProductionColliderBuilder.js,V82DualMeasurementProbe.js,l1_production_bridge.test.js,v82_dual_probe_diagnostic.spec.js,V82_INTEGRITY_AUDIT.md,V82_DUAL_PROBE_DIAGNOSTIC.md

## 2026-12-15 18:37 [fix] v8.1 FINAL_V81 polish: sync pipe flange+cradle & baked ISO bottom colliders, align FlatRack deckTopLocalY, add deterministicStepMode & STS_Direct free-fall release (0 LOCK diff, 6/6 auto_verify, 4/4 test:aaa)
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: fab2141
- File: UniversalSolidColliderSync.js,UnifiedOogAndBeamSync.js,UnifiedPhysicsRuntime.js,CargoPhysicsProfileRegistry.js,MainAnimationLoop.js,FailureLabQuickPopover.js,v80_chaos_physics_fuzzer.spec.js

## 2026-12-15 18:19 [feat] SafeLift3D v8.1 Physics Truth & Self-Verifying Pipeline (Pha 0-4): 30/30 L0-L4, 106/106 SI Contracts, test:physics p95=2.91ms, replay CLI, new:physics-feature scaffold, 6/6 auto_verify PASS
- Nhánh: feat/safelift3d-v8-1-physics-truth | Commit trước đó: 15e5a21
- File: scripts/run_physics_gate.mjs,scripts/replay_physics_case.mjs,scripts/new_physics_feature.mjs,scripts/auto_verify.ps1,src/rigging/UniversalSolidColliderSync.js,STATE.md,package.json

## 2026-12-15 16:39 [feat] SafeLift3D v8.0 emergent single-truth physics, gravity-plane cables, multi-part crate destruction & anti-cheat Chaos Fuzzer
- Nhánh: feat/safelift3d-v8-0-emergent-physics-and-chaos-qa | Commit trước đó: 20f94a2
- File: AaaUniversalPhysicsOracle.js,UniversalSolidColliderSync.js,ConcaveGlbSubMeshSplitter.js,PhysicsAuthorityGuard.js,DestructibleCrateAssembler.js,SlackCatenaryArc.js,CableArcLengthGuard.js,v80_chaos_physics_fuzzer.spec.js

## 2026-12-15 11:38 [feat] v7.3B Structured AAA Destruction: 1:1 chain C-half-links, container door burst + gravity-draped broken stubs, wooden crate shatter revealing PBR pump/motor + floor shackles, 100% Reset
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 7ab746f
- File: src/rigging/destruction/*, src/rigging/BrokenCableWhipXPBD.js, src/rigging/DynamicRuptureHandler.js, src/rigging/UnifiedPhysicsRuntime.js, src/rigging/TwoWayCableCoupler.js, src/rigging/UnifiedCableSync.js, src/core/TractorTrailerCoupler.js, src/sim/physics/footprint_rig.js, e2e/v73b_structured_destruction.spec.js

## 2026-12-15 09:57 [fix] v7.3A: Hoan tat kiem toan 3D sub-mesh & triet tieu 100% loi nhom A/B/C (0/0/0), xanh test:aaa 4/4 & auto_verify 5/5 (0 cham LOCK)
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: 9ae44d0
- File: TransportCompatibilityMatrix.js,TractorTrailerCoupler.js,TransportRigBuilder.js,BrandDecalHelper.js,UnifiedShackleSync.js,UnifiedCableSync.js,BeamSeedingAndAttach.js,StsHeadblockAndTwistlock.js,ChainLinkInterlockMath.js,park_apply.js,GearAutoSizingAndOverstretch.js,TraitDrivenDemoRunner.js,TransportImpactDestruction.js,AaaSubMeshAndJointAuditor.js,aaa_reality_matrix_audit.spec.js

## 2026-12-15 08:43 [feat] v7.2.1 Intel Arc GPU + 4-worker parallel Playwright + Live Progress/ETA reporters + E2E cleanup & UI cluster fix (test:aaa 25.62s 4/4 PASS, 10 E2E 59.18s 30/30 PASS, 97 Vitest 83.32s)
- Nhánh: feat/safelift3d-v7-2-trait-driven-pro-port-demo-choreography | Commit trước đó: aa0cf80
- File: playwright.config.js,e2e/aaa_watchdog_helpers.js,e2e/aaa_visual_physics_watchdog.spec.js,scripts/vitest_progress_reporter.mjs,scripts/playwright_progress_reporter.mjs,scripts/auto_verify.ps1,src/ui/FiveTabFlowEnhancer.js,src/ui/SmartRiggingDockController.js,src/ui/RandomScenarioSandboxPanel.js,e2e/layout.spec.js,e2e/seo-and-platform.spec.js,e2e/saas-accessibility.spec.js,e2e/safelift3d_32_iso_library.spec.js,package.json,.gitignore
