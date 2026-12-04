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
- **Mục tiêu hiện tại:** Đã tiếp nhận **Chỉ đạo Chiến lược SafeLift3D 3.0 (Master Charter)** của Founder, tạo bản sao lưu an toàn trên nhánh `draft/safelift3d-3-0-master-plan-094404122026` và lập xong **Kế hoạch Tổng thể 5 Giai đoạn (`auto_memory/PLAN.md` — `ACTIVE`)**:
  - **Giai đoạn 1 (Ưu tiên số 1 — 8 bước MVP chờ duyệt thực thi):** Xóa sạch thương hiệu hãng thứ 3 (`Liebherr/Bromma/Stinis/Modulift/Crosby/Carrier...`), đổi sang nhãn *Tham chiếu nguyên lý cơ học + Engineering Disclaimer*, ghi nguồn nhạc Demo `"Freaky" — Aylex (freetouse.com)` + âm CC0 Enterprise, gỡ xe cẩu 3D & bảng tải thay bằng **Biên Móc Cẩu Tham Khảo (`HookEnvelopeEngine`)**, và gỡ Trial 24h + watermark đỏ để mở miễn phí cộng đồng.
  - **Giai đoạn 2 → 5:** Cẩm nang Học thuật 2D Công khai (`/academy/` & `/vi/cam-nang/`) → Kho dụng cụ cơ khí thực chiến (*Choker/Basket/Playbooks/Pa-lăng xích/Đệm góc*) & B2B Enterprise (Kho + Kế hoạch kiểm định + Custom 3D + Method Statement PDF) → Mô phỏng Hành trình **A → B**, Xoay hướng, Dây mồi **Tagline** (`Line of Fire`) & Vật cản hàng hải → Chế độ **2 Móc Cẩu (Dual-Hook / Tandem & Upending)**.
- **Bước tiếp theo:** DỪNG LẠI trình Founder duyệt Kế hoạch Tổng thể 5 Giai đoạn và xin phép mở khóa có kiểm soát đúng 3 cụm file `[LOCKED]` ở Giai đoạn 1 (`[LOCK-02]` chuỗi văn bản trong `standards/*`, `[LOCK-03]` `CraneLoadChartEngine.js`, `[LOCK-06]` `src/seo/mini_tools_engine.js`) trước khi viết dòng code đầu tiên.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới / sửa (`CargoPhysicsProfileRegistry` 216L, `SmoothGroundSlope` 78L, `ChainLinkInterlockMath` 242L, `BrokenCableSegmentCCD` 224L, `DynamicRuptureHandler` 242L, `TwoWayCableCoupler` 250L, `SolidCollisionGuard` 140L, `CargoShapeColliderFactory` 135L, `DemoSmoothTransitions` 222L, `DemoSceneActions` 247L, `all_16_cargos_hyper_realism.test.js` 130L...) đều `<= 250` dòng, mở đầu `// @purpose`, không sinh `patch*.js`.
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI không import DOM/Three.js; chỉ sửa 2 file `[LOCK-01]` có sự đồng ý rõ ràng của Founder, `0` file `[LOCK-02..06]` bị đụng) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`97/97` file Vitest (`559/559` tests)**, `npm run build`, `npm run check:dist` và kiểm thử trực quan 3D 5/5 ca P0 trên trình duyệt đều xanh 100%.
