# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D v9.7 — SỬA TRIỆT ĐỂ 7 LỖI CƠ KHÍ 3D, RƠ-MOÓC, BẠT NÓC, TEM BỒN, LASHING & MENU `LAB & FAULTS`
STATUS: COMPLETED
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (từ HEAD `97dd4f3`)
QUY TẮC: Giữ nguyên dev server `npm run dev` (`http://localhost:5177/app/`), khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa `.glb`/`.obj` (`106/106 calibrationHash`), `src/core/` thuần SI (`0 DOM/Three.js`), mọi file tạo/sửa `<= 250L` (`// @purpose:` dòng 1), file legacy `> 300L` chỉ gắn hook mỏng `<= 6L`, chống gian lận test.

---

## BƯỚC 0 — Backup & Khóa Mốc An Toàn
- [x] Kiểm tra nhánh hiện tại & kích hoạt `auto_backup.ps1 -FeatureName "v97-fix-7-visual-mechanical-defects"`.
- [x] Lập kế hoạch `ACTIVE` vào `auto_memory/PLAN.md`.

## BƯỚC 1 — Hạng mục 1: Khóa Liền Mạch `0.0 mm` Xích ↔ Đốt Đỏ ↔ Ma Ní ↔ Master Link, Đan Xích `0°/90°` & Diệt Đổi Chiều (Normal + Demo)
- [x] Tạo `src/rigging/ChainNormalStabilityAndInterlock.js` (`<= 175L`): `resolveStableChainEndNormal`, `resolveAttachedSlingSelfWeightPullN`, `resolveLiveHookMasterSeatWorld`.
- [x] Sửa `src/rigging/DemoRiggingCoherenceSync.js` (`<= 242L`): bỏ cổng `!state?.demoActive`, đồng bộ ma ní treo dưới dầm (`padUp = (0, -1, 0)`), dùng `sy = (tot / cnt) / 0.048`, `zEnd` ổn định thời gian, chạy mượt cả Normal lẫn Demo & nối mỏng `draw_update.js`, `step_engine.js`, `src/rigging/index.js`.

## BƯỚC 2 — Hạng mục 2 & 3: Chắn Bùn (`Fenders`) Ôm Ngoài Bánh Xe `0 mm` Cấn Lốp & Mặt Sàn/Bolster Rơ-moóc Khít Phẳng `0.0 mm` Đáy Container
- [x] Cập nhật `SPECIALIZED_TRAILER_TIRE_DIA_M` trong `src/graphics/FleetWheelAndAxleStandardizer.js` (`<= 246L`) cho `EXTENDABLE_COMBI_EU`, `GOOSENECK_40FT_HC`, `SKELETON_20FT_US_SLIDER`.
- [x] Tạo `src/graphics/TrailerFenderAndFlushBolsterAligner.js` (`<= 215L`): `conformVehicleFendersToTireEnvelope` + `alignTrailerBolsterTopFlushToCargoSeat`.
- [x] Rút gọn `src/graphics/FlushForgedTwistlockMesh.js` (`<= 115L`) bỏ trụ ống nhô cao; nối `TrailerSuspensionVisualRig.js` & `SuspensionBellowsAndLeafRig.js`.

## BƯỚC 3 — Hạng mục 4: Khôi Phục 5/5 Chức Năng Menu `🧪 Lab & Faults` (`#sl-lab-popover`)
- [x] Sửa `src/ui/FailureLabQuickPopover.js` (`<= 242L`) & `src/ui/ContextualControlConsolidator.js` (`<= 245L`): hỗ trợ `snap_one_leg`/`snap_max_load`, tự bật bối cảnh moóc khi bấm `jammed_corner_rr`, gọi trực tiếp sandbox, thông báo `#sim-status-text` & đánh thức `IdleFrameGovernor`.

## BƯỚC 4 — Hạng mục 5: Chặn `0.0 mm` Xích & Modular Spreader Đâm Xuyên Bạt Phồng Open-Top (`22U1/42U1`) & Nóc Container (`22B0`)
- [x] Tạo `src/core/CargoTarpAndBeamObstacleHelper.js` (`<= 145L`, thuần SI): `computeExactOpenTopTarpLocalY`, `pushOpenTopObstaclesSI`, `resolveBeamBottomHardwarePadM`.
- [x] Nối gọn vào `ConvexEdgeCableDeflectionSolver.js`, `CargoWrapSolidAndRoof.js`, `CargoShellLocalPushSpecials.js`, `GearOnCargoSolidRestSolver.js`, `BeamSolidDepenetration.js`.

## BƯỚC 5 — Hạng mục 6 & 7: Dán Sát Tem/Biển ISO Tank (`<= 2.5 mm`) & Bắt Đúng Dây Lashing Vào Hốc Đen Flat Rack
- [x] Sửa `SurfaceConformalDecal.js`, `CurvedSurfaceDecalHelper.js`, `ContainerMaritimeTagsHook.js` để tem chỏm cầu (`±X`) & thân trụ (`±Z`) ôm khít `Tank_Vessel`.
- [x] Tạo `src/rigging/FlatRackLashingPocketLocator.js` (`<= 185L`) & cập nhật `FlatRackLashingPhysics.js`, `containers_iso.js` móc dây chằng cam xiên 3D chuẩn tâm hốc đen `Base_Frame`.

## BƯỚC 6 — Kiểm Chứng Định Lượng, Chụp & Soi Ảnh 1080p, Nghiệm Thu Toàn Hệ Thống
- [x] Viết `test/v97_founder_7defects_mechanical_visual_fixes.test.js` (`<= 235L`) & chạy PASS `npm run architecture:gate`, `npx vitest run`, `npm run test:physics`, `npm run test:aaa`.
- [x] Viết & chạy `e2e/v97_founder_7defects_visual_proof.spec.js` (`<= 235L`), mở soi trực tiếp toàn bộ ảnh `artifacts/v97_visual_proof/01..07_*.png` bằng `read_file`.
- [x] Chạy thêm `e2e/v84_twistlock_visual_audit.spec.js` & `e2e/v91_flexible_oog_demo_stability.spec.js`, rồi chạy `auto_done.ps1` + `npm run sync:gemini`.
