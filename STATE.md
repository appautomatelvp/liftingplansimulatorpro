# BẢNG TRẠNG THÁI & BỘ NHỚ DỰ ÁN — LIFTING PLAN SIMULATOR PRO (V7)
> **CHỈ THỊ CHO AI:** Đọc kỹ file này cùng `auto_memory/CONTEXT.md` đầu tiên ở mọi phiên làm việc. Tuyệt đối cấm sửa các file `[LOCKED]` và phải giữ nguyên kiến trúc Physics Quarantine bên dưới.

---

## 1. HỒ SƠ DỰ ÁN
- **Tên dự án:** `LIFTING PLAN SIMULATOR PRO` (`SafeLift3D`)
- **Khung Kiến trúc áp dụng:** Khung 8B + 8A — 3D Engineering & Physics Quarantine + SaaS Multi-Tenant (`MODULE_3D`)
- **Định danh Firebase (`appId` / `tenantId`):** `safelift3d` (Staging: `safelift3d-staging`, Test Emulator: `safelift3d-rules-test`)
- **Chế độ Multi-Tenant:** Chia theo `users/{uid}` và phân quyền RBAC (`admin`, `support`, `catalog-editor`, `user`) trong `src/saas/`
- **Giai đoạn:** `PROTOTYPE` / `STAGING`
- **Trạng thái bản dựng:** `TEST DRAFT` (đang chạy dev tại `http://localhost:5173`)

---

## 1B. HỒ SƠ TÀI KHOẢN TRIỂN KHAI (CLOUD TARGETS — CHỐNG ĐẨY NHẦM NICK)
> AI đối chiếu bảng này với máy bằng `./scripts/auto_cloud.ps1` TRƯỚC mọi lần push/deploy (Mục 7B). Để trống thì AI sẽ hỏi và điền giúp.

| Nền tảng | Tài khoản / Project ĐÚNG của dự án (điền vào đây) |
| :--- | :--- |
| GitHub (User / Email / Repo URL) |  |
| Vercel (Account / Team / Project) |  |
| Cloudflare (Email / Account / Pages Project) |  |
| Firebase (Email Google / Project ID) | safelift3d |
| Cloud khác (nếu có) |  |

---

## 2. HỢP ĐỒNG KIẾN TRÚC & DỮ LIỆU (BACKWARD-COMPATIBLE 100%)
- **Vùng cách ly vật lý (`Physics Quarantine`):**
  - Toàn bộ tính toán vật lý & tiêu chuẩn kỹ thuật nằm trong `/src/core/`. Không chứa DOM hay Three.js.
  - Lớp `/src/graphics/` chỉ nhận tọa độ `(position, quaternion)` đã nội suy để vẽ.
