# SafeLift3D v5.3 — Đại tu Vật lý AAA Đa vật thể Đầu kéo–Rơ-moóc (Single-World Rapier3D CCD, Trọng lượng thực, Bứt gãy Kingpin & Móp Hư hỏng Khi Rơi)

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v5-3-aaa-transport-physics` (tách từ mốc `v5.2` đã xanh 6/6 cổng, có backup checkpoint)
- **Mở khóa có kiểm soát `[LOCK-01]` (đã được Founder phê duyệt):** Chỉ bổ sung API tối thiểu vào `src/core/physics-world/RapierBackend.js` (`<= 250` dòng: `generic` joint khóa 3 trục tịnh tiến `Tx/Ty/Tz` + giới hạn góc Pitch `[-25°,+18°]` / Roll `±12°` / Yaw `±65°`, `setBodyTranslation`, `getJointWorldSeparation`) và `src/core/physics-world/RiggingMultibodyBridge.js` (`<= 250` dòng: nâng `substeps = 8`). **KHÓA CỨNG LẠI `[LOCK-01]`** trong `STATE.md` ngay sau khi pass toàn bộ Golden Tests. **0 chạm `[LOCK-02..06]`**.
- **Chẩn đoán nguyên nhân gốc 4 lỗi v5.1 đã bắt tại trận:**
  1. **Lỗi tách rời 2–3 m & chìm âm sàn (`Y < 0`):** `TransportTractorBody_A` đặt tâm pivot Three.js tại `(0,0,0)` trong khi mesh đầu kéo nằm lệch `+5.5 m` bên trong → xoay `-20°` quanh `(0,0,0)` kéo mũi đầu kéo cắm `-1.88 m` dưới sàn và xé rời mâm kéo `2.5 m`! **Cách sửa tận gốc:** đặt tâm pivot Three.js trùng khít `worldBodyOrigin` (và áp dụng công thức ngược `meshOrigin = worldPos - R(q) * localOffset`) + **Post-Solve Hard Floor Clamp (`minY >= -0.008 m`)**.
  2. **Lỗi xuyên thùng xe / xuyên Xe B:** Bổ sung đầy đủ **5 khối Compound Collider cho Đầu kéo** + **4 khối cho Rơ-moóc** trong **cùng 1 Rapier3D World** cho cả Xe A & Xe B (khoảng cách tim `>= 5.2 m`), kích hoạt va chạm rắn kể cả khi gù đã mở (`UNLOCKED`).

## Các bước thực thi (5 Pha MVP — mọi file < 250 dòng)

- [x] **Pha 1 — Hồ sơ Trọng lượng thực SI, CoG & 5+4 Compound Colliders chính xác tới từng bánh (`src/core/`):**
  - Cập nhật `src/core/TransportPhysicsProfile.js` (`< 240` dòng, thuần SI):
    - Áp trọng lượng thực theo phân khúc cho đủ **18 Đầu kéo** (`4×2`: `6,800–7,500 kg`, `6×4`: `8,400–9,600 kg`, `8×4`: `11,200–13,200 kg`, CoG lệch trước Fifth-Wheel `1.6–2.2 m`, `Y ≈ 1.05 m`) & **32 Rơ-moóc** (`20ft xương`: `3,600–4,200 kg`, `40/45ft xương`: `5,500–6,400 kg`, `Flatbed 40ft`: `7,000–8,200 kg`, `Lowboy`: `10,500–16,000 kg`, CoG `55–60%` về đuôi, `Y ≈ 0.78–0.92 m`).
    - Xây hàm thuần `buildVehicleCompoundColliders(spec)` sinh đủ **5 khối đầu kéo** (Cabin+Cản trước, Chassis+Fifth-Wheel, Bánh trước `Y=0`, Bánh sau `Y=0`, Bình dầu/Bậc) và **4 khối rơ-moóc** (Dầm sàn `deckTopY`, Cổ ngỗng, Cụm bánh sau `Y=0`, Chân chống+Cản sau), kèm `computeLowestWorldCornerY(boxes, tf)` cho Hard Floor Guard.

- [ ] **Pha 2 — Mở khóa tối thiểu `[LOCK-01]`, Khớp Kingpin Cứng 0 mm & Bứt gãy Chốt Quá tải (`125 kN` + Fatigue):**
  - Cập nhật tối thiểu `src/core/physics-world/RapierBackend.js` (`<= 250` dòng) & `src/core/physics-world/RiggingMultibodyBridge.js` (`<= 250` dòng): nâng `substeps = 8`, `solverIterations = 16`, thêm khớp `generic` khóa `Tx/Ty/Tz` + angular limits Pitch `[-25°,+18°]` / Roll `±12°` / Yaw `±65°`, `setBodyTranslation`, `getJointWorldSeparation`.
  - Đại tu `src/rigging/TransportMultibodyPhysics.js` (`< 245` dòng):
    - Đồng bộ Three.js ↔ Rapier3D đúng tâm pivot (`0.000 mm` lệch, khoảng cách Kingpin ↔ Fifth-Wheel luôn `<= 0.025 m` trước khi gãy!).
    - Áp dụng **Post-Solve Hard Floor Guard** cho tất cả thân xe A/B & moóc A/B (`minY >= -0.008 m`).
    - Tính lực kéo đứng + mỏi treo ngược `F_kingpin = m_tractor * (g + max(0, ay)) * (1 + 0.025 * |pitchDeg|) + F_impact` so với `F_break = 125 kN`; khi quá tải / treo `> 0.35 m` quá `1.8–3.5 s` (bật mặc định, có nút tắt) → hủy khớp (`KINGPIN_SHEARED`), tạo xung giật ngược Newton III, đầu kéo rơi tự do `-9.81 m/s²` xuống sàn bê tông!

- [ ] **Pha 3 — Va chạm Hư hỏng AAA, Móp Lưới Thật & Phục hồi 100% khi Reset:**
  - Tạo mới `src/rigging/TransportImpactDestruction.js` (`< 220` dòng): phát hiện va đập `v_impact > 1.8 m/s`, tính động năng $E_k = \frac{1}{2} m v^2$, gọi `DynamicMeshDentingEngine` nén lún cục bộ cabin/cản/thành moóc (`0.18–0.35 m`) + vết trầy tối màu, phát tia lửa + bụi bê tông (`ImpactDestructionFX`), dán decal nứt sàn (`spawnFloorImpactDecal`), rung camera nhẹ & âm thanh va đập CC0 (`PhysicsImpactAudio.js`).
  - Nối `healAll()` vào `src/sim/session/modules/FullResetHealHelper.js` & cập nhật `src/ui/TransportHazardHud.js` hiển thị `% Hư hại`, lực va đập đỉnh (`kN`), trạng thái `KINGPIN SHEARED — TRACTOR DROPPED!` & bài học an toàn.

- [ ] **Pha 4 — Đồng bộ Kịch bản 2 Xe (`Moóc A ↔ Moóc B`), Panel Trọng lượng & Thanh Ứng suất Kingpin:**
  - Cập nhật `src/graphics/TransportRigBuilder.js`, `src/rigging/UnifiedPhysicsRuntime.js`, `src/sim/physics/step_engine.js`, `src/ui/TransportScenarioPanel.js`:
    - Đặt pivot `TransportTractorBody_${id}` & `TransportTrailerBody_${id}` chuẩn tâm đồng bộ; đảm bảo cả Xe A & Xe B đều có Compound Colliders rắn trong cùng Rapier3D World (tim cách `>= 5.2 m`, 0 mm xuyên nhau).
    - Hiển thị bảng khối lượng thực (`Đầu kéo + Moóc + Hàng = Tổng tải kéo nếu quên mở gù`), thanh đo **Ứng suất Chốt Kingpin (%)**, công tắc **"Bứt gãy Kingpin khi quá tải"** & nút 1 chạm **"Hạ & Reset Xe–Moóc"**.

- [ ] **Pha 5 — Kiểm Chứng Định Lượng AAA 6/6 Cổng, Khóa lại `[LOCK-01]` & Đồng bộ Bộ nhớ:**
  - Tạo `test/v53_aaa_transport_multibody_physics.test.js` (`< 245` dòng): xác minh đủ 5 bất biến (18/18 đầu kéo `6,200–14,000 kg` & CoG trước Fifth-Wheel, 32/32 moóc `3,200–17,000 kg`; khoảng cách Kingpin↔Fifth-Wheel `<= 0.025 m` khi kéo `+3.5 m` & góc chúi mũi `15°–42°`; `minY >= -0.015 m` suốt toàn kịch bản rơi; thả container `1.2 m` `cargoMinY >= supportY - 0.015 m` + 2 xe A/B `0` xuyên; bứt gãy Kingpin + rơi + `impactDamagePct > 10%` + `dentedVertexCount > 0` + Reset phục hồi `< 0.0001 m`).
  - Cập nhật `e2e/v50_fleet_decals_twistlock.spec.js` chụp 4 ảnh 1920×1080 nghiệm thu mắt thường (kéo bênh chạm đất, treo 0 mm tách khớp, bứt chốt rơi có móp/tia lửa, 2 xe A/B + Reset).
  - **KHÓA LẠI `[LOCK-01]`** trong `STATE.md`, chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, chạy `./scripts/auto_log.ps1` đồng bộ toàn bộ bộ nhớ.
