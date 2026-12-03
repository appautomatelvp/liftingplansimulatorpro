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
- **Mục tiêu hiện tại:** Đã hoàn tất **Nâng Cấp Chuẩn Mô Phỏng Vật Lý AAA (Khớp Nối Xích/Móc EN 818-2, Cáp Đứt Segment-CCD & Cinematic Demo Mượt Tuyệt Đối)** trên nhánh `feat/horizon-clouds`:
  - **Khớp nối Xích/Móc EN 818-2 (`ChainLinkInterlockMath.js` 203L, `SharedSlingGeometries.js` 121L):** Tiếp xúc thép-thép `r_M + r_C` trên cung đáy Master Link, xòe đều nhánh cáp chống chồng chập `>= 2.4*r_C`, chuẩn kích thước mắt xích EN 818-2 (`innerLen=3d, innerWidth=1.35d, outerLen=5d, pitch=2.94d`), khung Parallel Transport (Bishop) xoay luân phiên `0°/90°` với mắt 0 vuông góc `90°` khóa nối đỏ.
  - **Cáp đứt Segment-CCD & Đàn hồi (`BrokenCableSegmentCCD.js` 179L, `BrokenCableWhipXPBD.js` 246L, `BrokenCableStubDynamics.js` 215L):** Swept CCD cả nút lẫn trung điểm đoạn dây theo OBB (`margin = r + 0.025m`), nảy đàn hồi `e=0.28`, ma sát trượt `mu=0.45` và ngủ `< 0.04 m/s`.
  - **Cinematography Demo Mượt Tuyệt Đối (`DemoCameraRig.js` 204L, `DemoSmoothTransitions.js` 145L, `DemoSceneActions.js` 244L, `MainAnimationLoop.js` 195L):** Khóa cứng không reset kiện hàng người dùng (`window.resetToInitialPreLiftState`), Camera Frustum-Fit Box3 (`bottomPadding=14%`), S-Curve nâng hạ `<= 0.7 m/s` (`<= 0.025m/frame`), đồng bộ thứ tự `Vật lý → Camera → updateMatrixWorld → Nhãn 2D translate3d`.
- **Bước tiếp theo:** Founder bấm `F5` trên `http://localhost:5173/app/`, phóng cận cảnh `Camera ▼ → Móc cẩu` kiểm tra 2 khóa nối đỏ tách đều + xích EN 818-2 lồng móc 90°, rồi đổi sang kiện `ISO 40ft` hoặc `Transformer` bấm **`🎬 Demo`** kiểm tra Frustum-Fit, nâng hạ S-Curve mượt, nhãn 2D không giật và `Esc` giữ nguyên kiện hàng! Khi hài lòng, chạy `./scripts/manual_chot_ban.ps1` để chốt bản ổn định về `main`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file tạo mới / chỉnh sửa (`ChainLinkInterlockMath` 203L, `SharedSlingGeometries` 121L, `BrokenCableSegmentCCD` 179L, `BrokenCableWhipXPBD` 246L, `BrokenCableStubDynamics` 215L, `MainAnimationLoop` 195L, `DemoCameraRig` 204L, `DemoDirector` 217L, `DemoSceneActions` 244L, `DemoSmoothTransitions` 145L, `DemoTimeLapseSky` 79L, `DemoTimelineScript` 167L, `chain_interlock_and_whip_ccd.test.js` 137L, `demo_mode_beat_sync.test.js` 210L) đều `<= 250` dòng, mở đầu bằng `// @purpose`, không sinh file `patch*.js`/`fix.js`.
- [x] Không vi phạm Physics Quarantine (`/src/core/` không import DOM/Three.js, kiểm tra `git diff` xác nhận `0` file `[LOCK-01..06]` bị đụng) và qua `npm run architecture:gate`.
- [x] Đã chạy `./scripts/auto_check.ps1` và `./scripts/auto_log.ps1` để cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md`.
- [x] Toàn bộ **`96/96` file Vitest (`553/553` tests)**, `npm run build`, `npm run check:dist` và kiểm thử trực quan 3D cận cảnh Móc–Xích + Demo `ISO 40ft` trên trình duyệt đều xanh 100%.
