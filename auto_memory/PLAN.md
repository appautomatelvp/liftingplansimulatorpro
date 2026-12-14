# SafeLift3D v7.1 — AAA Physics & 3D Visual Reality Watchdog (1920×1080) & Tinh Gọn Bộ Test Cũ

- **STATUS:** `DONE` (Hoàn tất 4/4 Pha v7.1; `npm run test:aaa` đã soi ra **5 lỗi 3D/vật lý thật** trên `v7.0` ghi nhận trung thực tại `auto_memory/AAA_DEFECT_REPORT.md` — xem Mục **"Kế Hoạch Đề Xuất Sửa 5 Lỗi Thật (v7.1.1)"** bên dưới để Founder duyệt).
- **Nhánh thực thi:** `feat/safelift3d-v7-1-aaa-watchdog-test-audit` (tách sạch từ v7.0 `4ec25fe`, đã chạy `./scripts/auto_backup.ps1`).
- **Quyền `[LOCK]`:** **0 chạm tuyệt đối `[LOCK-01..06]`** (`src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`).
- **Ràng buộc bất biến:**
  - `src/core/` thuần SI (`m, kg, s, N, rad`), **0 DOM, 0 Three.js**.
  - Mọi file mới hoặc sửa **`< 250` dòng** (mục tiêu `<= 235L`, tách helper gọn khi cần).
  - **0% thương hiệu bên thứ 3** (dọn sạch luôn các file test mang tên `Bromma`, `Stinis`, `ZPMC` sau khi bảo toàn bất biến sống). **0 PII**.
  - Màn hình E2E mục tiêu: duy nhất **Full HD `1920×1080`** (`--project=fhd-1080p`).
  - **Anti-Cheat Test Guard:** CẤM nới lỏng ngưỡng sai số, CẤM `.skip`/mock giả; phát hiện lỗi thật → chụp ảnh `1920×1080`, xuất `auto_memory/AAA_DEFECT_REPORT.md` và báo FAIL trung thực.

---

## Các bước thực thi (4 Pha MVP — mỗi file mới/sửa `< 240` dòng)

