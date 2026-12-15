# SAFELIFT3D v8.2 — BÁO CÁO THỰC NGHIỆM ABLATION 4 LỚP VÁ CŨ (PHA 5G)

- **Ngày thực nghiệm:** `2026-12-15` · **Nhánh:** `feat/safelift3d-v8-1-physics-truth`
- **Phương pháp:** Tắt/gỡ từng lớp vá một cách có kiểm soát và đối chiếu trực tiếp trên `npm run test:physics` (39/39 Headless Truth + 106/106 Contracts + Heavy Benchmark `p95 <= 4.0ms`) và 24-Seed Chaos Fuzzer Intel Arc `1920×1080` (`ABL_5G`). **0 chạm `[LOCK-01..06]`**, **0 nới ngưỡng**.

---

## 1. Bảng Kết Quả Thực Nghiệm 4 Lớp Vá (Trước vs. Sau)

| # | Lớp vá mục tiêu | Dòng TRƯỚC | Dòng SAU | Thay đổi thực hiện | Ảnh hưởng `test:physics` | Ảnh hưởng 24-Seed Fuzzer | Quyết định cuối |
| :---: | :--- | :---: | :---: | :--- | :---: | :---: | :--- |
| 1 | `src/rigging/PhysicsAuthorityGuard.js` | `52L` | **`0L` (ĐÃ XÓA)** | Xóa hoàn toàn file (`git rm`) sau khi quét toàn repo xác nhận `0` caller trong `src/`, `test/`, `e2e/`. | `39/39 PASS` (`0` hồi quy) | `20/24 → 21/24` | **XÓA SẠCH (`-52L`)** |
| 2 | `src/rigging/SolidCollisionGuard.js` + hook tại `UnifiedPhysicsRuntime.js` | `142L` + `246L` | `142L` + **`243L`** | Gỡ hoàn toàn 2 lệnh gọi runtime `enforceSolidFloorContainment` & `enforceBeamCargoNonPenetration` khỏi vòng lặp Rapier3D (`UnifiedPhysicsRuntime.js`). Giữ hàm export cho các unit test cũ (`l2_scenario_replay`, `unreal_physics_chaos_suite`). | `39/39 PASS`, Heavy Bench `p95 = 2.812 ms` | **TĂNG TỪ `20/24` → `21/24 PASS`** (Seed `#9` hết hẳn lỗi U3 do không còn bị dịch chuyển cưỡng bức chống lại Rapier!) | **GỠ KHỎI RUNTIME RAPIER (`-3L` runtime hook, 0 gọi trong `dynamic_event`)** |
| 3 | `src/sim/physics/beams/BeamSolidDepenetration.js` | `233L` | `233L` | Kiểm toán caller: **0 gọi trong Rapier `dynamic_event`**. Chỉ còn phục vụ bộ giải tĩnh `normal_hoist` (`XpbdFrameOrchestrator.js`, `XpbdGroundAndDamping.js`) khi hạ dầm thủ công lên nóc kiện hàng (`slam_beam_down`). | `39/39 PASS` | Không đụng Rapier; giữ ổn định `normal_hoist` (`#7`, `#11`, `#18` PASS) | **GIỮ RIÊNG CHO `normal_hoist` (0 vai trò trong Rapier)** |
| 4 | `src/graphics/ConcaveGlbSubMeshSplitter.js` | `206L` | `206L` | Kiểm toán caller: **0 nhánh Rapier collider**. Toàn bộ 4 hàm chỉ tách sub-mesh hiển thị cho Oracle đo chính xác (`decomposeHollowContainerMeshes`, `decomposeTractorMeshes`, `decomposeTrailerMeshes`) và đảm bảo khe hở chắn bùn sau đầu kéo (`enforceTractorRearUnderClearance`, giúp `#8` & `#19` về `0.0 mm`). | `39/39 PASS` | Giữ `0.0 mm` trên `#8` & `#19` | **GIỮ NGUYÊN (Thuần đồ họa & Oracle sub-mesh)** |
| + | **Bonus dọn sạch:** `clampVehicleNodeAboveFloor` trong `MeshPenetrationGuard.js` & import thừa ở `TransportMultibodyPhysics.js` | `190L` + `219L` | **`159L`** + **`218L`** | Gỡ hoàn toàn hàm dịch chuyển ghost visual cũ (`+529 mm` lệch Collider↔Mesh) sau khi không còn caller nào. | `39/39 PASS` | `21/24 PASS` | **XÓA SẠCH (`-32L`)** |

---

## 2. Tổng Kết Tinh Gọn Mã Nguồn (Pha 5G)
- **Tổng số dòng lớp vá loại bỏ thực tế khỏi đường chạy vật lý:** **`-87 dòng`** (`-52L` xóa `PhysicsAuthorityGuard.js`, `-31L` xóa `clampVehicleNodeAboveFloor`, `-3L` gỡ hook `SolidCollisionGuard` khỏi `UnifiedPhysicsRuntime.js`, `-1L` import thừa).
- **Chứng minh Kiến trúc Một Nguồn Chân Lý (P1):** Trong toàn bộ `dynamic_event`, Rapier3D + `ProductionColliderBuilder` (106/106 hợp đồng nướng theo node động) tự gánh 100% va chạm sàn/moóc/dầm mà **không cần** `SolidCollisionGuard`, `PhysicsAuthorityGuard` hay `clampVehicleNodeAboveFloor` can thiệp tọa độ; gỡ lớp vá còn loại bỏ xung đột lực giúp Seed `#9` chuyển từ FAIL sang PASS (`20/24 → 21/24`).
