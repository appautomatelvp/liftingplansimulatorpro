# SafeLift3D v7.0 (Unreal AAA Physics Sandbox) — Động Lực Học Đa Vật Thể Độc Lập 100% Trong 1 Thế Giới Rapier3D, Đồ Thị Khớp Nối ISO 1161 Vạn Năng & Bộ Sinh Hàng Trăm Tình Huống Ngẫu Nhiên

- **STATUS:** `DONE` (Hoàn tất 4/4 Pha trên nhánh `feat/safelift3d-v7-0-unreal-aaa-autonomous-multibody-sandbox`, xanh 6/6 cổng + 50-Seed Chaos Monte-Carlo Rapier3D WASM + `123/123` Vitest `683/683` tests + Build + 1080p E2E `4/4` `0` lỗi console; đã khóa cứng lại `[LOCK-01]` & `0` chạm `[LOCK-02..06]`).
- **Nhánh thực thi:** `feat/safelift3d-v7-0-unreal-aaa-autonomous-multibody-sandbox` (tách sạch từ `v6.2` `69dbc76`, đã chạy `./scripts/auto_backup.ps1`).
- **Quyền `[LOCK]`:** Mở khóa có kiểm soát duy nhất **`[LOCK-01]`** (`src/core/physics-world/RiggingMultibodyBridge.js`, `src/core/physics-world/RiggingCompoundColliders.js` — giữ `< 250` dòng/file, thuần SI `0 DOM / 0 Three.js`, khóa cứng lại sau khi pass Golden Tests). **0 chạm tuyệt đối `[LOCK-02..06]`** (`standards/*`, `CraneLoadChartEngine.js`, `firestore.rules`, `manifest.js`, `utils/*`, `mini_tools_engine.js`).
- **Ràng buộc bất biến:** Mọi file mới/sửa **`< 250` dòng**; không tạo script vá tạm; **0% thương hiệu hãng thứ 3**; **0 SĐT / 0 email cá nhân**; `shadowCasters < 900`; Zero-Alloc rAF; xanh **6/6 cổng** `auto_verify.ps1`.

## Các bước thực thi (4 Pha MVP — mỗi file mới/sửa `< 245` dòng)

- [x] **Pha 1 — Đồ Thị Khớp Nối & Tiếp Xúc Vạn Năng (Universal N-Body Socket & Contact Graph):**
  - Tạo mới **`src/core/UniversalSocketAndLockGraph.js` (`< 230L`, thuần SI, 0 DOM/Three.js):**
    - Chuẩn hóa 4 loại cổng cơ khí vạn năng trên mọi thực thể 3D (không hardcode Xe A/B): `ISO_1161_TWISTLOCK_MALE`, `ISO_1161_CORNER_CASTING_FEMALE`, `PADEYE_LIFT_POINT`, `SHACKLE_PIN`.
    - Tự động nhận diện & khóa/nhả động: khi bất kỳ chốt `MALE` nào tiếp cận lỗ `FEMALE` trong vùng bắt (`dist <= 0.035 m`, lệch góc `<= 4°`) và chốt xoay về `90° LOCKED`, tự sinh **Breakable Generic/Fixed Joint** trong Rapier3D với ngưỡng phá hủy cắt/kéo chuẩn ISO 1161 **`250 kN`** (hoặc `WLL × SF` cho `PADEYE ↔ SHACKLE`); khi mở về `0° UNLOCKED` hoặc tải vượt ngưỡng, khớp tự giải phóng về tiếp xúc vật rắn tự do!
  - Nâng cấp **`src/core/PerTrailerContactForceSolver.js` (`< 230L`, thuần SI):**
    - Bổ sung `solveTrailerContactFromRapierPairs` đọc trực tiếp xung lực tiếp xúc từ Rapier3D Contact Pairs tác dụng lên mặt sàn của bất kỳ rơ-moóc nào trong cảnh (Container 30t, Ngáng STS 12t rơi trúng, hay xe khác va chạm) để kích hoạt hệ treo 3-DOF (`Heave + Pitch + Roll`) độc lập của đúng rơ-moóc đó.