- [x] **Pha 1 — Đầu dò 3D Thời gian Thực (`AaaSceneRealityWatchdog` — 0% ảnh hưởng FPS thường):**
  - Tạo **`src/debug/AaaSceneRealityWatchdog.js` (`<= 235L`)** + helper thuần đánh giá 6 luật **`src/debug/AaaWatchdogRules.js` (`<= 235L`)** (để giữ mỗi file gọn `< 240L`, sạch kiến trúc):
    - Chỉ kích hoạt khi URL có `?aaa_probe=1` hoặc gọi `window.__SAFELIFT_AAA_WATCHDOG__.start()` (mặc định ngủ hoàn toàn, **0% overhead FPS**).
    - Mỗi 5 khung hình render, gọi `updateMatrixWorld(true)`, đọc `getWorldPosition`, `getWorldQuaternion`, và `Box3` thật của 6 nhóm mesh (`Cargo`, `STS Spreader / Beam`, `Cables / Shackles`, `Trailer A / B`, `Tractor A / B`, `Floor`).
    - Kiểm chứng đủ **6 Luật Bất Biến AAA**:
      1. `AAA-01 Zero-Gap Coupling`: STS `direct` đáy gù ↔ nóc container `<= 5 mm` & lệch góc `<= 1.5°`; ma ní/đầu cáp ↔ Pad-Eyes `<= 6 mm`; gù Moóc khóa ↔ Corner Casting `<= 5 mm`; Kingpin ↔ Fifth-Wheel `<= 25 mm` (trừ khi `KINGPIN_SHEARED`).
      2. `AAA-02 Zero Mesh Clipping & Floor Guard`: bánh xe/kiện hàng/dầm ngáng không chìm sàn `Y < -0.008 m`; không giao cắt hình học `> 5 mm` giữa STS↔Container, Ti Ben↔đáy Container, Đầu kéo↔gầm Moóc, Xe A↔Xe B, Cáp căng↔OOG.
      3. `AAA-03 Inextensible & Unilateral Cable Law`: cáp căng `0.995 * L0 <= L_mesh <= 1.02 * L0`; cáp chùng (`dist < 0.995 * L0`) có `T === 0` và tổng chiều dài cung polyline `∈ [0.98 * L0, 1.015 * L0]`.
      4. `AAA-04 Newtonian Equilibrium & No-Pop Rupture`: treo tĩnh sai số `<= 2.5%` so với `W_cargo + W_rigging`; cắt cáp ở cao độ `> 2 m` cấm nảy ngược (`vy <= 0.05 m/s`, `y <= y0 + 0.015 m`) và tăng tốc rơi/nghiêng trong `0.25 s`.
      5. `AAA-05 Multi-Body Causality`: nhấc khi còn `>= 1` gù moóc khóa → moóc phải nhấc/nghiêng + cảnh báo đỏ; đặt tải `>= 25t` lên Xe B → Xe B lún `4–10 cm`, Xe A đứng im `<= 1 mm`; mở gù STS `0°` rồi kéo tời → chỉ Ngáng STS trống bay lên, Container đứng im.
      6. `AAA-06 Zero-Teleport Continuity`: giữa 2 frame liên tiếp (ngoài Reset/Swap chủ động) `|Δpos| <= v_max * Δt + 0.03 m`, `|Δangle| <= 10°/frame`.
    - Xuất bản ghi vi phạm chuẩn: `{ ruleId, severity, scenario, actOrPhase, frameIndex, objectsInvolved, measuredValue, threshold, suspectedFiles[] }` + API `start()`, `stop()`, `setContext({ scenario, actOrPhase })`, `markExpectedJump()`, `getReport()`, `resetReport()`.
  - Gắn hook siêu mỏng (`<= 6` dòng) trong **`src/app/boot.js`** để tự khởi tạo Watchdog khi URL có `?aaa_probe=1` hoặc phơi bày `window.__SAFELIFT_AAA_WATCHDOG__`.

- [x] **Pha 2 — Bộ Đối Chiếu Cơ Học Giải Tích & Kiểm Toán `.glb` Thật (`test/aaa_mechanics_ground_truth.test.js` + nâng cấp `v70_*`):**
  - Tạo **`test/aaa_mechanics_ground_truth.test.js` (`<= 235L`)** chạy trực tiếp trên solver SI & Rapier3D WASM thật (0 mock):
    1. **Tam giác lực 2 & 4 nhánh (`α = 60°, 45°, 30°`):** Khớp giải tích `T = W / (n_eff * sin(α))` sai số `<= 1.5%`; kiểm chứng chia tải bất đối xứng 4 điểm theo độ cứng `EA + GJ` khi lệch dung sai chiều dài cáp.
    2. **Cân bằng mô-men CoG 3 trục (`Δx = +1.5 m, Δz = +0.4 m`, tải `25t`):** `ΣF = W`, `ΣMx = 0`, `ΣMz = 0` và đường thẳng đứng từ tâm móc đi qua đúng CoG khi nhấc tự do.
    3. **Chaos Cơ Khí Thực Địa (`autonomousSandboxMode`):**
       - Quên mở `4/4` gù moóc → đầu kéo chúi mũi `19°–35°`, đứt Kingpin đúng ngưỡng `125 kN`, rơi đập sàn.
       - Quên mở đúng `1/4` góc gù (`RR`) → container vặn nghiêng 3D + bênh góc moóc + cảnh báo đỏ.
       - Nâng đôi `Twin-20ft` lệch tải (`28t vs 2.3t`) → `StsForceChainEngine` cảnh báo lệch tải & hệ không nổ/xoay chong chóng.
       - Combo OOG trên Flat Rack `42P3` + dốc `5°` + bão `20 m/s` + mưa ướt giảm `μ` → kiểm chứng trượt Coulomb chặn vách không xuyên.
    4. **Kiểm toán hình học thật 46 `.glb` Container ISO & 142 cặp Đầu kéo–Rơ-moóc** + bảo toàn bất biến Tipper `0°↔45°` / Clear Deck / STS Pad-Eye từ các file cũ sắp tinh gọn.
  - Nâng cấp **`test/v70_aaa_autonomous_multibody_and_random_seeds.test.js` (`<= 235L`)**: bổ sung kiểm tra bảo toàn năng lượng, không nhảy cóc (`Zero-Teleport`), và chặn vận tốc phi vật lý (`|v| < 25 m/s`) trên toàn bộ 50 Seed.

