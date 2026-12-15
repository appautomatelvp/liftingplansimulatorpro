# 01 — TỔNG QUAN DỰ ÁN, KIẾN TRÚC, HỢP ĐỒNG DỮ LIỆU & LUẬT BẤT BIẾN

## 1. Hồ sơ sản phẩm
- **Tên dự án:** **LIFTING PLAN SIMULATOR PRO (`SafeLift3D`)** — hiện tại mốc **`v8.0`**.
- **Định vị 3.0:** Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định thiết bị, Custom 3D Asset qua `/studio/`, xuất PDF Method Statement mang thương hiệu doanh nghiệp).
- **Đối tượng sử dụng:** Kỹ sư lập phương án nâng hạ (*Appointed Person / Rigging Engineer*), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.
- **Giai đoạn vận hành:** `PRODUCTION` (đã triển khai live trên web; làm việc trên nhánh nháp `feat/*` hoặc `draft/*`, chỉ merge `main` sau khi Founder nghiệm thu trực quan).

## 2. Công nghệ & Các trang (Routes) chính
- **Frontend & 3D:** Vite `6.4.6` (Multi-Page App), Three.js `r170` (`SRGBColorSpace`, `ACESFilmicToneMapping`), Tailwind CSS `3.4`.
- **Vật lý 3D:** `@dimforge/rapier3d-compat` `0.21` (WASM Single-World 6-DOF + CCD + Compound Colliders) kết hợp XPBD cho cáp mềm & `cannon-es` (adapter dự phòng).
- **Backend / SaaS:** Firebase Auth + Firestore (`firestore.rules` chặt) + Firebase App Check (`ReCaptchaEnterpriseProvider`).
- **Kiểm thử tự động:** Vitest `4.1` (**101 file**, >560 test) + Playwright `1.65` (chạy song song 4 worker trên Intel Arc GPU ở độ phân giải chuẩn **Full HD `1920×1080`**).
- **Các Route chính:**
  - `/`, `/vi/` — Trang giới thiệu & SEO/GEO (`JSON-LD @graph`, `llms.txt`, 0 PII).
  - `/app/` — Không gian mô phỏng nâng hạ 3D chính (Workspace 16:9 + 6 Tab + Floating Smart Rigging Dock + Failure Lab + Cinema Demo 8 Hồi).
  - `/academy/`, `/vi/cam-nang/` — Cẩm nang học thuật 3D miễn phí 100% gồm 3 Tab: *Container ISO 35 mã & Anatomy Inspector*, *Project Cargo*, *Phòng Lab 6 Dòng Ngáng STS*.
  - `/studio/` — Xưởng tạo Custom 3D Asset (`model.glb + manifest.json`, tách chunk riêng `~41 kB` không làm phình `/app/`).
  - `/gallery/`, `/vi/thu-vien-mau/`, `/tools/*`, `/vi/cong-cu/*` — Thư viện phương án mẫu & bộ công cụ tính toán nâng hạ tĩnh.
  - `/admin/` — Quản trị gói cước 4 tầng (`free / trial / pro / enterprise`), khóa tính năng & audit logs.

## 3. Phân tầng kiến trúc & Physics Quarantine
Luồng phụ thuộc 1 chiều nghiêm ngặt: **`ui / graphics → rigging / sim → core`**:
- **`src/core/` (Physics Quarantine — Vùng Cách Ly Vật Lý):** Thuần JavaScript + hệ đơn vị **SI (`m, kg, s, N, rad`)**. **CẤM TUYỆT ĐỐI** import `three`, `window`, `document` hay bất kỳ API DOM/WebGL nào vào `src/core/`.
- **`src/rigging/`:** Tầng cầu nối vật lý đa vật thể Rapier3D (`UnifiedPhysicsRuntime`, `UniversalSolidColliderSync`, `TransportMultibodyPhysics`, `TwoWayCableCoupler`, `DynamicRuptureHandler`, `CableArcLengthGuard`, `SlackCatenaryArc`) và hệ phá hủy có cấu trúc (`src/rigging/destruction/*`).
- **`src/graphics/`:** Chỉ làm nhiệm vụ dựng hình, chất liệu PBR, ánh sáng, bóc tách `.glb` (`SceneRenderer`, `PBRMaterialFactory`, `TransportRigBuilder`, `ConcaveGlbSubMeshSplitter`, `sts/*`, `pbr/*`). Bắt buộc `dispose()` sạch VRAM khi hủy cảnh.
- **`src/sim/`:** Bộ runtime mô phỏng ghép theo hợp đồng `src/sim/manifest.js` (`architecture:gate` kiểm tra thứ tự nạp 28 part & 6 shim 7 dòng).
- **`src/ui/` & `src/academy/` & `src/studio/` & `src/saas/`:** Giao diện, trình diễn Demo, Cẩm nang, Xưởng Studio, phân quyền SaaS & thanh toán.
- **`src/debug/`:** Hệ giám sát 3D thời gian thực (`AaaSceneRealityWatchdog`, `AaaWatchdogRules`, `AaaSubMeshAndJointAuditor`, `AaaDestructionQaProbe`, `AaaUniversalPhysicsOracle`) — chỉ kích hoạt khi có `?aaa_probe=1`, **0% chi phí FPS** khi người dùng chạy thường.