- [x] **Pha 2 — 100% Động Lực Học 6-DOF Liên Tục Dưới Móc Cẩu & Mở Khóa Có Kiểm Soát `[LOCK-01]`:**
  - Cập nhật tối thiểu `[LOCK-01]` **`src/core/physics-world/RiggingMultibodyBridge.js` (`<= 248L`)** & **`src/core/physics-world/RiggingCompoundColliders.js` (`<= 248L`)**:
    - Dẫn động Kinematic duy nhất cho Móc cẩu / Trolley với gia tốc động cơ tời hữu hạn (`_hoistMaxAccelMps2`) + bộ giảm chấn chống lắc chủ động **Active Anti-Sway Damping** bật/tắt được (`setActiveAntiSway(enabled)`).
    - Bổ sung API `collectBodyContactPairs(bodyId)` & đăng ký động đa thực thể bất kỳ (`registerDynamicEntity`) để toàn bộ vật thể dưới móc chạy 6-DOF liên tục trong cùng 1 Rapier3D World.
  - Cập nhật **`src/rigging/UnifiedHandoverController.js`**, **`src/rigging/UnifiedPhysicsRuntime.js`** & **`src/sim/physics/beams/XpbdFrameOrchestrator.js`** (mọi file `< 248L`):
    - Hỗ trợ chế độ **`autonomousSandboxMode`** chạy 6-DOF liên tục từ khung hình 1 (va chạm N-body, Newton III, ma sát Coulomb khô/ướt, móp lưới, vỡ chi tiết, `UniversalSocketAndLockGraph` & tiếp xúc Rơ-moóc thực), đồng thời bảo toàn 100% tương thích với 122 test hồi quy cũ.

- [x] **Pha 3 — Bộ Sinh Hàng Trăm Tình Huống Ngẫu Nhiên Có Hạt Giống (`Seeded Stochastic Scenario Engine`) & Hộp Đen Chấm Điểm:**
  - Tạo mới **`src/core/StochasticScenarioEngine.js` (`< 230L`, thuần SI, PRNG Mulberry32 theo `seed`):**
    - Tổ hợp ngẫu nhiên có thể tái lập 100%: 35 mã Container ISO / 8 Hàng Dự Án / OOG + 1 hoặc 2 làn từ 142 cặp Đầu kéo × Rơ-moóc hợp lệ 4/4 cổng (`isTrailerCompatibleWithCargo`).
    - Sinh biến số bất định hiện trường: lệch CoG ẩn (`ΔX ∈ [-0.85, +0.85] m`, `ΔZ ∈ [-0.35, +0.35] m`), kẹt gù ngẫu nhiên `1/4` hoặc `2/4` góc (`FL/FR/RL/RR`), gió giật Beaufort `0..9` kèm hướng xoay, mưa ướt giảm `μ`, cạnh sắc thiếu lót góc giảm bền `D/d`, đà kê gỗ lệch / nền dốc `0°..4.5°`.
    - Sinh mục tiêu hạ đặt (`x, y, z, yawDeg`, `toleranceM = 0.015`) & **Telemetry Black-Box Scorer (`evaluateSandboxTelemetryBlackBox`)** chấm điểm `0..100` (sai số đặt gù `<= 15 mm`, góc nghiêng max, `% WLL`, va chạm/cạ gù & biên bản sự cố).
  - Tạo mới **`src/ui/RandomScenarioSandboxPanel.js` (`< 220L`)** & gắn vào **`src/app/boot.js`**: nút `🎲 Tình huống Ngẫu nhiên` trên thanh công cụ chính & Tab 6, chọn Seed, công tắc `Active Anti-Sway` & `6-DOF Sandbox`, thẻ điểm Black-Box thời gian thực.

- [x] **Pha 4 — Kiểm Chứng Chaos Monte-Carlo (50 Seed Ngẫu Nhiên), 6/6 Cổng & Khóa Lại `[LOCK-01]`:**
  - Tạo **`test/v70_aaa_autonomous_multibody_and_random_seeds.test.js` (`< 240L`)**:
    - Chạy mô phỏng headless qua **50 hạt giống ngẫu nhiên (`seed = 1..50`)** của `StochasticScenarioEngine` + Rapier3D + `UniversalSocketAndLockGraph`: xác minh `0` rơi xuyên sàn (`minY >= -0.008 m`), `0` `NaN`/`Infinity`, khóa/mở & đứt `250 kN` Socket ISO 1161 chính xác, và phát hiện đúng cảnh báo khi kẹt `1/4` gù moóc hoặc lệch CoG lớn.
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, xác minh `LOCK_DIFF` chỉ nằm trong `[LOCK-01]` (`0` dòng chạm `[LOCK-02..06]`), khóa cứng lại `[LOCK-01]` trong `STATE.md`, đồng bộ toàn bộ `auto_memory/` lên **v7.0** (`auto_canvas_blueprint.ps1`, `auto_log.ps1`, `auto_handoff.ps1`, `auto_check.ps1`).

## Bổ sung sau (nếu Founder cần)
- Bảng xếp hạng huấn luyện nội bộ doanh nghiệp (Leaderboard theo Seed chuẩn đào tạo lái cẩu / Appointed Person).
- Xuất file PDF Biên bản Đánh giá Hộp đen (Black-Box Incident & Score Report) cho đào tạo an toàn cảng.
