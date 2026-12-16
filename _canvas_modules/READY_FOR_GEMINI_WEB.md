# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-16 22:20 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-16 22:20)
- **Ngăn xếp chính:** Three.js 3D + Tailwind CSS + Vite + Firebase
- **Thư viện runtime:** @dimforge/rapier3d-compat@^0.21.0, cannon-es@^0.20.0, firebase@^13.3.0, three@^0.170.0
- **Công cụ build/style:** postcss@^8.4.49, tailwindcss@^3.4.17, vite@^6.4.6, vitest@^4.1.12
- **CDN khi preview trên Canvas:** Nhúng đúng phiên bản khớp danh sách trên qua `esm.sh` / `unpkg` / `jsdelivr` để không lệch API khi ghép.
<!-- AUTO_TECH_END -->

## 3. Hệ thống thiết kế (Design Tokens)
- **Chế độ màu:** `[Light / Dark — cập nhật theo CSS thực tế]`
- **Bảng màu chính:** Primary `#2563EB` · Secondary `#0F172A` · Accent `#10B981` · Surface `#F8FAFC` · Border `#E2E8F0` · Danger `#EF4444`
- **Font chữ:** `'Inter', system-ui, sans-serif` (số liệu dùng `tabular-nums`)
- **Bo góc & Phong cách:** Card `rounded-xl` (`12px`), Button `rounded-lg` (`8px`, cao tối thiểu `44px` thân thiện mobile), bóng đổ nhẹ tinh gọn.

## 4. Hợp đồng dữ liệu (Data & Event Contracts)
- **Thực thể cốt lõi (JSON):**
  - `AppItem`: `{ id: string, name: string, amountVnd: number, status: 'active' | 'archived', updatedAt: string }`
- **Quy ước đặt tên:** Biến/hàm `camelCase`, tiền VND dùng số nguyên đồng, ngày hiển thị `DD/MM/YYYY`, sự kiện đầu ra trả object chuẩn qua callback `onChange(payload)` / `onSubmit(payload)` / `onClose()`.

## 5. Chuẩn cấu trúc file HTML bắt buộc (HTML Module Contract)
Mọi file `.html` sinh ra trên Gemini Canvas **BẮT BUỘC** tuân thủ đúng 4 quy tắc sau:
1. **Khai báo đầu file (`MODULE_META`):** Đặt ngay dòng đầu tiên:
   ```html
   <!-- MODULE_META
   name: ten-module-khong-dau
   targetSlot: vi-tri-du-kien-nhung (VD: tab-bao-cao | modal-them-moi | viewport-3d)
   externalLibs: ["ten-thu-vien@phien-ban"]
   inputs: { data: "Array", theme: "light|dark", readOnly: "boolean" }
   outputs: ["onSave(payload)", "onSelect(id)", "onClose()"]
   -->
   ```
2. **Ngăn cách rạch ròi 2 vùng bằng comment cố định:**
   - Vùng lõi (AI sẽ port sang dự án): từ `// === [START CORE MODULE] ===` đến `// === [END CORE MODULE] ===`. Chứa toàn bộ logic, render, state, 3D; nhận mọi tùy chỉnh qua **1 object `config` duy nhất** (`mountModule(containerEl, config)`), **KHÔNG hardcode ID thẻ HTML bên ngoài**.
   - Vùng xem thử (AI sẽ bóc bỏ hoàn toàn khi ghép): từ `// === [START CANVAS PREVIEW SHELL] ===` đến `// === [END CANVAS PREVIEW SHELL] ===`. Chỉ chứa mock data, thanh test nhỏ và lệnh gọi `mountModule(...)` để chạy thử trên Canvas.
3. **Cô lập CSS (Scoped CSS):** Mọi rule CSS phải bọc dưới 1 class gốc riêng (VD: `.cm-ten-module ...`). **TUYỆT ĐỐI KHÔNG** ghi đè style toàn cục (`body`, `html`, `*`, `:root`).
4. **Dọn tài nguyên:** Nếu có `setInterval`, `requestAnimationFrame`, listener hoặc Three.js renderer, `mountModule` phải trả về hàm `destroy()` để dọn sạch khi đóng module.

---
## PHỤ LỤC A — BỐI CẢNH DỰ ÁN HIỆN TẠI (`auto_memory/CONTEXT.md`)
# Ngữ cảnh dự án (AI đọc ĐẦU TIÊN, giữ ≤ 80 dòng & ≤ 12 KB, cập nhật khi có quyết định mới)