- [x] **Pha 3 — E2E Watchdog Chromium `1920×1080` & Tự Sinh Báo Cáo Lỗi (`AAA_DEFECT_REPORT.md`):**
  - Tạo **`scripts/aaa_defect_reporter.mjs` (`<= 190L`)**: nhận danh sách vi phạm + đường dẫn ảnh chụp `test-results/aaa_defects/<ruleId>_<frame>.png`, xuất bảng chi tiết ra **`auto_memory/AAA_DEFECT_REPORT.md`** (Ảnh + Luật vi phạm + Tọa độ/Độ lệch thực tế + File nghi phạm + Đề xuất từng bước sửa lỗi cụ thể).
  - Tạo **`e2e/aaa_visual_physics_watchdog.spec.js` (`<= 235L`)** chạy độc quyền ở `1920×1080` (`/app/?aaa_probe=1`) qua 4 kịch bản thực chiến:
    1. **Full 8-Act Cinema Demo** (Bãi trống & Xe A ↔ Xe B): `HỒI 1 → HỒI 8`, kiểm 0 vi phạm 6 Luật AAA + toàn bộ nút `HỒI 1..8` gọn trong `1920×1080`.
    2. **6-DOF Autonomous Sandbox + 5 Seed khó** từ `StochasticScenarioEngine` (kẹt 1 gù, lệch CoG ẩn, gió bão).
    3. **Dirty User Workflows:** Đổi nóng `Hook ↔ STS Direct ↔ STS OHF ↔ STS Cable` khi đang treo; bật/tắt lẻ gù `FL/FR/RL/RR`; nâng Ti Ben `CONTAINER_TIPPER_40FT` `0° → 45°`; cắt cáp gây va đập → bấm **Reset** kiểm chữa lành 100%.
    4. **Thoát Demo đột ngột (`Esc`) ở Hồi 4 & Hồi 6:** Xác minh khôi phục 100% trạng thái trước Demo.
    - Nếu có BẤT KỲ vi phạm nào: chụp ảnh `1920×1080`, ghi `auto_memory/AAA_DEFECT_REPORT.md` và **FAIL** trung thực.
  - Thêm script **`"test:aaa"`** trong **`package.json`**: chạy `vitest run test/aaa_mechanics_ground_truth.test.js test/v70_aaa_autonomous_multibody_and_random_seeds.test.js` + `playwright test e2e/aaa_visual_physics_watchdog.spec.js --project=fhd-1080p --reporter=list`.