- **Đường dẫn Firestore (`firestore.rules`):**
  - `users/{uid}`: Hồ sơ & quyền truy cập (`role`, `tier`, `status`, `entitlementOverrides`, `createdAt`, `lastLogin`).
  - `users/{uid}/equipment/{itemId}`: Thiết bị nâng hạ cá nhân (`schemaVersion: 1`, hạn mức động từ `system_config/tier_entitlements`).
  - `users/{uid}/liftPlans/{itemId}`: Phương án nâng hạ (`schemaVersion: 1`, `revision`, `snapshot` JSON ≤ 48 KB).
  - `users/{uid}/customCargos/{itemId}`: Kiện hàng 3D tự lắp ghép từ `3D Cargo Composer` (`schemaVersion: 1`, JSON ≤ 48 KB).
  - `sharedPlans/{shareId}`: Link xem trước 3D chỉ đọc (`/share/:id`, ẩn PII, payload ≤ 48 KB).
  - `system_config/tier_entitlements`: Ma trận gói 4 tầng (`free/trial/pro/enterprise`) đồng bộ realtime từ `/admin`.
  - `users/{uid}/meta/usage`: Quota ghi hàng ngày (`dayKey`, `writesToday <= 200`, `plansCount`, `equipmentCount`).
  - `config/featureFlags`, `system_config/feature_locks`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **Khóa `localStorage` đang dùng:**
  - `safelift_lang`, `safelift_auth_attempts_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.
- **Bản đồ cấu trúc:** Xem `auto_memory/MAP.md` (234 file đã được đánh chỉ mục tự động).

---

## 3. DANH SÁCH FILE & MODULE ĐÃ KHÓA (`[LOCKED]` - BẤT KHẢ XÂM PHẠM)

| Mã Khóa | Đường dẫn File / Cụm | Chức năng cốt lõi | Quy tắc bảo vệ |
| :--- | :--- | :--- | :--- |
| **LOCK-01** | `/src/core/physics-world/*` (`PhysicsWorldManager.js`, `RapierBackend.js`, `CannonBackend.js`, `FixedStepLoop.js`, `ConstraintGraph.js`, `IPhysicsBackend.js`, `Units.js`) | Lõi vật lý & vòng lặp bước cố định `1/60s` | `[LOCKED]` - Cấm sửa khi chưa xin phép |
| **LOCK-02** | `/src/core/standards/*` (`RiggingRuleEngine.js`, `wireRope.js`, `chain.js`, `slingAngle.js`, `belowTheHook.js`, `hardware.js`, `steelGrades.js`, `syntheticSling.js`) | Công thức tiêu chuẩn cáp, xích, góc sling ASME B30.9 | `[LOCKED]` - Cấm đổi công thức khi chưa có lệnh |
| **LOCK-03** | `/src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` | Tính toán bảng tải cẩu, áp lực nền & giải cáp vật lý | `[LOCKED]` - Đã qua kiểm chứng 308 test |
| **LOCK-04** | `/firestore.rules` | Luật bảo mật Firestore nghiêm ngặt hiện có của dự án | `[LOCKED]` - Không tự ý nới lỏng rule |
| **LOCK-05** | `/src/sim/manifest.js` & các shim `/src/sim/{physics,session,cargo,library,gear,rigging}.js` | Hợp đồng lắp ghép runtime mô phỏng (`architecture:gate`) | `[LOCKED]` - Giữ nguyên thứ tự nạp |
| **LOCK-06** | `/src/utils/firestoreSanitize.js`, `/src/utils/localDataStore.js` | Bộ giáp lọc `undefined`/bí mật trước khi ghi Firestore & chống tràn 5MB `localStorage` | `[LOCKED]` - Bắt buộc đi qua khi lưu dữ liệu |

---

## 4. CÔNG VIỆC ĐANG LÀM DỞ (ONGOING WORK)
- **Mục tiêu hiện tại:** Đã hoàn tất 7/7 bước **Nâng Cấp Vật Lý Trọng Trường & Tương Tác 3D Chuẩn Unreal/BeamNG (Unreal-Grade 3D Physics & Realism)** trên nhánh `feat/horizon-clouds`:
  - Diệt 100% lỗi cáp ma giãn `10–14 m` ở `0% SWL` (`UnifiedCableSync.js` đồng bộ ngược `simCable.broken = true` + `state.gear.*.broken = true`), diệt nổ mì gói Basket & diệt 100% ô vuông nền xám/trắng (`ShadowFreezeAndGpuProfile.js` + `SceneRenderer.js` + `TechGridFloor.js`).
  - Khóa cứng chống xuyên sàn 8 góc xoay & cấm dầm H-Beam xuyên container + độ nảy bê tông + đuôi cáp đứt rơi đúng trọng lực (`SolidCollisionGuard.js` 133L, `BrokenCableWhipXPBD.js` 236L).
  - Xóa 100% số HUD "ma" (`0.00 t` khi đứt hết cáp trên, STS chạm sàn xả tải, quá tải cẩu khóa `NGUY HIỂM`), quấn cáp quanh vỏ Biến áp/Bồn/Xe & mô-men lệch tâm CoG thật (`CableSurfaceWrapSolver.js` 139L, `RuptureTelemetryCalculator.js` 131L).
  - Lăn trụ tròn trên mặt dốc `5°` + collider dốc dày `0.45 m` + lún/nứt đà kê (`CargoShapeColliderFactory.js` 140L), phá hủy động năng thật (`ImpactDestructionFX.js` 190L: `Hư Hại %` theo $\frac{1}{2}mv^2$, tia lửa/bụi `InstancedMesh`, tách mảnh vỡ 6-DOF & bật đứt dây chằng OOG).
  - Vật lý cẩu 3D thật (`CraneTippingAndCollision.js` 169L): nhấc chân chống/đuôi xích lật thật khi >100% biểu đồ tải, chặn kiện hàng cắt xuyên cabin cẩu, đồng bộ thanh kéo Boom Tab 5 (`SiteEngineeringCalculator.js`) & quán tính con lắc quay cần `Slew`.
- **Bước tiếp theo:** Founder bấm `F5` trên `http://localhost:5173/app/` trải nghiệm toàn bộ 7 nâng cấp (cắt cáp STS/H-Beam không còn giãn dây thun, cắt cả 2 cáp trên thấy `0.00 t` & `Hư Hại > 40%`, chọn cẩu xích `LR 1300` quá tải thấy đuôi xích nhấc bổng & HUD báo đỏ `NGUY HIỂM`, đổi chất lượng đồ họa nền sạch không còn ô vuông xám). Khi hài lòng toàn bộ chuỗi nâng cấp, chạy `./scripts/manual_chot_ban.ps1` để chốt bản ổn định về `main`!

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ 16 file tạo mới / chỉnh sửa (`SolidCollisionGuard` 133L, `CableSurfaceWrapSolver` 139L, `CargoShapeColliderFactory` 140L, `ImpactDestructionFX` 190L, `CraneTippingAndCollision` 169L, `UnifiedCableSync` 225L, `UnifiedPhysicsRuntime` 241L, `TwoWayCableCoupler` 250L, `unreal_physics_chaos_suite.test.js` 184L...) đều `<= 250` dòng, mở đầu bằng `// @purpose`, không sinh file `patch*.js`/`fix.js`.
- [x] Không vi phạm Physics Quarantine (`/src/core/` không import DOM/Three.js, kiểm tra `git diff` xác nhận `0` file `[LOCK-01..06]` bị đụng) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` để cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **94/94 file Vitest (`544/544` tests)**, **20/20 Playwright E2E (đủ 6 bộ spec trên Chromium FHD)**, kiểm thử trực quan 3D sau nâng cấp trên trình duyệt, `npm run build` (13 trang) và `npm run check:dist` đều xanh 100%.
