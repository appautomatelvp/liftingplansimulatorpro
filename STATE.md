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
| GitHub (User / Email / Repo URL) | appautomatelvp / appautomate.lvp@gmail.com / https://github.com/appautomatelvp/liftingplansimulatorpro.git |
| Vercel (Account / Team / Project) |  |
| Cloudflare (Email / Account / Pages Project) | appautomate.lvp@gmail.com / safelift3d |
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
- **Mục tiêu hiện tại:** Đã hoàn tất trọn bộ **Nâng Cấp Vật Lý Siêu Thực 6 Pha (Toàn Bộ 16 Loại Hàng + Resize + Cinema Demo + Lồng Móc Xích 0mm Xuyên + Nền Dốc 60 FPS)** trên nhánh `feat/horizon-clouds`:
  - **Khớp nối lồng vòng 0mm xuyên (`ChainLinkInterlockMath.js`, `HookBlockAndPoolBuilder.js`):** Công thức đệ quy $P_B = P_{\text{bar},A} + (a_B - r_A)\hat{u}$ + vuông góc $90^\circ$ xuyên lỗ rỗng (Hook → Master Link → Khóa nối đỏ → Xích #0..N) + làm mượt xích chùng Laplacian + Resampling.
  - **Hồ sơ 16 loại hàng & Đồng bộ Resize (`CargoPhysicsProfileRegistry.js`, `DimensionsAndOogSteppersBinder.js`, `shell_rebuild.js`, `IndustrialCargoBuilder.js`):** Khai báo `trueTopY` (gồm cổ bồn, sứ biến áp, cột radar tàu, két tản nhiệt tuabin, OOG), đặt đà kê dunnage đúng bánh xích/trục lốp/giá đỡ, tách chân đế ống thép nằm lại trên mặt đất khi nhấc, bám tai cẩu sát mui xe buýt/khung thép khi resize, hỗ trợ tải lẻ `step=1`, sửa nút `↺ Reset` không đá về Flat Rack.
  - **Collider ghép, Nền dốc khớp Rapier3D & CCD Cáp đứt toàn cảnh (`RiggingMultibodyBridge.js` & `RiggingCompoundColliders.js` đã được Founder duyệt mở khóa `[LOCK-01]` và khóa lại, `SolidCollisionGuard.js`, `CargoShapeColliderFactory.js`, `PartContactDetector.js`, `DynamicRuptureHandler.js`, `TwoWayCableCoupler.js`, `BrokenCableSegmentCCD.js`):** Truyền `rotation` nền dốc/đà kê vào Rapier3D, đảo đúng dấu `-tan(slope)` theo 8 đỉnh đáy, diệt lăn lộn ngược & báo gãy giả khi đậu, quấn cáp & CCD cáp đứt cho cả hàng ghép/trụ + dầm ngáng + đà kê + mặt dốc.
  - **Tời S-Curve thích nghi Demo/`Nhấc thử`, Nền dốc 60 FPS & Telemetry chuẩn (`SmoothGroundSlope.js`, `DemoSmoothTransitions.js`, `DemoSceneActions.js`, `ElevationRulerTool.js`, `telemetry.js`):** Nâng sạch Pressure Vessel `19.75m, 42T` (`Bottom 3.30m`) & Steel Pipe `16m` (`Clearance 2.22m`) giữ nguyên 4 xích tầng 2, `Esc` khôi phục sạch, `Góc β` khi chùng hiển thị `Chùng · —`, thước `Đỉnh` tính cả OOG.
- **Bước tiếp theo:** Founder bấm `F5` kiểm tra lại trên `http://localhost:5173/app/` (bồn áp lực 19.75m + Demo, xe bus 12m, ống 16m, máy xúc 45T, tàu kéo, `↺ Reset`). Khi ưng ý, chạy `./scripts/manual_chot_ban.ps1` để gộp bản ổn định về `main`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới / sửa (`CargoPhysicsProfileRegistry` 216L, `SmoothGroundSlope` 78L, `ChainLinkInterlockMath` 242L, `BrokenCableSegmentCCD` 224L, `DynamicRuptureHandler` 242L, `TwoWayCableCoupler` 250L, `SolidCollisionGuard` 140L, `CargoShapeColliderFactory` 135L, `DemoSmoothTransitions` 222L, `DemoSceneActions` 247L, `all_16_cargos_hyper_realism.test.js` 130L...) đều `<= 250` dòng, mở đầu `// @purpose`, không sinh `patch*.js`.
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI không import DOM/Three.js; chỉ sửa 2 file `[LOCK-01]` có sự đồng ý rõ ràng của Founder, `0` file `[LOCK-02..06]` bị đụng) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`97/97` file Vitest (`559/559` tests)**, `npm run build`, `npm run check:dist` và kiểm thử trực quan 3D 5/5 ca P0 trên trình duyệt đều xanh 100%.