- [x] **Pha 4 — Dọn Dẹp & Tinh Gọn 28 File Test Cũ Trùng Lặp (Cần `"ĐỒNG Ý"` của Founder) + Nghiệm Thu Trung Thực:**
  - **CẤM XÓA** toàn bộ test thuộc `[LOCKED]` (`seo_mini_tools.test.js`...), bảo mật, SaaS/Firestore, IP/Trademark, Kiến trúc, Kit, tiêu chuẩn lõi (`engineering`, `standards_compliance_engine`, `dnv_four_point_lift`, `golden_physics_invariants`, `v52..v54`, `v58..v70`, `unified_multibody_physics`, `unreal_physics_chaos_suite`, `physics_master_blueprint`...).
  - **Danh sách 28 file test cũ đề xuất xóa sau khi bảo toàn 100% bất biến sống (giảm `123 → 96` file Vitest, kèm `aaa_mechanics_ground_truth.test.js`):**
    - *Nhóm A — 3 file STS mang tên thương hiệu bên thứ 3 đã xóa code ở v5.8:*
      1. `test/sts_ram_bromma_precision.test.js`
      2. `test/sts_stinis_and_shackle_sync.test.js`
      3. `test/sts_zero_clipping_and_realism.test.js`
    - *Nhóm B — 3 file STS vá lẻ cũ trùng trọn với `v58/v59/v61` + `aaa_mechanics_ground_truth`:*
      4. `test/sts_basket_bridle_realism.test.js`
      5. `test/sts_limits_atmosphere_perf.test.js`
      6. `test/sts_twin_cable_flare.test.js`
    - *Nhóm C — 5 file mốc trung gian `v50/v51/v55/v56/v57` chứa tham chiếu component đã xóa (`TankPlacardRack`, `StsFleetCadLoader`, 3 file STS v5.7) và đã được thay thế trọn bởi `v53/v54/v58/v59/v60/v62` + `aaa_mechanics_ground_truth`:*
      7. `test/v50_fleet_decals_twistlock.test.js`
      8. `test/v51_twistlock_conformal_tractor_physics.test.js`
      9. `test/v55_visual_polish_and_demo_overhaul.test.js`
      10. `test/v56_twistlock_align_tank_sts_and_cinematic_demo.test.js`
      11. `test/v57_sts_dual_zero_clip_and_fulltrack_demo.test.js`
    - *Nhóm D — 6 file test cáp/rơi vá lẻ Dec 1–3 trùng lặp trực tiếp với `physics_master_blueprint`, `golden_physics_invariants`, `rupture_no_pop_and_beam_twist`, `cable_dynamics_xpbd`, `aaa_mechanics_ground_truth`:*
      12. `test/arc_length_invariance.test.js`
      13. `test/cable_morphology_and_deformation.test.js`
      14. `test/inextensible_cable_and_reset.test.js`
      15. `test/inextensible_cable_lift.test.js`
      16. `test/taut_cable_and_pendulum_drop.test.js`
      17. `test/smooth_hoist_lower_realism.test.js`
    - *Nhóm E — 6 file test va chạm/cứng vá lẻ Dec 1–3 trùng lặp với `unified_multibody_physics`, `unreal_physics_chaos_suite`, `golden_physics_invariants`, `aaa_mechanics_ground_truth`:*
      18. `test/solid_collision_and_settling.test.js`
      19. `test/solid_collision_and_sliding.test.js`
      20. `test/solid_stacking_and_gravity.test.js`
      21. `test/compound_collider_zero_penetration.test.js`
      22. `test/unified_physics_realism_audit.test.js`
      23. `test/rigging_realism_sts_contact.test.js`
    - *Nhóm F — 5 file vá lẻ Dec 1–3 trùng lắp giao diện/cảnh báo/hiệu năng cũ:*
      24. `test/rigging_alarms_and_tolerances.test.js`
      25. `test/hyper_realistic_physics_pbr.test.js`
      26. `test/all_16_cargos_hyper_realism.test.js`
      27. `test/v2_ux_dunnage_ruler_regression.test.js`
      28. `test/optimize_horizon_cargo_perf.test.js`
  - **Chạy nghiệm thu trung thực:**
    - Chạy **`npm run test:aaa`** soi trực tiếp trên `v7.0`. Nếu phát hiện lỗi 3D/vật lý thật → xuất nguyên trạng `auto_memory/AAA_DEFECT_REPORT.md` + ảnh `1920×1080` và đề xuất kế hoạch sửa lỗi cho Founder duyệt (tuyệt đối không sửa test cho xanh giả).
    - Chạy `./scripts/auto_verify.ps1`, `./scripts/auto_log.ps1`, `./scripts/auto_map.ps1`, `./scripts/auto_handoff.ps1`.

## Kế Hoạch Đề Xuất Sửa 5 Lỗi Thật Phát Hiện Bởi `npm run test:aaa` (Chờ Founder duyệt → v7.1.1)
> Nguồn sự thật: `auto_memory/AAA_DEFECT_REPORT.md` + ảnh chụp thực `1920×1080` trong `test-results/aaa_defects/`. **0% nới lỏng test!**