## 1. App này là gì
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.2` — AAA Mechanical, Fleet Suspension, ISO Geometry Markings & Port Quay Realism trên nền `v9.1`)**
- Định vị 3.0: Nền tảng mô phỏng vật lý 3D giáo dục & tham khảo kỹ thuật **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định, Custom 3D Asset `/studio/`, PDF Method Statement thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án nâng hạ (Appointed Person / Rigging Engineer), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Three.js r170 + Rapier3D WASM / XPBD + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Firebase (`[REDACTED_ACCOUNT]`, Staging: `[REDACTED_ACCOUNT]-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết ở `auto_memory/MAP.md` & `_SEND_TO_GEMINI/03_CODEBASE_MAP.md`)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/`, `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Vật lý đa vật thể Rapier3D, cáp XPBD, phá hủy xung lực & vòng lặp mô phỏng.
- `src/saas/`, `src/ui/`, `src/app/`, `src/studio/`, `test/`, `e2e/` : Auth/Firestore, UI `/app/`, Xưởng `/studio/` (chunk riêng), kiểm thử Vitest & Playwright.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm)
- **Firestore (`firestore.rules`):** `users/{uid}` (`role`, `tier`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`), `trial_devices/{fpHash}`, `system_config/feature_locks`, `users/{uid}/equipment/{itemId}`, `users/{uid}/liftPlans/{itemId}` (`snapshot` ≤ 48 KB), `users/{uid}/customCargos/{itemId}` (`≤ 48 KB`), `sharedPlans/{shareId}` (`≤ 48 KB`), `users/{uid}/meta/usage` (`DAILY_WRITE_LIMIT = 200`), `system_config/tier_entitlements`, `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên — lịch sử cũ ở `auto_memory/HISTORY.md`)
- [2026-12-16] **V9.2 MASTER OVERHAUL 5 CHẶNG — ĐẠI TU CƠ KHÍ DƯỚI MÓC, BÁNH XE/HỆ TREO BẦU HƠI, TEM ISO HÌNH HỌC THẬT & ĐỒ HỌA BÃI CẢNG AAA `>= 40 FPS` (`feat/[REDACTED_ACCOUNT]-v9-2-aaa-mechanical-visual-realism`, `LOCK_DIFF = 0`):** (1) **Chặng 1:** `IsoMarkingEligibilityPolicy.js` (thuần SI) + `IsoBakedMarkingSanitizer.js` dò hốc lỗ càng vật lý trên 46 `.glb`, cấm tuyệt đối chữ `FORKLIFT` trên `40/45ft`/Tank/Platform/công không lỗ càng, khóa luật High-Cube `>= 2.89m` & `IMDG × Tank` (`22T8` chỉ Class 2, cấm `FOODSTUFFS × IMDG`); (2) **Chặng 2:** `FleetWheelAndAxleStandardizer.js` + `SuspensionBellowsAndLeafRig.js` đồng bộ lốp đơn/đôi `~1.050m` (`0.76–0.85m` nhóm sàn thấp/SPMT) trên `Y=0.000m`, hàn cứng gù Twistlock vào `chassisSprungGroup` (`0.0mm` lún gù), dựng bầu hơi cao su nén/phồng theo tải + nhíp lá `SKELETON_20FT` & nhún phối hợp cầu sau đầu kéo; (3) **Chặng 3:** Ma ní thép rèn tiết diện biến thiên + chốt bu-lông 4 phần + khớp bản lề 1-DOF (`<=2mm`), bẹn cáp `Teardrop Thimble` rãnh chữ U + ống bấm chì đuôi `2d`, dầm `Modular Spreader` mặt bích 10 bu-lông + `Drop-Link` lắc tự do, móc cẩu lẫy khóa lò xo + puly quay theo `ΔhookY` & khung 2 đai bẹ đỡ bụng chữ V cho `boat`; (4) **Chặng 4–5:** Mở GTAO + Bóng Mặt trời `2048` Texel-Snapped + Selective Bloom `>=0.92` + `2x MSAA` trên cả iGPU & dGPU, khóa `DPR >= 1.0` + `Anisotropy 16x`, mặt bãi bê tông cảng PBR đúc tấm `6m` + mưa ướt + sương pixel-fade `>86m` (`GroundHorizonFade.js`); xuất đủ 6 ảnh `1920×1080`, đạt **`avg 47.4 FPS`** cảnh nặng, `125/125` Vitest, `106/106` Contracts, `55/55` Pairwise, `97/97` Fleet-Pair, `24/24` Chaos Fuzzer & `4/4` AAA Watchdog PASS.
- [2026-12-16] **V9.1 BƯỚC 4 KHÓA BẢN: DIỆT TẬN GỐC NỔ XUNG LỰC / ĐỨT CÁP SỚM CINEMA DEMO CÁP MỀM + DẦM + FLAT RACK OOG + 2 XE (`feat/[REDACTED_ACCOUNT]-v9-1-iso-datum-physics`, `LOCK_DIFF = 0`):** (1) Xây dựng `FlexibleDemoMotionGuard.js` (thuần SI, `<200L`: khóa trần móc `<=21.2m`, nội suy mượt `CoG <=0.28 m/s`, giới hạn lệch tâm 40ft OOG `<18°` chống đứt đai chằng sớm, định cỡ `WLL/MBL` đủ tổng tải động `Tare + OOG + Beam` theo đúng số nhánh cáp trên thực tế 2 vs 4) & `FlexibleRigDemoStabilizer.js` (`<220L`: xóa 100% ghi đè `cargoQuat`, mở tức thời 4/4 gù rơ-moóc trước khi nâng, settle tại chỗ `0.000m` không nhảy khung khi tua nhanh HUD `Act 1..8`); (2) Sửa bán kính đường chéo 4 cáp trên `container_spreader` trong `computeAdaptiveTautHookY` & lọc mượt gia tốc đứng `STS_Cable`; (3) Khóa cứng 5 bất biến bằng `e2e/v91_flexible_oog_demo_stability.spec.js` (`<220L`), đạt `6/6` E2E Cinema Demo 1080p PASS (`57.8–60.5 FPS`), `4/4` AAA Watchdog `0` lỗi, bảo toàn `24/24` Chaos Fuzzer & `55/55` Pairwise L3.2.
- [2026-12-16] **V9.1 BƯỚC 2–3 KHÓA SỔ NỀN VẬT LÝ: ISO-DATUM SSOT, `55/55` PAIRWISE RAPIER3D THẬT, `97/97` FLEET-PAIR & `24/24` CHAOS FUZZER PASS (`feat/[REDACTED_ACCOUNT]-v9-1-iso-datum-physics`, `LOCK_DIFF = 0`):** (1) Khôi phục `public/assets/models/bus.obj` + `bus.mtl` (`car` sạch 0% thương hiệu), căn 1:1 `Collider === Mesh` qua `VehicleCargoAssetLoader.js` & `CargoSwitchStateGuard.js`; (2) Chuẩn hóa Container ISO 668/1161 (`scale = 1.000`, sai số 6 STS / 3 OHF / dầm `<= 2 mm`) làm SSOT thuần SI (`IsoFleetScaleNormalizer.js`, `TransportColliderDimensionsHelper.js`), nướng tam giác Meshopt `.glb` thật (`decode_glb_vertices_helper.mjs`), gỡ bỏ 100% trượt/cắt đỉnh lén lút trên Mesh, khóa `calibrationHash` `106/106` Contracts; (3) Nâng Pairwise L3.2 từ `30/55` lên **`55/55` ca mô phỏng Rapier3D thật** cho đủ 11 kiện hàng (`ProjectCargoContractRigBuilder.js`); (4) Triệt tiêu 3 ca xuyên khối cuối (`PlatformOogSkidColliderHelper.js` khóa bảo toàn khối tâm & động lượng cho `42P0 × cargo_oog` `#5`, đồng bộ `updateSceneAndTelemetry` cho `#3/#22` & `CONTAINER_TIPPER_40FT` `#204`, khóa 1:1 `PipeGroundCradles`); đạt **`97/97` Fleet-Pair PASS**, **`46/46` L0–L4 PASS** (`p95 <= 4.0 ms`), và **Chaos Fuzzer 2 lượt liên tiếp `24/24` PASS (`100%`, `0/24` lệch tất định, `AAA-U1..U4 = 0`, `#204/#219` xanh)**.
- [2026-12-16] **V9.0 TACTICAL INDUSTRIAL UI & PHA 0.1B/0.2 PHYSICS/PERF GATE (`feat/[REDACTED_ACCOUNT]-v9-0-tactical-ui`, `LOCK_DIFF = 0`):** (1) Design System *Maritime Command & Steel* (`tactical_ui_v9.css`, `tactical_panels_v9.css`, `TabVisualPolishV9.js`), gom `<details>` tinh chỉnh sâu, đồng bộ trang công khai, hiện rõ Ánh sáng Giờ VN 1 chạm (`116/116` Vitest, `16/16` E2E, `test:aaa` 4/4 `0` lỗi); (2) Pha 0.1b nâng cấp `npm run test:physics` (warm-up + trung vị `N=5` + calib `<=1.3`, `p95=2.58ms <= 4.0ms`, tách `test:perf:browser`, guard chặn commit báo cáo FAIL/cũ); (3) Pha 0.2 đối chiếu Chaos Fuzzer HEAD (`13/24` vs `FINAL_V82` `21/24`, tất định `0/24` lệch), bisect xác định 3 mốc gây hồi quy (`17a54fb` v8.6B, `d4ab01f` v8.7.2, `5cb0a15` v8.9 xóa `bus.obj`), đo kép collider↔mesh & dựng Fleet-Pair Static Audit `142` cặp (`117/142` ĐỎ trước khi sửa `src/`); (4) Quy hoạch `auto_memory/_SEND_TO_GEMINI/` xuất gói 5 file chuẩn (`npm run sync:gemini`).
- [2026-12-16] **V8.9 IP & COPYRIGHTED STANDARDS CLEANUP:** Trung tính hóa 100% tiêu chuẩn trả phí (`ASME`, `BTH-1`, `ISO 3874`, `DNV`, `EN`, `OSHA`, `LEEA`, `FEM`, `BS`, `CIRIA`...) qua `NeutralStandardsLabels.js` & `EngineeringDisclaimer.js` (mô phỏng giáo dục & tham khảo cơ học phổ quát, khóa cứng bằng `test/ip_and_trademark_guard.test.js`); giữ nguyên các chuẩn kích thước/ký hiệu container hàng hải (`ISO 668 / 6346 / 1161 / 1496

_(Đã tự rút gọn để giữ < 15 KB)_
