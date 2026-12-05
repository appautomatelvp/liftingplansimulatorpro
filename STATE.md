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
| Vercel (Account / Team / Project) | appautomatelvp-7563 / team_koxBm6NR0V5l4mKd72zroDwj / prj_8ZakUgX3ekEA6gvFZMnTn9BydMft |
| Cloudflare (Email / Account / Pages Project) | appautomate.lvp@gmail.com / safelift3d (nối GitHub, production branch `main`; xác minh qua API vì máy chưa cài wrangler) |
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
| **LOCK-01** | `/src/core/physics-world/*` (`PhysicsWorldManager.js`, `RapierBackend.js`, `CannonBackend.js`, `FixedStepLoop.js`, `ConstraintGraph.js`, `IPhysicsBackend.js`, `Units.js`) | Lõi vật lý & vòng lặp bước cố định `1/60s` | `[LOCKED]` - Founder đã duyệt mở có kiểm soát 2 file `RiggingMultibodyBridge.js` & `RiggingCompoundColliders.js` cho Pha 2–3 v4.0 (pass 100% Golden Tests) |
| **LOCK-02** | `/src/core/standards/*` (`RiggingRuleEngine.js`, `wireRope.js`, `chain.js`, `slingAngle.js`, `belowTheHook.js`, `hardware.js`, `steelGrades.js`, `syntheticSling.js`) | Công thức tiêu chuẩn cáp, xích, góc sling ASME B30.9 | `[LOCKED]` - Cấm đổi công thức khi chưa có lệnh |
| **LOCK-03** | `/src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` | Tính toán bảng tải cẩu, áp lực nền & giải cáp vật lý | `[LOCKED]` - Đã qua kiểm chứng 308 test |
| **LOCK-04** | `/firestore.rules` | Luật bảo mật Firestore nghiêm ngặt hiện có của dự án | `[LOCKED]` - Không tự ý nới lỏng rule |
| **LOCK-05** | `/src/sim/manifest.js` & các shim `/src/sim/{physics,session,cargo,library,gear,rigging}.js` | Hợp đồng lắp ghép runtime mô phỏng (`architecture:gate`) | `[LOCKED]` - Giữ nguyên thứ tự nạp |
| **LOCK-06** | `/src/utils/firestoreSanitize.js`, `/src/utils/localDataStore.js` | Bộ giáp lọc `undefined`/bí mật trước khi ghi Firestore & chống tràn 5MB `localStorage` | `[LOCKED]` - Bắt buộc đi qua khi lưu dữ liệu |

---

## 4. CÔNG VIỆC ĐANG LÀM DỞ (ONGOING WORK)
- **✅ ĐÃ HOÀN TẤT TRỌN BỘ 3/3 PHA ĐẠI TU SAFELIFT3D V4.0–V4.2 (`feat/safelift3d-v4-aaa-upgrade` — xanh 6/6 Cổng Kiểm Chứng, `0` chạm `[LOCK-02..06]`):**
  - **Pha 1 (v4.0):** Hệ thống token `unified_popup_system.css` (`177` dòng, Dark Studio + Light CAD) & `UnifiedPopupOverhaulController.js` (Split-Pane `<= 840px`, Preview `4:3` Frustum Auto-Fit + 4 góc xoay nhanh, ẩn `(alias)`, gợi ý Kiện hàng vs Phụ kiện treo, sạch 100% VI/EN).
  - **Pha 2 (v4.1):** Lõi chuẩn Lego thuần SI (`AssetManifestSchema.js`, `PortCompatibilityEngine.js`), mở có kiểm soát `[LOCK-01]` `RiggingCompoundColliders.js` (`248` dòng), `ManifestAssetRuntimeLoader.js`, và route độc lập `/studio/` 5 trạm tách chunk riêng (`27.68 kB`, `0 KB` phình vào `/app/`).
  - **Pha 3 (v4.2):** Đồ họa thích ứng GPU `AaaPostAndHdriRig.js` (`3A`, `window.SafeLiftGraphics`, `sheen` sợi vải trên `PBRMaterialFactory.js`), `MaterialFrictionMatrix.js` (6 cặp khô/mưa ướt + giảm bền $D/d$), `RealHitchAndGear3D.js` (Pa-lăng/Lót góc 3D + Tagline lực đơn phương thật + Waypoint HookTarget), mở có kiểm soát `[LOCK-01]` `RiggingMultibodyBridge.js` (`249` dòng, `hook_block_2`), `DynamicMeshDentingEngine.js` (móp theo $\sigma_y$ + khôi phục Reset), `PhysicsImpactAudio.js` (âm thanh CC0), và khóa Luật PDF Free (`4A`) `evaluatePdfExportPolicy` trong `RiskAssessmentReport.js`.
  - **Final Gate 6/6:** `architecture:gate` PASS, `ip_and_trademark_guard` `5/5`, `golden_physics_invariants` `8/8`, FULL Vitest **`106/106` (`603/603` tests)**, `vite build` (`7.42s`) + `check:dist`, và Playwright Chromium `e2e/safelift3d_v4_aaa.spec.js` **`3/3 passed`** (`0` lỗi console).
- **Bước tiếp theo:** Chờ Founder nghiệm thu thực tế `/app/` và `/studio/`, sau đó chạy `./scripts/manual_chot_ban.ps1` để chốt bản v4.0 về `main`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới ở SafeLift3D 3.1 (`IsoContainerCatalog.js`, `IsoContainerGlbLoader.js`, `OpenTopDynamicTarpMesh.js`, `ContainerPaintAndContrast.js`, `IsoContainerSelectorUi.js`, `academy_3d_viewer.js`, `academy_3d_viewer_ui.js`, `academy_3d_viewer.css`, `iso_containers_glb_upgrade.test.js`) đều `<= 250` dòng, mở đầu `// @purpose`, không sinh `patch*.js`.
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI; `0` chạm `[LOCK-01..06]` trong cả 6 Pha) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`104/104` file Vitest (`590` tests)**, `npm run build` (15 trang HTML + lazy chunk `academy_3d_viewer`), `npm run check:dist` và kiểm thử thực tế trên trình duyệt (Part A `/app/` 6/6 + Part B `/vi/cam-nang/` 6/6, `0` lỗi console) đều xanh 100%.
