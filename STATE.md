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
- **ĐÃ HOÀN TẤT TRỌN BỘ SAFELIFT3D 3.2 (`auto_memory/PLAN.md` — 6/6 Pha ✅, 0 chạm `[LOCK-01..06]`):**
  - **Thư viện 10 Họ · 35 Mã ISO · 46 file `.glb` v8.0 nguyên bản** (tách gọn `src/core/iso/IsoSpecsStandard.js` + `IsoSpecsSpecial.js` + `IsoContainerCatalog.js`, kiểm toán 46/46 file `minY=0`, trục `X`, `0%` thương hiệu thứ 3).
  - **Khóa cứng kích thước nguyên bản ISO 668 (`IsoDimensionLockHelper.js` + `DimensionsAndOogSteppersBinder.js` + `CargoIsoAndOogActions.js`):** Khi chọn bất kỳ mã nào trong 35 Container ISO, toàn bộ thanh kéo, ô số, nút `+/-` và preset `L/W/H` đều bị khóa nguyên bản kèm huy hiệu `🔒 Khóa chuẩn ISO 668`; chỉ mở khóa tự do cho 8 khối Hàng Dự Án phi-ISO.
  - **Vật lý & Màu sắc chuyên biệt 35 mã:** Nạp `42R1` nguyên bản, bù trừ bản lề `+28 mm` cho Open Side (`22G3/45G3`), bạt động `40×18` mở rộng cho Half-Height `28U1`, Hard-Top (`22U6/42U6/45U6`) `ClosedRoof/OpenRoof`, Fixed-End FR (`22P1/42P1`), Platform (`29P0/42P0`), Pallet-Wide (`4EG1/LEG1` phủ bì `2.500 m` / bước gù `2.438 m`), Offshore `12G1` (`2.991 m`), khóa trắng phản nhiệt 4 mã Reefer (`22R1/42R1/45R1/L5R1`), và **bảo vệ thân bồn trắng/inox cho ISO Tank (`22T6/22T8/42T6`)** chỉ sơn khung thép `corten_paint`.
  - **Tab 1 §1.1 & Cẩm nang 2D/3D:** Tái cấu trúc Tab 1 thành `1.1A (10 Họ · 35 Mã ISO)` + `1.1B (8 Khối Hàng Dự Án)`; Cẩm nang (`/vi/cam-nang/` & `/academy/`) đủ **23 thẻ kiện hàng** phủ trọn 35 mã ISO + 8 Hàng Dự Án, kèm **23 ảnh tĩnh 2D góc 3/4 chụp từ `.glb` thật** và trình xem 3D hỗ trợ đủ 3 kiểu công tắc biến thể (`WithTarp/NoTarp`, `ClosedRoof/OpenRoof`, `Erected/Collapsed`).
  - **Bảo toàn 100% thành quả 3.1B & 3.1C:** Vỏ sạch mịn không rỉ sét, Demo 60 FPS mượt, Mặc định Ẩn Hết, CAD Edges đồng nhất, 0 mm xuyên OOG Flat Rack.
- **Bước tiếp theo:** Chờ Founder trải nghiệm thực tế trên `http://localhost:5173` và xác nhận khi nào chốt bản về `main` + đẩy lên bản chính thức `safelift3d.com`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới ở SafeLift3D 3.1 (`IsoContainerCatalog.js`, `IsoContainerGlbLoader.js`, `OpenTopDynamicTarpMesh.js`, `ContainerPaintAndContrast.js`, `IsoContainerSelectorUi.js`, `academy_3d_viewer.js`, `academy_3d_viewer_ui.js`, `academy_3d_viewer.css`, `iso_containers_glb_upgrade.test.js`) đều `<= 250` dòng, mở đầu `// @purpose`, không sinh `patch*.js`.
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI; `0` chạm `[LOCK-01..06]` trong cả 6 Pha) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`104/104` file Vitest (`590` tests)**, `npm run build` (15 trang HTML + lazy chunk `academy_3d_viewer`), `npm run check:dist` và kiểm thử thực tế trên trình duyệt (Part A `/app/` 6/6 + Part B `/vi/cam-nang/` 6/6, `0` lỗi console) đều xanh 100%.
