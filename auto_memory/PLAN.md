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
