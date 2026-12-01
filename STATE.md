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
- **Mục tiêu hiện tại:** Đã hoàn tất trọn gói đợt **STS RAM/Bromma Precision (0mm Twistlock Contact, Integrated Headblock & Exact ISO 2.438m Envelope)** trên nhánh `feat/horizon-clouds`: (1) `Gắp trực tiếp` dính khít `0.000 m` (`|twistlockBottomY - cargoRoofY| <= 0.005 m` xuyên suốt `0->5->0 m`, `0.0°` nghiêng); (2) `Đấu cáp 4 nhánh` tính chính xác `tautBeamY = cargoRoofY + L0 + 0.34`, Kéo/Hạ êm không giật ngang (`|vx|,|vz| < 0.5 m/s`) và khóa định tâm trục Trolley chống trôi ngang `< 1.5 m` sau cắt 1 cáp dưới; (3) Headblock (4 cụm puly đôi cỡ lớn + lan can vàng + 4 chốt khóa) gắn liền trực tiếp lên đỉnh khung giữa Spreader (`gap <= 0.15 m`) với 8 sợi cáp tời đứng chạy thẳng lên Trolley; (4) End-Beam chuẩn ISO `outerW <= 2.438 m` (0 mm lòi cạnh ở cả 20ft `6.058 m` & 40ft `12.192 m`) + màu RAM vàng `#E5A910`, thép xám `#2D333B`, sọc đen-vàng và 4 Flipper đỏ-trắng bản lề gọn.
- **Bước tiếp theo:** Founder bấm `F5` kiểm thử thực tế trên `http://localhost:5173/app/` với Ngáng **STS Container Spreader** ở cả `Gắp trực tiếp` và `Đấu cáp 4 nhánh`: (1) soi sát 4 góc Twistlock ở `Gắp trực tiếp` thấy áp khít mặt nóc container `0mm` suốt lúc Kéo/Hạ; (2) nhìn cụm Headblock thấy ngồi trực tiếp trên đỉnh Spreader với 4 cụm puly lớn + lan can vàng và 8 cáp thẳng đứng lên Trolley; (3) soi mép End-Beam khớp 100% 4 góc container không lòi cạnh; (4) sửa `L0` ở `Đấu cáp 4 nhánh`, bấm Kéo/Hạ và cắt 1 cáp dưới thấy không giật bắn cáp & không trôi ngáng. Khi hài lòng, chạy `./scripts/manual_chot_ban.ps1` để chốt bản ổn định về `main`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Tất cả các file mới/vừa sửa trong đợt này đều dưới 250 dòng (không đụng `beams_seed.js` / `hoist_contacts.js`, chỉ hook mỏng `<= 8` dòng ở `specialty_meshes.js`), có `@purpose`, không sinh ra file `patch*.js`/`fix.js` nào.
- [x] Không vi phạm Physics Quarantine (`/src/core/` không import DOM/Three.js, không đụng `[LOCK-01..06]`) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` để cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ 88 file test (`512/512` tests, gồm 3 Golden Tests `sts_ram_bromma_precision.test.js`), Playwright `unified-physics` (`4/4` viewport), `npm run build` và `npm run check:dist` đều chạy khớp 100%.