1. **Lỗi 1 (`AAA_02_ZERO_CLIPPING` — `Cargo ↔ Floor: minY = -25.5 mm`):**
   - *Hiện tượng:* Container ISO `42G1` chìm `-25.5 mm` dưới mặt sàn `Y = 0` ngay từ khi tải trang, trên cả 5 Seed Sandbox (`3, 7, 17, 29, 42`) và Demo.
   - *Nguyên nhân nghi phạm & Hướng sửa:* Kiểm tra độ lệch tâm dọc `-H/2` giữa `cargoRootGroup` (`src/sim/cargo/shell_rebuild.js` / `IsoContainerCargoBuilder.js`) với `Box3.min.y` thực tế của `.glb` container v8 (có thể phần gờ đáy/gù góc hoặc đệm dưới đẩy `minY` xuống `-25.5 mm`), chuẩn hóa `minY === 0.000 m` khi `groundClearance === 0`.
2. **Lỗi 2 (`AAA_02_ZERO_CLIPPING` — `Trailer_A ↔ Floor: minY = -45.1 mm`):**
   - *Hiện tượng:* Sau khi nghiêng Ti Ben `CONTAINER_TIPPER_40FT` `0° → 45°` rồi bấm Reset về `0°`, Rơ-moóc A chìm `-45.1 mm` dưới sàn.
   - *Nguyên nhân nghi phạm & Hướng sửa:* Kiểm tra `src/graphics/TrailerTipperRig.js` & `src/graphics/TransportRigBuilder.js` (vị trí `TipperSubframePivot` hoặc bánh xe/chân chống khi reset trạng thái ti ben và hệ treo nhún).
3. **Lỗi 3 (`AAA_03_CABLE_LAW` — Giãn cáp `5.0× – 8.86× L0` tại Demo Hồi 4):**
   - *Hiện tượng:* Ở Demo Hồi 4 (STS chuyển sang 4 cáp Pad-Eye kéo lệch CoG), 4 cáp bị kéo dài `10.69 m – 18.88 m` trong khi `L0 = 2.130 m`.
   - *Nguyên nhân nghi phạm & Hướng sửa:* Khi `DemoStsAndParabolicRunner.js` / `StsAttachAndSizeActions.js` chuyển `stsAttachMode` sang `cable` ở Hồi 4, bắt buộc tái tính lại `L0` chuẩn và đồng bộ tọa độ neo móc/ngáng trước khi vẽ dây trong `src/sim/rigging/draw_update.js`.
4. **Lỗi 4 (`AAA_03_CABLE_LAW` — Co rút ăng-ten `0.9295 × L0` tại Demo Hồi 6):**
   - *Hiện tượng:* Ở Hồi 6, 4 cáp vẽ chiều dài `2.219 m / L0 = 2.388 m` (`92.95%`, ngắn hơn ngưỡng bảo toàn chiều dài cung `>= 98%`).
   - *Nguyên nhân nghi phạm & Hướng sửa:* Ép đường võng catenary/XPBD bảo toàn chiều dài cung `[0.98..1.015] * L0` trong `src/sim/rigging/draw_update.js` & `src/rigging/SlackCatenaryArc.js` khi khoảng cách 2 đầu `< 0.995 * L0`.
5. **Lỗi 5 (Hiệu năng/Timeout ở Demo `Trailer A <-> B` Kịch bản 1):**
   - *Hiện tượng:* Khi bật `trailer_to_trailer` + bấm Demo và nhảy nhanh Hồi 1 → 4 → 6 trên headless Chromium `1920×1080`, thời gian xử lý chạm `120 s`.
   - *Nguyên nhân nghi phạm & Hướng sửa:* Soi `src/ui/demo/DemoTransportActions.js` & `src/graphics/TransportRigBuilder.js` xem có bị lặp rebuild GLB/đèn/shadow map khi chuyển Hồi trong Demo 2 xe hay không.

## Bổ sung sau (nếu Founder cần)
- Tự động chạy `npm run test:aaa` theo lịch ban đêm (CI nightly) và lưu lịch sử biểu đồ sai số 6 Luật AAA qua từng phiên bản.
