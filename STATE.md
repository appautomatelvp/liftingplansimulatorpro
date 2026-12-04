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
- **ĐÃ HOÀN TẤT TRỌN BỘ SAFELIFT3D 3.1 + 3.1B (`auto_memory/PLAN.md` — 0 chạm `[LOCK-01..06]`):**
  - **SafeLift3D 3.1C (4/4 lỗi vừa khắc phục & kiểm chứng Chromium thật):** (1) Mặc định khởi động **Ẩn Hết** toàn bộ `displayOptions` (`showCADEdges/showCoG/showRuler/showGroundAngle = false`, `showSlingAngleGizmo = 'off'`, gỡ `checked` ở `app/index.html`); (2) Đồng nhất 100% **CAD Edges** trên mọi lưới `.glb` (nâng ngưỡng đỉnh `65k`, bỏ qua stencil trong suốt, tự tạo khi bật trong `DisplayOptionsSyncBinder.js` & async `.glb` trong `IsoContainerCargoBuilder.js`); (3) Triệt tiêu **0 mm xuyên thấu** trên Flat Rack gập vách (`collapsed`) + OOG (dùng `measuredDeckTopY` + độ dày mái bạt OOG `+0.09 m`, luôn định tuyến cáp dưới vòng ngoài OOG trong `draw_update.js`, giữ collider OOG trong `UnifiedOogAndBeamSync.js` và tự kéo dài cáp dưới vượt nóc hàng); (4) Mở rộng Cẩm nang `/vi/cam-nang/` & `/academy/` đủ **17 khối kiện hàng 3D** kèm **17 ảnh tĩnh 2D góc chéo 3/4 chụp từ mô hình 3D thật** (`public/images/cargo-thumbs/*.png`, `0 KB` WebGL lúc tải, bấm vào ảnh xoay 3D tương tác).
  - **SafeLift3D 3.1B (4/4 bước hoàn tất & kiểm thử thực tế trên Chromium):** (1) Gỡ sạch texture rỉ sét/bụi bặm & `bare_wear` trên 23 `.glb` (`stripContainerWeathering` trong `IsoContainerGlbLoader.js`) cho vỏ sơn mịn sạch mượt GPU; (2) Thêm cache `_proceduralEnvCache` trong `EnvironmentManager.js` + chuyển tiếp ánh sáng mượt `0.75s` (`DemoTimeLapseSky.js`/`DemoSmoothTransitions.js`) + làm mềm camera `0.85s` (`DemoCameraRig.js`) & gom tắt overlay 1 lượt (`DemoSceneActions.js`) khử giật cục khi chuyển cảnh Demo; (3) Chuẩn hóa đủ 3 mã Container Lạnh ISO (`22R1` 20ft, `42R1` 40ft tiêu chuẩn `12.192×2.438×2.591 m`, `45R1` 40ft HC `2.896 m` → tổng **17 mã ISO / 23 `.glb`**) đồng bộ 2 chiều UI; (4) `SmartContainerColorPolicy.js` (bỏ chọn màu tự do, khóa Reefer chỉ trắng/bạc phản nhiệt, chủ động chỉ mở màu sáng & tự đổi màu nổi bật trên nền tối, mở màu đậm tương phản trên nền sáng).
  - Trước đó: SafeLift3D 3.1 (6/6 Pha) & 3.0 Giai đoạn 5 (Dual-Hook Tandem/Upending) đã hoàn tất trên nhánh nháp `draft/safelift3d-3-0-phase5-dual-hook-143004122026`.
- **Bước tiếp theo:** Chờ Founder trải nghiệm thực tế và xác nhận khi nào chốt bản về `main` + triển khai bản chính thức lên `safelift3d.com`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới ở SafeLift3D 3.1 (`IsoContainerCatalog.js`, `IsoContainerGlbLoader.js`, `OpenTopDynamicTarpMesh.js`, `ContainerPaintAndContrast.js`, `IsoContainerSelectorUi.js`, `academy_3d_viewer.js`, `academy_3d_viewer_ui.js`, `academy_3d_viewer.css`, `iso_containers_glb_upgrade.test.js`) đều `<= 250` dòng, mở đầu `// @purpose`, không sinh `patch*.js`.
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI; `0` chạm `[LOCK-01..06]` trong cả 6 Pha) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`104/104` file Vitest (`590` tests)**, `npm run build` (15 trang HTML + lazy chunk `academy_3d_viewer`), `npm run check:dist` và kiểm thử thực tế trên trình duyệt (Part A `/app/` 6/6 + Part B `/vi/cam-nang/` 6/6, `0` lỗi console) đều xanh 100%.
