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
- **Mục tiêu hiện tại:** Đã hoàn tất 6/6 bước **Nâng cấp Tối ưu Hiệu năng & Êm Quạt Laptop (SafeLift3D Turbo & Quiet Laptop Upgrade)** trên nhánh `feat/horizon-clouds` (sau khi hoàn tất 9 đợt tái cấu trúc Strangler Fig `Wave 1–9` với 100% bridge đồng bộ `0` hàm thiếu):
  - `src/graphics/IdleFrameGovernor.js` (179L): Khóa trần 60 FPS cho màn 120Hz/144Hz + Smart Idle Sleep `0% GPU` sau `1.2s` đứng yên (kể cả dưới gió nhẹ mặc định `3.5 m/s` khi hàng nằm yên trên sàn), thức dậy `0 ms` khi thao tác.
  - `src/graphics/ShadowFreezeAndGpuProfile.js` (116L) + `GroundAngleIndicatorUpdater.js` (227L): Tự nhận diện Intel Arc/Iris/UHD iGPU (`2048` shadow / `1.25` DPR), đóng băng Shadow Map khi cảnh tĩnh và dừng hẳn việc vẽ lại/upload Canvas góc độ `60–120` lần/giây.
  - `src/rigging/SlingStaticDrawCache.js` (63L) + `reconstruction_export.js` (199L): Cache luôn hình học cáp chùng nằm yên trên sàn + vòng lặp zero-alloc không đẻ rác GC.
  - `src/graphics/pbr/LazyPBRRegistry.js` (79L) + `MaterialsAndSlingFactory.js` (196L) + `CraneVehicleFactory.js` (177L): Nạp lười vật liệu PBR ít dùng, hạ map bê tông/cáp vải xuống `512px`, tắt pre-warm 4 cần cẩu & giữ LRU tối đa 2 cần cẩu.
  - `UnifiedPhysicsRuntime.js` (222L) + `vite.config.js` (169L): Hoãn nạp `4.34 MB` Rapier3D WASM lúc hàng nằm yên trên sàn (nạp ngay khi bấm Kéo/Cắt/Nhấc thử) & tách gọn 4 vendor chunks (`app.js` giảm 50% từ `3.62 MB` → `1.79 MB`).
  - Đồng bộ `e2e/layout.spec.js` về `/app/` + thêm `test/performance_idle_and_ram.test.js` (173L).
- **Bước tiếp theo:** Founder bấm `F5` trên `http://localhost:5173/app/` (hoặc mở bản production `npm run preview` để không tốn RAM/CPU Vite dev) rồi theo dõi Task Manager: để yên ~2 giây xem GPU tụt về ~0–3% & quạt máy êm ru, sau đó xoay chuột 3D / bấm Kéo-Hạ / đổi tab 1–6 / cắt cáp để kiểm tra phản hồi tức thì. Khi hài lòng, chạy `./scripts/manual_chot_ban.ps1` để chốt bản ổn định về `main`!

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới / chỉnh sửa (`IdleFrameGovernor` 179L, `ShadowFreezeAndGpuProfile` 116L, `SlingStaticDrawCache` 63L, `LazyPBRRegistry` 79L, `MaterialsAndSlingFactory` 196L, `CraneVehicleFactory` 177L, `UnifiedPhysicsRuntime` 222L, `performance_idle_and_ram.test.js` 173L) đều `< 250` dòng, mở đầu bằng `// @purpose`, không sinh file `patch*.js`/`fix.js`.
- [x] Không vi phạm Physics Quarantine (`/src/core/` không import DOM/Three.js, kiểm tra `git diff` xác nhận `0` file `[LOCK-01..06]` bị đụng) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` để cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **91/91 file Vitest (`524/524` tests)**, **20/20 Playwright E2E (đủ 6 bộ spec trên Chromium FHD)**, `npm run build` (13 trang, tách chunk sạch) và `npm run check:dist` đều xanh 100%.
