# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-17 07:13 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-17 07:13)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.4` — 60 FPS @ Native 1080p, Màn hình Loading Công nghiệp Zero-Freeze & VFX Khói Bụi/Tia Lửa HDR Zero-GC trên nền `v9.3`)**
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
- [2026-12-17] **V9.4 60 FPS @ 1080P, ZERO-FREEZE LOADING & ZERO-GC VFX (`feat/[REDACTED_ACCOUNT]-60fps-1080p-loading-and-impact-vfx`, `LOCK_DIFF = 0`):** (1) `TacticalLoadingController.js` + `AsyncTimeSlicedPrewarmer.js`: Full-Stage & Compact Loader CSS GPU-composited (4 pha VI/EN), nhường rAF chống treo; (2) `InteriorPolygonPrunerAndCuller.js` + `RigidGroupStaticBatcher.js` + `GlbShaderSignatureUnifier.js`: gỡ nội thất khuất (`Box3` delta `0.000m`), giữ `DoubleSide` Container ISO, hợp nhất chữ ký shader GLB D3D11 + gộp lưới tĩnh theo lát cắt; (3) `Native1080p60FpsBudgetHelper.js`: `DPR = 1.0` @ `1920x1080` (`<= 2.16 MP`), `Anisotropy 16x/4x`, Shadow Freeze `1.5mm`, pacer `58 FPS`, cache Quay mipmap; (4) `InstancedImpactSmokeAndSparksPool.js` + `VolumetricDustShaderMaterial.js`: 2 draw calls `ImpactDustPlumePool` FBM + `ImpactSparkStreamPool` HDR Bloom, Zero-GC `BrokenCableWhipXPBD`/`TwoWayCableCoupler`/`DynamicRuptureHandler`; (5) `v93` Cinema Demo `50.1–58.7 FPS`, `test:aaa` 0 vi phạm, `test:perf:browser` PASS (`avg 30.0 FPS` @ Balanced 1.70 GHz).
- [2026-12-16] **V9.3 STUDIO CINEMA DEMO OVERHAUL (`feat/[REDACTED_ACCOUNT]-v9-3-studio-cinema-demo-overhaul`, `LOCK_DIFF = 0`):** Bãi bỏ khóa `80% Master Wide / 26° Telephoto`; (1) `DemoSceneDnaScanner.js` (thuần SI) + `LiveMechanicalAnchorResolver.js` lọc điểm neo cơ khí thực tế theo 4 trục DNA (`0` shot xe khi `yard_ground_only`, `0` Flipper khi không dùng STS); (2) `StudioSightlineAndOcclusionSolver.js` (12 cung × 2 cao độ × 5 tia `Raycaster` chống che khuất 360°, ép lệch `>=40°`) + `StudioCameraRigMovements.js` (7 chuyển động zero-alloc); (3) `StudioDirectorArchetypes.js` (6 phong cách Random chống lặp) + `BeatSyncedShotSequencer.js` (`<=25ms` Beat) + HUD `#btn-demo-cycle-archetype`; (4) `SlingStaticDrawCache` 2-slot, prewarm `MATS.flashRed`/`checkShaderErrors`, `WeakMap` multi-tier -> `FPS 52.7–60.0` @ 1080p, `129/129` Vitest PASS, `v93`/`v86`/`v91`/`test:aaa` PASS 100%.
- [2026-12-16] **V9.3 ĐẠI TU CHUỖI KHỐI LƯỢNG THỰC TẾ, QUÁN TÍNH TRỌNG TRƯỜNG, VA CHẠM BIẾN DẠNG DẺO & PHẢN ỨNG KHUNG GẦM (`feat/[REDACTED_ACCOUNT]-v9-3-hyper-realistic-mass-impact-physics`, `LOCK_DIFF = 0`):** (1) `RealisticMassAndLoadChainPolicy.js` (thuần SI) sửa lỗi đọc `maxGrossKg = undefined`, chuẩn hóa `tareT/maxGrossT` 35 mã ISO (4 dải tải), khóa `CoG` trong `spec.int`, Ten-xơ rỗng vs đặc, khối lượng hàng dự án theo thể tích×tỷ trọng, chuỗi tải dưới móc & ghép cặp `Realistic Ops` vs `Stress Test`; (2) `AerodynamicDragAndHoistInertiaSolver.js` + `CascadeSnapAndSwingDynamics.js` giữ `L0.1` `-9.81 m/s²`, lực cản khí động học theo tiết diện chiếu 3D lên mảnh nhẹ/vật rơi, quán tính đề-pa tời & xung phanh rùng khi nhả tay bấm (`!state.demoActive`), đứt cáp dây chuyền theo $U = T^2 L_0 / (2 EA)$; (3) `PlasticImpactRestitutionModel.js` + `DirectionalImpactDentHelper.js` nảy đàn-dẻo Thornton (`e <= 0.04` @ `30.48t`, hấp thụ `>99.8%`), móp hướng 3D + trầy sơn + nghiền đà gỗ & phục hồi `<0.0001m` khi Reset; (4) `HeavyDropChassisShockSolver.js` + `FailureLabContrastPresets.js`: nhún bầu hơi 2 vùng (`6–10 mm` @ `2.25t` vs `45–70 mm` @ `30.48t`, cầu sau đầu kéo `15–30 mm`, `0.0 mm` lún gù), gối cao su bump-stop, móp sàn & cắt Kingpin `125 kN` + 3 preset đối chứng 1 chạm.
- [2026-12-16] **V9.2 MASTER OVERHAUL (`feat/[REDACTED_ACCOUNT]-v9-2-aaa-mechanical-visual-realism`, `LOCK_DIFF = 0`):** (1) `IsoMarkingEligibilityPolicy.js` + `IsoBakedMarkingSanitizer.js`: 0 chữ Forklift trên `40/45ft`/Tank/Platform/công không lỗ càng, chuẩn High-Cube & `IMDG×Tank`; (2) `FleetWheelAndAxleStandardizer.js` + `SuspensionBellowsAndLeafRig.js`: lốp `~1.050m` (`0.76–0.85m` sàn thấp/SPMT) `Y=0`, hàn cứng gù Twistlock vào `chassisSprungGroup` (`0.0mm`), bầu hơi nén/phồng + nhíp lá & nhún cầu sau đầu kéo; (3) Ma ní 1-DOF (`<=2mm`), `Teardrop Thimble`, ống bấm chì, dầm mặt bích + `Drop-Link`, móc khóa lò xo & đai đỡ bụng `boat`; (4) GTAO + Bóng `2048` Texel-Snapped + Bloom + MSAA, `DPR >= 1.0`, `Anisotropy 16x`, bãi cảng PBR + mưa + sương `>86m` (`avg 45.9–47.4 FPS`, `125/125` Vitest, `24/24` Chaos Fuzzer).
- [2026-12-16] **V9.1 BƯỚC 2–4 KHÓA SỔ NỀN VẬT LÝ & DEMO (`feat/[REDACTED_ACCOUNT]-v9-1-iso-datum-physics`):** (1) Khôi phục `bus.obj` (`car`), ISO 668/1161 SSOT `scale=1.000` (`IsoFleetScaleNormalizer.js`), `106/106` Contracts (`calibrationHash`), `55/55` Pairwise L3.2 Rapier3D thật, `97/97` Fleet-Pair PASS, Chaos Fuzzer **`24/24` PASS** (`0/24` lệch); (2) `FlexibleDemoMotionGuard.js` + `FlexibleRigDemoStabilizer.js`: khóa trần móc `<=21.2m`, nội suy `CoG`, mở 4/4 gù trước nâng, tua `Act 1..8` mượt (`6/6` Demo E2E 1080p PASS, `60 FPS`).
- [2026-12-16] **V9.0 TACTICAL UI, PHA 0.1B/0.2 GATE & V8.9 IP CLEANUP:** Design System *Maritime Command & Steel*, `test:physics` (`p95 <= 4.0ms`, guard commit), gói 5 file `auto_memory/_SEND_TO_GEMINI/` (`npm run sync:gemini`), trung tính hóa 100% chuẩn trả phí (`NeutralStandardsLabels.js`, `ip_and_trademark_guard.test.js`).
- [2026-12-15..16] **V3.0 → V8.8 NỀN TẢNG VẬT LÝ, FLEET/ISO/STS 6 DÒNG & KIT V8.2 (`main`):** Rapier3D+XPBD (`1/60s`), `test/physics_truth/` (`L0–L4`), `AaaUniversalPhysicsOracle.js`, `AaaSceneRealityWatchdog.js`, 35 mã ISO (46 `.glb` v8), 63 `.glb` Meshopt (18 Đầu kéo × 32 Moóc), 6 dòng STS/OHF, `ChassisLandingProfile.js`, `UniversalSocketAndLockGraph.js` (`250 kN`), `/academy/` & `/studio/` chunk riêng.

## 6.

_(Đã tự rút gọn để giữ < 15 KB)_
