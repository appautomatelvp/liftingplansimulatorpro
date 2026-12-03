# KẾ HOẠCH NÂNG CẤP TỔNG THỂ VẬT LÝ SIÊU THỰC AAA CHO TOÀN BỘ 16 LOẠI HÀNG, RESIZE & CINEMA DEMO
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 Pha sau khi Founder duyệt "ĐỒNG Ý LÀM TIẾP" + mở khóa có kiểm soát 2 file `[LOCK-01]`: `RiggingMultibodyBridge.js` & `RiggingCompoundColliders.js`; `97/97` Vitest `559/559` test xanh, `architecture:gate`, `vite build`, `check:dist` và kiểm thử 3D trực tiếp 5/5 ca P0 trên trình duyệt đều PASS 100%).
> **Nhánh làm việc:** `feat/horizon-clouds`
> **Báo cáo kiểm toán gốc:** `HYPER_REALISM_16_CARGO_PHYSICS_AUDIT_AND_PLAN.md` (đã test trực tiếp toàn bộ 16/16 loại hàng + đổi kích thước L/W/H/Tải + 6 phiên Demo + kiểm toán mã nguồn vật lý).
> **Nguyên tắc bắt buộc:** Mọi file mới/sửa giữ `<= 250` dòng (`// @purpose:` dòng 1); giữ 100% Zero-Rebuild trong Demo; KHÔNG đụng `[LOCK-02..06]` (`standards/*`, `CraneLoadChartEngine`, `firestore.rules`, `manifest.js` & 6 shim, `firestoreSanitize.js`, `localDataStore.js`).

---

## PHA 1: HỒ SƠ HÌNH HỌC 16 LOẠI HÀNG & ĐỒNG BỘ RESIZE 100%
- [x] Tạo `src/rigging/CargoPhysicsProfileRegistry.js` (`<= 230` dòng): khai báo `trueTopY` (tính cả cổ bồn `vessel`, sứ `transformer`, cột radar `boat`, két tản nhiệt `wind_nacelle`, OOG `flatrack`/`platform`/`opentop`), `supportFootprints` đặt đà kê đúng bánh xích/lốp/giá đỡ, tách chân đế rời của `pipe` khỏi group nâng, tách toán học `pipe` khỏi `vessel`.
- [x] Sửa `src/sim/session/presets/DimensionsAndOogSteppersBinder.js` & `src/sim/gear/modules/CargoIsoAndOogActions.js`: sau mọi lần đổi `L/W/H/OOG/Mass`, đồng bộ `rebuildCargoAndRig(true)` + bám lại tai cẩu + `rebuildDunnageBlocks()` + `applyLockedPose()` + `syncHookToRigTaut()` + `SafeLiftUnifiedPhysics.reset()`.
- [x] Cập nhật `getScenarioKey` trong `src/rigging/UnifiedPhysicsRuntime.js` hash thêm `L, W, H, weight, cog, oogHasCargo, oogDims`.
- [x] Sửa `src/sim/cargo/shell_rebuild.js` (luôn bám lại tai cẩu lên bề mặt khung thép mới khi resize) & `src/sim/cargo/meshes/IndustrialCargoBuilder.js` (co giãn đúng 3 trục `L/H/W` cho normalized mesh như `car`).
- [x] Sửa `#num-Weight` bỏ `step=2` sang `step=1`, sửa nút `↺ Reset` và preset `20ft/40ft` giữ nguyên loại hàng hiện tại (không đá về `flatrack`), xử lý Z-fighting nóc `crate`.

## PHA 2: COLLIDER GHÉP 16 LOẠI HÀNG, CHỐNG XUYÊN NGÁNG & DIỆT HƯ HẠI GIẢ
- [x] *(Founder đã duyệt mở khóa `[LOCK-01]`)* Nâng cấp `src/core/physics-world/RiggingCompoundColliders.js`: collider ghép thật cho `flatrack20`/`platform*`/`opentop*` (có OOG), hình trụ thật cho `vessel`/`pipe`, khung hộp cho `isotank`, khối ghép phần nhô cho `transformer`/`boat`/`excavator`/`wind_nacelle`.
- [x] Sửa `src/sim/physics/footprint_rig.js` (`cargoShellTopRaw` dùng `trueTopY`), `src/sim/physics/beams/BeamSolidDepenetration.js` (lấy mẫu nhiều điểm dọc dầm + sửa bug `'hbeam'` -> `'lifting_beam'|'frame'`), `src/rigging/SolidCollisionGuard.js` (sửa đọc `axis` cho `basket` + tính OOG), sửa lỗi mất ngáng trên `platform` resized.
- [x] Sửa `src/rigging/PartContactDetector.js` & `src/sim/physics/step_engine.js`: cấm lực va đập tĩnh `v < 0.15 m/s` của dầm đang treo gây gãy giả chi tiết; tách đúng nguồn lực va sàn vs va dầm; bỏ gọi đúp `stepFrame()` 2 lần/khung hình; khử trùng log; sửa `↺ Gắn lại` reset `Hư Hại % → 0%`; đồng bộ cảnh báo `NGUY HIỂM` khi `% SWL > 100%` hoặc `Hư Hại > 25%`.

