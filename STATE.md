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
- **Mục tiêu hiện tại:** Đã hoàn tất 5/5 bước **Tái cấu trúc an toàn Đợt 8 (Safe Monolith Refactoring — Wave 8, Strangler Fig `ADR-001/002`)** trên nhánh `feat/horizon-clouds`: rút mỏng file khủng long vật lý đứt cáp `src/sim/physics/cables_break.js` từ **1.594 dòng xuống còn 128 dòng (`-92,0%`, thoát hẳn danh sách `⚠️>300`)** thành 9 module chuyên trách (`LiftPointAnchorsAndSpecs` 191L, `GearAutoSizingAndOverstretch` 189L, `CableSwlAndStaticShares` 133L, `CableBreakLifecycle` 176L, `BrokenCableStubDynamics` 213L, `CableSnapImpulseAndNotice` 162L, `SnapSparksAndForceFlow` 209L, `XpbdLoadPublisher` 142L, `CableLoadAndInertiaHoist` 187L) + 1 điểm gom xuất `src/sim/physics/cables/index.js` (75L) nối qua `GFX.CableBreakModules` (cả 11 file liên quan đều `75–213` dòng `< 250`, có `// @purpose`, giữ đủ 57 wrapper & 16 `window.*`, KHÔNG đụng `[LOCK-01..06]`, giữ nguyên 100% hành vi XPBD & Rapier3D).
- **Bước tiếp theo:** Founder bấm `F5` trên `http://localhost:5173/app/` kiểm thử nhanh: (1) nâng/hạ kiện hàng kiểm tra hiệu ứng luồng lực đỏ chạy dọc cáp khi cáp chùng chuyển sang căng và lực căng hiển thị đúng; (2) dùng công cụ Cắt cáp cắt thử 1–2 nhánh khi đang treo (có và không bật `⚡ Vật lý 3D`) xem tia lửa, âm thanh đứt, đầu dây rơi/quật XPBD và phản ứng nghiêng/rơi của kiện; (3) bấm `↺ Reset` hoặc nối lại cáp xác nhận phục hồi sạch trạng thái. Khi hài lòng, chạy `./scripts/manual_chot_ban.ps1` để chốt bản ổn định về `main`, hoặc tiếp tục Đợt 9 nếu muốn.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ 10 file trong `src/sim/physics/cables/` (`75–213` dòng) và file facade `src/sim/physics/cables_break.js` (`128` dòng) đều `< 250` dòng, mở đầu bằng `// @purpose`, không sinh file `patch*.js`/`fix.js`.
- [x] Không vi phạm Physics Quarantine (`/src/core/` không import DOM/Three.js, không đụng `[LOCK-01..06]` gồm `src/sim/manifest.js`) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` để cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ 90 file test Vitest (`518/518` tests), Playwright `e2e/unified-physics.spec.js`, `npm run build` (13 trang) và `npm run check:dist` đều xanh 100%.
