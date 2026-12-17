# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D v9.8 — SỬA TRIỆT ĐỂ 10 LỖI CƠ KHÍ, VẬT LÝ, STS/OHF/TANDEM, CỬA CÔNG, THƯƠNG HIỆU & NỀN TRỜI
STATUS: COMPLETED
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (từ HEAD `b4a5698`)
QUY TẮC: Giữ `npm run dev` (`http://localhost:5177/app/`), khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), 0 chạm `.glb`/`.obj` (`106/106 calibrationHash`), `src/core/` thuần SI (`0 DOM/Three.js`), mọi file tạo/sửa `<= 250L` (`// @purpose:` dòng 1), file legacy `> 300L` chỉ gắn hook mỏng `<= 8L`, chống gian lận test.

---

## PHA 1 — Backup & Kích Hoạt Kế Hoạch
- [x] Kiểm tra nhánh hiện tại & chạy `auto_backup.ps1 -FeatureName "v98-10-physics-sts-door-sky-branding-fixes"`.
- [x] Ghi kế hoạch `ACTIVE` vào `auto_memory/PLAN.md`.

## PHA 2 — Lỗi A, B, C, D: Vặn Ngáng Chữ H, Ma Ní 1-DOF, Xích Chùng Tì Vỏ 3D 0mm & Cáp Thép Chùng Võng Mượt
- [x] A: Tạo `src/core/AsymmetricBeamRollEquilibrium.js` & `src/rigging/AsymmetricBeamCutTorqueSync.js`, nối mỏng vào `UnifiedPhysicsRuntime.js`, `XpbdSubstepIntegrator.js`, `PretensionSolver.js` để H-Beam/Lifting Beam nghiêng vặn thật khi cắt 1–2 nhánh cáp bên hông (`~44°`).
- [x] B: Sửa `MechanicalBearingAndJitterGuard.js`, `DemoRiggingCoherenceSync.js`, `ChainNormalStabilityAndInterlock.js`, `ShackleHingeKinematicsSolver.js`, `MultiBeamMeshBuilder.js`, `UnifiedShackleSync.js`: ma ní thẳng tắp phương cáp chịu tải (`0°` trên `frame`/OOG) & rũ thẳng đứng `(0, -1, 0)` theo trọng lực khi rỗng/chùng.
- [x] C: Tạo `src/sim/rigging/pool/SlackSlingSolidDrapeGuard.js`, nối vào `CargoShellPushAndTopY.js`, `CargoWrapSolidAndRoof.js` & `draw_update.js`: chặn `0.0 mm` xích chùng xuyên cửa `22U6`, vách `22P1/42P1`, sàn+OOG `42P0/29P0` & góc OOG `42P3`.
- [x] D: Giữ chuẩn XPBD trong `CableDynamicsXPBD.js` & làm mượt đường dây chùng `wire` trong `draw_update.js` (`smoothSlingPolyline(rawPts, 3)`).

## PHA 3 — Lỗi E & I: Cửa Công Trọng Lực/Cản Đất Móp Ruột vs Kéo Lên Mới Đổ & Sửa Cửa Đen
- [x] E: Tạo `src/rigging/destruction/DoorClearanceAndCrushedSpillHelper.js`, cập nhật `ContainerDoorBurstPhysics.js`, `ContainerInteriorCargoSpill.js`, `ContainerInteriorSpillGeo.js` & `StructuredDestructionCoordinator.js`: kiểm cửa hướng xuống chịu lực hàng, giữ móp hộp trong ruột khi đất cản cửa (`0` hộp văng ngoài), chỉ đổ khi kéo lên/mở thông `>= 28°` & `gap >= 0.42m` (hoặc hạt xá `bulk_grain` rỉ khe).
- [x] I: Sửa `IsoBakedMarkingSanitizer.js`, `GlbShaderSignatureUnifier.js`, `ContainerPaintAndContrast.js`, `IsoContainerGlbLoader.js`, `IsoContainerCargoBuilder.js`: ẩn stencil cửa nướng trùng, `shadowSide = FrontSide` chống tự đổ bóng đen, `matrixAutoUpdate = true` cho cụm cửa.

## PHA 4 — Lỗi F & G: OHF Headblock, Tandem Khớp Cỡ + Container Thật, Flipper Thủy Lực & Tách Đèn LED STS
- [x] F: Sửa `StsLandingPinAndSlackController.js` & `MainAnimationLoop.js`: tính `baseY` động theo `suite.state.fleet` (`+2.438m` cho `ohf`) & bước `suite.step(dt)` mỗi frame.
- [x] G: Dời `Operator_LED_Signal_Bank` lên trụ riêng (`y = 1.32m`) trong `StsSpreaderRigBuilder.js`; bật `instant = structureChanged` khi đổi Flippers/Locks trong `StsSpreaderMeshBuilder.js`; sửa `StsSuiteSpecs.js` + tạo `src/graphics/sts/TandemCompanionContainerHelper.js` để Tandem khớp đúng `20ft/40ft/45ft` với container GLB sóng tôn thật cùng mặt đất.

## PHA 5 — Lỗi H & J: Khử Đè Tem, Thương Hiệu `safelift3d.com` Toàn Hệ Thống & Khử Nhấp Nháy Nền Trời
- [x] H: Chống đè AABB 2D mặt trước/hông & nâng `front_stencil` `-0.005m` (`polygonOffset = -4`) trong `SurfaceConformalDecal.js`; tạo `src/graphics/DiegeticBrandPlacementHelper.js`, cập nhật `BrandDecalHelper.js`, `viewport_watermark.js`, `ContainerMaritimeTagsHook.js`, `TransportRigBuilder.js`: đặt badge HUD thoáng mắt (`top: 52px; right: 16px`) & in `SAFELIFT3D.COM` tinh tế trên đủ 35 mã công ISO, thiết bị treo/OHF, hàng dự án & đội xe.
- [x] J: Khử tắt Composer đột ngột (`Native1080p60FpsBudgetHelper.js`, `SceneRenderer.js`), khóa nhảy clock khi chạy Demo (`EnvironmentManager.js`) & siết ngưỡng camera GTAO trong `TightFocusShadowAndGtaoRig.js` (`dpSq >= 1e-4 || dfSq >= 1e-7`) diệt bóng ma 30Hz trên nền trời.

## PHA 6 — Kiểm Chứng Đầy Đủ, Chụp & Soi Ảnh 1080p, Nghiệm Thu Toàn Hệ Thống
- [x] Viết `test/v98_founder_10defects_physics_sts_sky_branding.test.js` (`6/6 PASS`) & chạy PASS `architecture:gate`, `ip_and_trademark_guard` (`6/6`), `test:physics` (`106/106` & `46/46` & `55/55`, `p95 = 3.686 ms`), `npx vitest run` (`134 files / 714 tests`), `test:aaa` (`8/8 + 4/4, 0 violations`).
- [x] Viết & chạy `e2e/v98_founder_10defects_visual_proof.spec.js` (`1/1`), soi ảnh `artifacts/v98_visual_proof/01..08_*.png` qua `read_file` + chạy `v97` & `v84` E2E (`2/2`) + `npm run build` + `npm run check:dist`.
- [x] Hoàn tất bằng `auto_done.ps1` + `npm run sync:gemini` & báo cáo 3 dòng `[ĐÃ KIỂM THỬ THỰC TẾ]`.