## PHA 3: VẬT LÝ NỀN DỐC KHỚP 100% RAPIER3D & CHỐNG LĂN LỘN NGƯỢC
- [x] *(Founder đã duyệt mở khóa `[LOCK-01]`)* Sửa `src/core/physics-world/RiggingMultibodyBridge.js:50` truyền `rotation: d.rotation` cho `dunnage_0..N`.
- [x] Sửa `src/rigging/SolidCollisionGuard.js:29-58`: đảo đúng dấu `-dir * Math.tan(rad)`, tính đúng theo `dunnageGroup.rotation.y` và chiếu từng đỉnh đáy.
- [x] Sửa `src/rigging/CargoShapeColliderFactory.js`: bỏ `isotank` khỏi nhóm hình trụ; sửa trục lăn dọc thân ống (chỉ lăn khi dốc ngang và không có chân kê, cấm lộn nhào đầu-đuôi).
- [x] Sửa `src/graphics/SmoothGroundSlope.js` (cập nhật nhãn góc dốc 3D live), `src/rigging/UnifiedEnvironmentSync.js:66` (`speedMs` -> `speedMps`), `src/rigging/UnifiedPhysicsRuntime.js` (tính `groundClearance` theo dốc/đà kê thực + bỏ cộng đúp mô-men CoG).

## PHA 4: QUẤN CÁP 3D CHỐNG XUYÊN VỎ & CCD CÁP ĐỨT TOÀN CẢNH
- [x] Sửa `src/sim/rigging/draw_update.js:347-352, 436-446` & `src/rigging/CableSurfaceWrapSolver.js`: bỏ dòng giật cáp móc đáy lên nóc hàng; bật quấn vỏ cho cả `unifiedTaut` và toàn bộ 16 loại hàng; sửa `applySlingPoolCapsuleSeparation` tách mọi cặp nhánh cáp.
- [x] Nâng cấp `src/rigging/DynamicRuptureHandler.js`, `src/rigging/TwoWayCableCoupler.js`, `src/rigging/RigidInertialDynamics.js`, `src/rigging/BrokenCableSegmentCCD.js`: đưa toàn bộ `cargo` (compound/cylinder đúng bán kính thật) + `oog_payload` + `beamBodyIds` + `dunnage_*` + nền dốc theo từng điểm `(p.x, p.z)` vào CCD cáp đứt & cáp chùng; diệt lỗi mẩu cáp đứt đông cứng dựng đứng trên Flat Rack Hồi 6.

## PHA 5: ĐỒNG BỘ TỜI THÍCH NGHI CHO DEMO & `NHẤC THỬ` + KHÔI PHỤC SẠCH `ESC`
- [x] Hoàn thiện `src/ui/demo/DemoSmoothTransitions.js` & `src/sim/session/prelift_reset.js`: tính chuẩn `tautHookY` cho mọi loại dầm kể cả `STS Direct`/`inline4`/`inline8`/`spatial8`; đồng bộ `Nhấc thử` nâng sạch ống 16m & kiện gỗ 10m; diệt lỗi `Tời` tự trôi sau `Hạ đất`; Hồi 3 Demo giữ `poseLock` trong lúc nghiêng dốc rồi mới kéo căng & nâng êm `>= 1.5m` (0 bung xích dưới); hỗ trợ cắt Hồi 5 cho `STS Direct`.
- [x] Sửa `src/ui/demo/DemoSceneActions.js`: sửa đọc `.enabled` của `SafeLiftStructuralDamage`; khi `Esc`/kết thúc khôi phục 100% gió/mưa/dốc/tời/cáp lành/0% hư hại mà giữ nguyên kiện hàng + kích thước của user; Hồi 6 hạ dốc về `0°` trước khi kéo nâng phục hồi.

## PHA 6: TELEMETRY CHUẨN, CAMERA `BÊN` & GOLDEN PHYSICS GATE 16 LOẠI HÀNG
- [x] Sửa HUD `Góc β` khi cáp chùng hiển thị `Chùng (—)` thay vì `90° (1.00)`; thước `Đỉnh` tính cả OOG; giới hạn kích thước nhãn 3D & CoG khi xem góc `Bên`.
- [x] Viết `test/all_16_cargos_hyper_realism.test.js` (`<= 250` dòng) khóa chặt 16/16 loại hàng (mặc định + resize), chạy toàn bộ `architecture:gate`, `vitest run`, `vite build`, `check:dist`, và kiểm thử trực quan trình duyệt trên các ca P0.
- [x] Cuối đợt: chạy `./scripts/auto_check.ps1`, `./scripts/auto_log.ps1`, cập nhật `STATE.md` + `auto_memory/CONTEXT.md` và commit sạch.
