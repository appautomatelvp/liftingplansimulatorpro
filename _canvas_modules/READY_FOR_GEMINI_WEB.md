# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-15 20:26 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-15 20:26)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v8.2`)**
- Định vị 3.0: Nền tảng mô phỏng vật lý 3D **chuyên sâu từ Móc Cẩu trở xuống (Below-the-Hook Mastery)** kèm Cẩm nang học thuật `/academy/` miễn phí 100% cho cộng đồng; thương mại hóa ở tầng **B2B Enterprise Custom** (quản lý kho/kiểm định, Custom 3D Asset, PDF Method Statement thương hiệu doanh nghiệp).
- Người dùng: Kỹ sư lập phương án nâng hạ (Appointed Person / Rigging Engineer), cảng biển, vận tải siêu trường siêu trọng & nhà thầu EPC.

## 2. Công nghệ
- Khung: `3d` + `saas` (Three.js r170 + Rapier3D WASM / XPBD + Vite + Firebase Auth/Firestore/AppCheck)
- Hosting: Cloudflare Pages / Vercel | Firebase (`[REDACTED_ACCOUNT]`, Staging: `[REDACTED_ACCOUNT]-staging`) + App Check (`ReCaptchaEnterpriseProvider`)
- Giai đoạn: `PRODUCTION` (chi tiết ở `STATE.md`)

## 3. Cấu trúc tóm tắt (chi tiết ở `auto_memory/MAP.md`)
- `src/core/` : **VÙNG CÁCH LY KỸ THUẬT (`Physics Quarantine`)** — `physics-world/` (Rapier, Cannon, FixedStepLoop), `standards/`, `EngineeringEngine.js`, `CraneLoadChartEngine.js`. **CẤM import DOM, React hoặc Three.js.**
- `src/graphics/` : Chỉ VẼ 3D (`SceneRenderer.js`, `PBRMaterialFactory.js`, `TransportRigBuilder.js`, `ConcaveGlbSubMeshSplitter.js`).
- `src/rigging/`, `src/sim/`, `src/simulation/` : Vật lý đa vật thể Rapier3D, cáp XPBD, phá hủy xung lực & vòng lặp mô phỏng.
- `src/saas/`, `src/ui/`, `src/app/`, `src/studio/`, `test/`, `e2e/` : Auth/Firestore, UI `/app/`, Xưởng `/studio/` (chunk riêng), kiểm thử Vitest & Playwright.

## 4. Hợp đồng dữ liệu Firestore & LocalStorage (Bất khả xâm phạm)
- **Firestore (`firestore.rules`):** `users/{uid}` (`role`, `tier`, `trialStartedAt`, `trialEndsAt`, `deviceFingerprint`, `status`), `trial_devices/{fpHash}`, `system_config/feature_locks`, `users/{uid}/equipment/{itemId}`, `users/{uid}/liftPlans/{itemId}` (`snapshot` ≤ 48 KB), `users/{uid}/meta/usage` (`DAILY_WRITE_LIMIT = 200`), `config/featureFlags`, `adminAuditLogs/{logId}`, `catalog/{itemId}`.
- **LocalStorage:** `safelift_lang`, `safelift_auth_attempts_v1`, `safelift_device_fp_v1`, `safelift_trial_claimed_v1`, `lp-user-rigs`, `lp-user-rigs-migrated:{uid}`, `lifting_sim_audio_muted`, `lifting_sim_audio_vol`.

