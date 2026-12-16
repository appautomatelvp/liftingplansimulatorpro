# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D v9.4 — 60 FPS @ 1080P, ZERO-FREEZE LOADING & ZERO-GC IMPACT VFX
STATUS: ACTIVE
BRANCH: `feat/safelift3d-60fps-1080p-loading-and-impact-vfx` (tách từ `5a03b1c`)
QUY TẮC: Khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa nhị phân `.glb`/`.obj`, mọi file code mới `<= 246` dòng có `// @purpose:`, `DPR >= 1.0`, `0%` thương hiệu hãng thứ 3.

---

## CHẶNG 1 — Màn hình Loading Công nghiệp & Tiền nạp Bất đồng bộ (`ZERO-FREEZE UX`)
- [x] Tạo `src/styles/tactical_loading_overlay.css` (`<= 170L`) & `src/ui/TacticalLoadingController.js` (`<= 205L`): Full-Stage Loader cho `/academy/` & `/app/` boot (animation GPU `transform`/`opacity`, 4 pha VI/EN, vòng tiến độ + thanh tuyến tính `%`) và Compact Transition Bar (`> 120ms` debounce, `180ms` fade-out, `pointer-events: none !important`).
- [x] Tạo `src/graphics/AsyncTimeSlicedPrewarmer.js` (`<= 190L`) nhường luồng theo rAF (có fallback 16ms cho mocked-rAF) + `compileAsync`/`compile`, xuất qua `src/graphics/index.js`.
- [x] Gắn hook mỏng vào `src/academy/academy_sts_lab.js`, `src/app/boot.js`, `src/graphics/TransportRigLoader.js`, `src/graphics/IsoContainerGlbLoader.js`, `src/ui/demo/choreography/DemoPrewarmAndAntiCull.js`.
- [x] Kiểm chứng Chặng 1 (`auto_check.ps1`, `architecture:gate`, `academy_2d_hub.test.js`, `v86_beat_cinema_demo_and_anticull.test.js`) & commit sạch.

## CHẶNG 2 — Cắt tỉa Đa giác Nội thất Khuất, `FrontSide` Chọn lọc, Static Batching & Micro-LOD
- [ ] Tạo `src/graphics/InteriorPolygonPrunerAndCuller.js` (`<= 225L`) & `src/graphics/RigidGroupStaticBatcher.js` (`<= 220L`).
- [ ] Gỡ tam giác nội thất lọt kín bên trong, khôi phục `THREE.FrontSide` trên khối kín, bảo toàn `100% DoubleSide` trên vỏ Container ISO (`frontSideShellCount === 0`), bảo toàn `Box3` ngoài `=== 0.000 m`, gộp lưới tĩnh cùng vật liệu (`unionVolume <= 1.28 * sum + 0.015`), loại trừ toàn bộ nút động học/biến dạng/gù Twistlock, tắt bóng `< 75 mm` & distance-cull `< 35 mm` khi `> 22 m`.
- [ ] Nối vào `TransportRigLoader.js`, `StsSuiteLazyFactory.js`, `VehicleCargoAssetLoader.js`, `SolidShellSealer.js`, `MainAnimationLoop.js`.
- [ ] Kiểm chứng Chặng 2 (`auto_check.ps1`, `architecture:gate`, `v58`, `v92_fleet`, `v77`) & commit sạch.

## CHẶNG 3 — Khóa Ngân sách 60 FPS @ Native 1080p, `0.5x` GTAO/Bloom, Shadow Freeze `1.5 mm` & Cache Quay Mipmap
- [ ] Tạo `src/graphics/Native1080p60FpsBudgetHelper.js` (`<= 205L`): giữ `DPR = 1.0` tại `1920x1080` & trần `<= 2.16 MP` trên HiDPI (`DPR >= 1.0`), `Anisotropy` `16x/4x`, `0.5x` GTAO/Bloom, pacer `58 FPS` (`avgFrameMs > 17.2ms`), Shadow Freeze lượng tử hóa `1.5 mm`.
- [ ] Nối hook mỏng vào `SceneRenderer.js` (`<= 6` dòng thêm), `ShadowFreezeAndGpuProfile.js`, và cache `CanvasTexture` mipmapped trong `PortQuayPbrGroundBuilder.js` (bảo toàn 100% contract test `v92_aaa_graphics_governor_shadows_and_quay.test.js`).
- [ ] Kiểm chứng Chặng 3 (`auto_check.ps1`, `architecture:gate`, `v92_aaa_graphics_governor_shadows_and_quay.test.js`, `performance_idle_and_ram.test.js`) & commit sạch.

## CHẶNG 4 — VFX Khói bụi & Tia lửa HDR Zero-GC (Tối đa 2 Draw Call Instanced)
- [ ] Tạo `src/graphics/vfx/InstancedImpactSmokeAndSparksPool.js` (`<= 235L`): `ImpactDustPlumePool` (256 hạt sprite-sheet 2x2 FBM) & `ImpactSparkStreamPool` (384 tia HDR Selective Bloom, `g = -9.81`, nảy `e = 0.45`), tự gắn `excludeFromGtao` & `noOcclusion`, tên khớp `SKIP_RX` (`Dust`/`Stream`).
- [ ] Nối vào `ImpactDestructionFX.js`, `StructuredDestructionCoordinator.js`, `SlingRuptureDebrisFx.js`, `SnapSparksAndForceFlow.js`, và loại bỏ cấp phát vòng lặp trong `BrokenCableWhipXPBD.js`.
- [ ] Kiểm chứng Chặng 4 (`auto_check.ps1`, `architecture:gate`, `v93_plastic_impact_denting_and_chassis_shock.test.js`, `structural_contact_fracture.test.js`) & commit sạch.

## CHẶNG 5 — Kiểm định 1080p FPS, VFX Proof & Khóa sổ v9.4
- [ ] Viết `test/v94_loading_pruner_batcher_and_vfx_pool.test.js` (`<= 215L`) & `scripts/capture-v94-60fps-vfx-audit.mjs` (`<= 165L`), chụp 3 ảnh `artifacts/v94_60fps_vfx_audit/`.
- [ ] Chạy tuần tự `npm run test:perf:browser` (`e2e/v82_heavy_scene_fps.spec.js`), `e2e/v93_studio_demo_cinematography_audit.spec.js`, `npm run test:aaa`.
- [ ] Cập nhật `STATE.md`, `CONTEXT.md`, `PLAN.md`, chạy `auto_check.ps1`, `architecture:gate`, `npx vitest run`, `npm run build && npm run check:dist`, `auto_done.ps1`, `npm run test:physics`, `npm run sync:gemini`.