## 4. Hợp đồng dữ liệu (Backward-Compatible 100%)
- **Firestore Collections (`firestore.rules`):**
  - `users/{uid}` (`role`, `tier`, `status`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `entitlementOverrides`).
  - `users/{uid}/equipment/{itemId}` (thiết bị cá nhân, `schemaVersion: 1`).
  - `users/{uid}/liftPlans/{itemId}` (phương án nâng hạ, `snapshot` JSON `<= 48 KB`).
  - `users/{uid}/customCargos/{itemId}` (kiện hàng tự lắp ghép từ Cargo Composer, `<= 48 KB`).
  - `users/{uid}/meta/usage` (giới hạn ghi `DAILY_WRITE_LIMIT = 200`).
  - `sharedPlans/{shareId}` (link xem trước 3D chỉ đọc `/share/:id`, ẩn PII, `<= 48 KB`).
  - `system_config/tier_entitlements`, `system_config/feature_locks`, `config/featureFlags`, `trial_devices/{fpHash}`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage Keys:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.
- **Quy tắc ghi dữ liệu:** Mọi thao tác ghi Firestore đi qua `prepareFirestorePayload()` (`src/utils/firestoreSanitize.js`), cấm lưu Base64 ảnh/3D `> 30 KB` vào Firestore; `localStorage` đi qua `localDataStore.js`.

## 5. Ma trận Khóa File `[LOCK-01..06]` (BẤT KHẢ XÂM PHẠM)

| Mã Khóa | Đường dẫn bảo vệ | Vai trò cốt lõi | Quy định |
| :--- | :--- | :--- | :--- |
| **LOCK-01** | `src/core/physics-world/*` (`PhysicsWorldManager`, `RapierBackend`, `CannonBackend`, `FixedStepLoop`, `ConstraintGraph`, `IPhysicsBackend`, `Units`, `RiggingMultibodyBridge`, `RiggingCompoundColliders`) | Lõi Rapier3D WASM bước cố định `1/60s` (`substeps=8`, `registerDynamicEntity`, `collectBodyContactPairs`, Hard Floor Guard) | **KHÓA CỨNG.** Đã có sẵn API mở rộng để tầng `src/rigging/` gọi. Cấm sửa trực tiếp khi chưa có lệnh mở khóa riêng. |
| **LOCK-02** | `src/core/standards/*` (`RiggingRuleEngine`, `wireRope`, `chain`, `slingAngle`, `belowTheHook`, `hardware`, `steelGrades`, `syntheticSling`) | Công thức tính lực căng, góc sling, hệ số an toàn cáp/xích/ma ní | **KHÓA CỨNG.** |
| **LOCK-03** | `src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` | Bảng tải cẩu, áp lực nền chân chống, giải cáp & biến dạng thép | **KHÓA CỨNG.** |
| **LOCK-04** | `firestore.rules` | Luật bảo mật & phân quyền Firestore Production | **KHÓA CỨNG.** Cấm nới lỏng quyền. |
| **LOCK-05** | `src/sim/manifest.js` & 6 shim (`src/sim/{physics,session,cargo,library,gear,rigging}.js`) | Hợp đồng lắp ghép runtime mô phỏng (`architecture:gate`) | **KHÓA CỨNG.** |
| **LOCK-06** | `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js` | Giáp chống rò rỉ dữ liệu, lưu trữ an toàn & công cụ SEO tĩnh | **KHÓA CỨNG.** |

## 6. Luật cứng về Mã nguồn, Pháp lý IP 3.0, Hiệu năng & UI/UX
1. **Kích thước file:** Mọi file code mới hoặc chỉnh sửa phải **`< 245–250` dòng** và mở đầu bằng `// @purpose: <công dụng tiếng Việt>`. File cũ `> 300` dòng chỉ được gắn hook mỏng `<= 15` dòng (hoặc tách module mới theo Strangler Fig). **Cấm tạo script vá tạm** (`patch*.js`, `fix*.js`, `temp*.js`).
2. **Pháp lý & IP 3.0 (0% thương hiệu hãng thứ 3):** Tuyệt đối cấm xuất hiện tên thương hiệu hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`, `Maersk`, `MSC`, `CMA CGM`, `COSCO`, `Evergreen`, `Hapag-Lloyd`, `Caterpillar`...) trong UI, HTML, PDF, tên file hiển thị và tài liệu. Dùng tên kỹ thuật trung tính.
3. **Tiêu chuẩn kỹ thuật:** Chỉ định vị là **Engineering Reference Calculation** kèm `EngineeringDisclaimer.js`, tuyệt đối không tuyên bố *"Compliant / Certified with ASME/DNV/EN/ISO"*.
4. **Âm thanh & PDF:** Giữ credit nhạc Demo `"Freaky" — Aylex (freetouse.com)` miễn phí cộng đồng; bản Enterprise dùng Web Audio CC0 (`Cc0IndustrialAudio.js`, `PhysicsImpactAudio.js`). Bản Free được xuất PDF có Watermark chéo `SafeLift3D Community`.
5. **Hiệu năng 60 FPS & GPU Adaptive (3A):** `shadowCasters < 900`, Zero-Alloc trong vòng lặp `requestAnimationFrame`, tiết lưu DOM HUD `<= 10 Hz` khi chạy Demo, tự hạ bậc chất lượng nếu FPS `< 45` kéo dài `> 2.0 s`.
6. **UI/UX Popup 3D:** Không che kín viewport 3D (`max-width <= 860px` cho thư viện, `<= 360px` cho popover); ô nhập số ngắn xếp lưới 2–4 cột (`<= 240px`), nút gọn `30–34px`; khung preview 3D tỷ lệ `16:10` tự gọi Frustum Auto-Fit; song ngữ VI/EN 100% không trộn chữ.
7. **Cấm vật lý giả:** Mọi động học thân cứng qua **Rapier3D WASM**, dây mềm qua **XPBD**; cấm dùng `mesh.position.lerp` diễn hoạt giả rơi/lắc/đứt cáp/nâng hạ.