## 5. Quyết định quan trọng (mới nhất ở trên — lịch sử cũ ở `auto_memory/HISTORY.md`)
- [2026-12-15] **V8.2 PRODUCTION-TRUTH BRIDGE (`feat/[REDACTED_ACCOUNT]-v8-1-physics-truth`, CHỜ FOUNDER DUYỆT MERGE `main`):** Kiểm toán trung thực (`0%` sửa ngưỡng, `LOCK_DIFF_FILES = 0`) → Xác minh Determinism trình duyệt (`FINAL_V82` vs `FINAL_V82_R2`: **`0/24` seed lệch** đến `0.1 mm`) → Hợp nhất SSOT `src/core/ProductionColliderBuilder.js` (0 contract 1-box thô trên `106/106` asset) + `l1_production_bridge.test.js` (`6/6 PASS`) + Đo kép `V82_DUAL_PROBE_DIAGNOSTIC.md` (**`14/14` U1 = `0.0 mm`**) → Sửa gốc `#8/#19/#101/#107` & phê duyệt sửa Oracle U3 Loại B (`+6/-3L`) kèm `l4_oracle_u3_mutation.test.js` (`3/3 PASS`) → Benchmark cảnh nặng Pha 5F (`31` bodies, `p50 = 1.97 ms`, `p95 = 3.35 ms <= 4.0 ms`; Chromium Intel Arc `workers=1`: `52.2 FPS`) → Ablation Pha 5G (`V82_ABLATION_REPORT.md`: xóa `-87L` lớp vá chết gồm `PhysicsAuthorityGuard.js`, `clampVehicleNodeAboveFloor`, gỡ hook `SolidCollisionGuard` khỏi Rapier) → Đóng băng code & chạy **1 lần duy nhất** Sealed Holdout `201..224` (`sha256: ec4aa9aa...`): **`18/24 PASS`** (`FINAL_V82`: **`21/24 PASS`**, `55/55` Pairwise, `AAA-U2 = 0`, `AAA-U4 = 0`, `test:aaa` 4/4 PASS).
- [2026-12-15] **V8.1 PHYSICS TRUTH & SELF-VERIFYING PIPELINE (`feat/[REDACTED_ACCOUNT]-v8-1-physics-truth`):** Chẩn đoán gốc (`PHYSICS_ROOT_CAUSE_V81.md`) → Kim tự tháp Headless Node `test/physics_truth/` (`L0–L4`, `39/39 PASS`) → Mở khóa có kiểm soát `[LOCK-01]` (Contact Manifold thật, `collisionGroups/solverGroups`, `refreshMassProperties`, OOG 1:1) rồi **khóa cứng lại** (`LOCK_DIFF = 0`) → Nướng offline `106/106` Physics Contracts SI (`physics:contract-gate`) → Cổng tự động `npm run test:physics`, `npm run replay <id>`, `npm run new:physics-feature <ten>`. Hồ sơ AI ngoài gom 1 chỗ tại `auto_memory/GEMINI_CLAUDE_*.md`.
- [2026-12-15] **V8.0 EMERGENT SINGLE-TRUTH PHYSICS, IMPULSE DESTRUCTION & ANTI-CHEAT CHAOS FUZZER:** Dựng `AaaUniversalPhysicsOracle.js` (`AAA-U1..U4` quét OBB SAT N×N `>12mm`, cáp phẳng đứng trọng lực chống phình `<=5% L0`, trọng lực nổi sinh/anti-teleport, vỡ thùng gỗ thật `aspect>=3.5`) + `v80_chaos_physics_fuzzer.spec.js` (24 Seeds + 12 Holdout Seeds `101..112`) + `v80_contact_sheet_builder.mjs`; xây `UniversalSolidColliderSync.js` (H-Beam 3 thanh, FlatRack+OOG, Trailer/Tractor & Dunnage chung 1 thế giới Rapier3D qua `registerDynamicEntity`/`collectBodyContactPairs`), `ConcaveGlbSubMeshSplitter.js` (tách GLB lõm theo root-space), `PhysicsAuthorityGuard.js`, cáp võng phẳng đứng (`AAA-U2: 2742→0` trên 36/36 Seeds), và thùng gỗ lắp ghép đa mảnh `DestructibleCrateAssembler.js` (`16–24` ván dài `aspect>=4.0`). Kết quả: `AAA-U1` giảm **94.9%** (`1874→96`), `AAA-U2 = 0` (`36/36` Seeds), `AAA-U4 = 0`, `npm run test:aaa` **4/4 PASS (0 vi phạm cả 15 luật)**, `0` chạm `[LOCK-01..06]`.
- [2026-12-15] **V7.5–V7.7 TRỌNG LỰC DẦM NGÁNG, PHÁ HỦY THEO ĐỘNG NĂNG Ek & 11 LUẬT GAME QA:** Cấm dầm bay khi cáp trên chùng; `ImpactEnergyDamageModel.js` 3 mức năng lượng + `HollowShellCollisionGuard.js` 5 mặt đặc; phá hủy riêng từng họ ISO (`BulkOrganicFlowMesh.js` 2 lưới 6-DOF, `OpenTopRoofBreachPhysics.js`, Reefer cavity `0.80m`); 5 luật Game QA (`AaaDestructionQaProbe.js`), ép `DoubleSide` 100% vỏ container ISO, chống bung cửa trên không & `InextensibleCableGuard.js`.
- [2026-12-15] **V7.2–V7.4 DEMO SOP HƯỚNG TẬP TÍNH, HẠ TẦNG TEST INTEL ARC, KIỂM TOÁN SUB-MESH & PHÁ HỦY CÓ CẤU TRÚC:** `EntityTraitRegistry` + `PortSopChoreographyCompiler` (4 nhánh SOP, 8 Hồi điện ảnh); mở Intel Arc GPU 4 workers (`test:aaa ~26s`); triệt tiêu lỗi sub-mesh/ma ní A/B/C (`0/0/0`); đứt xích văng 2 nửa mắt chữ C EN 818 + bung cửa + Failure Lab 1 chạm (`PhysicsDrivenDemoAdapter.js`).
- [2026-12-14..15] **V7.0–V7.1.1 SANDBOX ĐA VẬT THỂ & AAA WATCHDOG:** `UniversalSocketAndLockGraph.js` ISO 1161 (`250 kN`), `StochasticScenarioEngine.js` (Mulberry32 50-Seed Monte-Carlo), `AaaSceneRealityWatchdog.js` + `AaaWatchdogRules.js` (`1920×1080`, `0%` overhead thường).
- [2026-12-14] **V5.0–V6.2 THƯ VIỆN 3D FLEET/TAGS/STS 6 DÒNG, NHÚN 3-DOF, CARGO-CENTRIC & SEO/GEO:** 63 GLB Meshopt (`74 MB`), 18 Đầu kéo × 32 Moóc (`142` cặp), 35 ISO + CSC/UN động + Anatomy Inspector, 6 dòng STS từ `STS.html` (PBR `256×256` 60 FPS), Parabol `4–5m`, nhún 3-DOF Xe A/B độc lập, Workspace 16:9, Auto-Contrast WCAG, GEO `llms.txt` & JSON-LD (0 PII).
- [2026-12-03..14] **V3.0–V4.7 NỀN TẢNG VẬT LÝ, `/studio/`, 6 TAB & KIT V8.2:** Rapier3D+XPBD (`1/60`), 46 `.glb` container v8, OHF (`+2.0m`), `/academy/`, `/studio/` tách chunk riêng, GPU Adaptive 3A, PRODUCTION + 6 cổng `auto_verify.ps1`.

