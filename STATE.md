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
- **Đã hoàn tất Giai đoạn 1 — SafeLift3D 3.0 (8/8 bước trên nhánh `draft/safelift3d-3-0-master-plan-094404122026`):**
  - Xóa sạch 100% thương hiệu hãng thứ 3 (`Liebherr/Bromma/Stinis/ZPMC/Modulift/Crosby/Carrier/Thermo King/Kato`) trên 13 trang HTML, giao diện 3D, báo cáo PDF và danh mục thiết bị; giữ nguyên 100% toán học lõi & tương thích ngược dữ liệu cũ (`NeutralBrandAliases.js`).
  - Thay toàn bộ tuyên bố *"Compliant with ASME/DNV/EN"* bằng nhãn **Tham chiếu Nguyên lý Cơ học (`Reference Calculation`)** + **Tuyên bố Miễn trừ Kỹ thuật (`EngineeringDisclaimer.js`)** trong UI & mọi file PDF.
  - Gỡ xe cẩu 3D & bảng tải cẩu khỏi luồng chính, thay Tab 5 thành **Biên Móc Cẩu Tham Khảo (`HookEnvelopeEngine.js` + `HookEnvelopeUiController.js`: `Hook SWL`, `Max Headroom`, `DAF`, `Hook Tare`)**.
  - Ghi rõ nguồn nhạc Demo **`"Freaky" — Aylex (freetouse.com)`** trên Cinema Demo HUD + bổ sung âm thanh công nghiệp thuần Web Audio 100% CC0 (`Cc0IndustrialAudio.js`) tự kích hoạt cho Enterprise.
  - Mở miễn phí toàn bộ tính năng 3D cốt lõi cho cộng đồng (gỡ Trial 24h banner & watermark đỏ màn hình) và định nghĩa 3 khóa thương mại B2B Enterprise; chốt cổng pháp lý tự động `test/ip_and_trademark_guard.test.js` & `test/hook_envelope_engine.test.js`.
  - Đã **KHÓA LẠI** nguyên trạng `[LOCK-02]`, `[LOCK-03]`, `[LOCK-06]`.
- **Bước tiếp theo:** Trình Founder nghiệm thu Giai đoạn 1 (có thể chốt về `main` bằng `./scripts/manual_chot_ban.ps1` nếu ưng ý) và chờ lệnh triển khai **Giai đoạn 2 (Cẩm nang Học thuật 2D Công khai `/academy/` & `/vi/cam-nang/`)**.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới / sửa ở Giai đoạn 1 (`EngineeringDisclaimer.js` 36L, `NeutralBrandAliases.js` 70L, `HookEnvelopeEngine.js` 106L, `HookEnvelopeUiController.js` 125L, `Cc0IndustrialAudio.js` 90L, `DemoHudOverlay.js` 189L, `DemoDirector.js` 243L, `hook_envelope_engine.test.js` 115L, `ip_and_trademark_guard.test.js` 69L) đều `<= 250` dòng, mở đầu `// @purpose`, không sinh `patch*.js`.
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI không import DOM/Three.js; chỉ mở có kiểm soát `[LOCK-02]`, `[LOCK-03]`, `[LOCK-06]` theo duyệt của Founder rồi đã khóa lại; `0` chạm `[LOCK-01]`, `[LOCK-04]`, `[LOCK-05]`) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`99/99` file Vitest (`571/571` tests)**, `npm run build` (13 trang), `npm run check:dist` và kiểm thử thực tế 5/5 hạng mục trên trình duyệt (`http://localhost:5173/app/` & `/vi/`) đều xanh 100%.
