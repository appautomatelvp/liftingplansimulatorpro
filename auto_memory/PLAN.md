# KẾ HOẠCH TRIỂN KHAI `[LENH_DONG_DOI_AI_WEB]` CHẶNG 1/3 — GÙ TWISTLOCK PHẲNG NGANG MẶT SÀN MOÓC (`0.0 mm`) & NHÚN NHẸ NGUYÊN KHỐI CẢ RƠ-MOÓC + ĐẦU KÉO
STATUS: ACTIVE
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (từ `bea9bdf`, tiếp nối nền `v9.5`)
QUY TẮC: Khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa nhị phân `.glb`/`.obj` (`106/106 calibrationHash`), `src/core/` thuần SI (0 DOM/Three.js), mọi file mới/sửa `<= 250L` có `// @purpose:`, 0% thương hiệu hãng thứ 3.

---

## BƯỚC 1 — Chuẩn hóa Gù Twistlock Phẳng Ngang Mặt Sàn (`0.0 mm`) & Calibrator Thuần SI (`src/core/`)
- [ ] `src/core/TrailerTwistlockInterlock.js`: đặt `TWISTLOCK_HOUSING_SEAT_OFFSET_M = 0.000`.
- [ ] `src/core/TwistlockAlignmentSolver.js`: cập nhật `resolveTrailerCargoSeatY` ngồi khít 0.0mm lên mặt bolster/sàn GLB (`nodeBaseY === cargoBottomY === housingTopY`, chỉ đầu nấm `+42 mm` nhô lên).
- [ ] `src/core/TransportPhysicsProfile.js` & `src/ui/demo/DemoTransportActions.js`: đồng bộ `deckTopY = frameTopY = resolveTrailerCargoSeatY(tr, rawFrameY)` (loại bỏ 4 hộp đế collider `+38mm`).
- [ ] Tạo `src/core/CoupledFleetSuspensionCalibrator.js` (`<= 90L`, thuần SI): `COUPLED_FLEET_SUSPENSION_PROFILE` (`mmPerTonne = 1.22, dampingRatio = 0.78, reboundDampingRatio = 1.08`), `invertSuspensionHeaveToLoadT`, `computeCoupledTractorSquatSI` (`10–20 mm` cầu sau + `~26%` cầu trước).

## BƯỚC 2 — Thiết kế lại Mesh Gù Âm Phẳng Sàn & Khóa Cứng Hierarchy Nhún Nguyên Khối (`src/graphics/`, `src/rigging/`)
- [ ] Tạo `src/graphics/FlushForgedTwistlockMesh.js` (`<= 100L`): xóa bỏ cục hộp đen `+38 mm` & vòng phao; dựng mặt bích thép phẳng ngang `y = 0.000 m` cùng tông thép khung + ống dẫn âm + đầu nấm `+42 mm` + tay gạt khóa dưới gầm.
- [ ] Rút gọn `src/graphics/TrailerTwistlockVisuals.js` (`<= 200L`) & cập nhật `src/graphics/TrailerTwistlockPlacementHelper.js` (`cy` thay `cy + 0.038`), gắn chết `TwistlockMarkers_*` vào `Trailer_Chassis_Sprung`.
- [ ] `src/graphics/SuspensionBellowsAndLeafRig.js` (`<= 190L`): chặn mesh sàn/khung (`_deck_`, `bolster`, `chassis`, `fender`...) lọt sang `wheelsAxlesGroup`, và nối `computeCoupledTractorSquatSI` (kèm quy đổi `1/uScale` và độ lún cầu trước).
- [ ] `src/graphics/TrailerSuspensionVisualRig.js` & `src/graphics/TransportRigBuilder.js` (`<= 242L`): truyền `COUPLED_FLEET_SUSPENSION_PROFILE` và gắn `FifthWheelCouplingPlate` vào `tractorSusp.sprungGroup`.
- [ ] `src/rigging/TrailerLiveSupportSync.js`, `src/rigging/TransportMultibodyPhysics.js` & `src/rigging/UnifiedPhysicsRuntime.js`: cập nhật liên động `0` frame trễ với `cTfLive` và `syncSeatedCargoVisualWithLiveSuspension` để thùng container (+ ngáng STS khi tựa) cùng nhún đồng bộ 1 khối với sàn moóc & gù.

## BƯỚC 3 — Kiểm định Định lượng, E2E 1080p & Khép Vòng Đồng Đội
- [ ] Cập nhật `test/v84_twistlock_17trailers_alignment.test.js`, `test/v92_fleet_wheels_and_true_suspension.test.js`, `e2e/v84_twistlock_visual_audit.spec.js`.
- [ ] Chạy PASS 100%: bộ Vitest liên quan, `physics-contract-gate.mjs` (`106/106`), `l2_fleet_pair_static_audit_quick.test.js` (`97/97`), `e2e/v84_twistlock_visual_audit.spec.js`, `e2e/v86b_iso_truck_sts_suspension_audit.spec.js`.
- [ ] Cập nhật `STATE.md`, `CONTEXT.md`, `PLAN.md`, commit sạch, chạy `auto_done.ps1` (tự làm mới `0_HO_SO_DONG_DOI_AI_WEB.md`) & `npm run sync:gemini`.