## 6. Quy ước riêng & Điều CẤM
- Đơn vị trong `/src/core/`: chuẩn SI (`m, kg, s, N, rad`); chỉ đổi đơn vị ở UI.
- Three.js: `SRGBColorSpace`, `ACESFilmicToneMapping`, hỗ trợ `QUALITY_TIERS` (`ultra`, `high`, `studio`, `performance`).
- **Pháp lý/IP 3.0:** 0% tên hãng thứ 3 (`Liebherr`, `Bromma`, `Stinis`, `ZPMC`, `Modulift`, `Crosby`, `Carrier`, `Thermo King`, `Kato`...); gắn *Reference Calculation + Disclaimer*; giữ nhạc Aylex miễn phí 100%.
- CẤM gọi thẳng vật lý ngoài `/src/core/physics-world/`; CẤM sửa `[LOCK-01..06]`; CẤM tạo script vá tạm `patch*.js`, `fix*.js`.

---
## PHỤ LỤC B — GU GIAO TIẾP & THIẾT KẾ CỦA FOUNDER
## 1. Vai trò & Cách giao tiếp
- Founder không chuyên lập trình; trả lời tiếng Việt ngắn gọn, trực diện.
- Khi gặp thuật ngữ kỹ thuật, kèm 1 câu ví von đời thường dễ hiểu.

## 2. Gu thiết kế UI/UX mặc định
- Giao diện gọn, hiện đại, mobile-first (nút bấm >= 44px), số liệu thẳng hàng `tabular-nums`.
- Ưa thích 3 phong cách chính: (a) Dashboard thẻ sạch rõ số liệu, (b) Bảng quản lý dễ lọc/tìm nhanh, (c) Không gian 3D/mô phỏng trực quan ít rối chữ.
