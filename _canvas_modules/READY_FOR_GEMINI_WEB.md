# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — LIFTING PLAN SIMULATOR PRO
> Tự sinh lúc 2026-12-17 14:09 | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).

# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ khi dự án đổi cấu trúc, giao diện, thư viện hoặc dữ liệu. Upload thư mục `auto_memory/` lên Gemini Web Chat/Canvas để tạo module `.html` khớp 100% với app mà không cần giải thích lại.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo giúp tôi **ĐÚNG 1 FILE `.html` DUY NHẤT** chạy preview trực quan được ngay trên Gemini Canvas / trình duyệt, đồng thời tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để khi tôi mang về IDE sẽ ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
<!-- AUTO_TECH_START -->
- **Dự án:** `LIFTING PLAN SIMULATOR PRO` (Cập nhật: 2026-12-17 14:09)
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
- Tên: **LIFTING PLAN SIMULATOR PRO (`SafeLift3D v9.6 Chặng 3/3` — Đạo Diễn Demo 80–85% Bao Quát Đảo Hướng & Trung Cận `>=4.0m` + Chốt E2E/Physics/AAA)**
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
- [2026-12-17] **V9.6 CHẶNG 3/3 ĐẠO DIỄN 80–85% BAO QUÁT TOÀN CẢNH ĐẢO HƯỚNG MƯỢT & TỐI ĐA 20% TRUNG CẬN THOÁNG `>=4.0m` (`LOCK_DIFF = 0`):** (1) `DemoMasterEnvelopeSolver.js` (`170L`) + `StudioDirectorArchetypes.js` (`197L`): 6 phong cách đạt `81.7–85.0%` Wide (`40°–48°`), đảo phương vị `50°–114°` phủ 4 góc phần tư, tối đa `1–2` trung cận cách `>=4` cảnh wide (`MEDIUM_CLOSE_MIN_DISTANCE_M = 4.2m`); (2) `StudioSightlineAndOcclusionSolver.js` (`209L` tiền lọc `ignoreRoot`/OBB) + `StudioCameraRigMovements.js` (`191L`, sàn `4.05m`, `WIDE_DIAGONAL_DOLLY` + `WIDE_HIGH_OVERVIEW`) + `BeatSyncedShotSequencer.js` (`231L`) + `DemoBeatCinemaDirector.js` (`120L`); (3) Gộp lưới STS (`StsSuiteLazyFactory.js`), Twistlock (`FlushForgedTwistlockMesh.js`), Dầm Modular (`ModularBeamAndMarineCradleBuilder.js` `245L`), stagger XPBD Demo (`draw_update.js`), tắt observer ẩn (`TabVisualPolishV9.js`); (4) `test/v86/v87/v93/v58/v84/v92/v96` (`27/27`), `e2e/v93` (`52.7–60.0 FPS`), `e2e/v86` (`59.5–60.0 FPS`, `wideRatio 0.816–0.850`), `e2e/v84` (`0mm`), `e2e/v95`, `e2e/v91` (`3/3`), `test:physics` (`p95=3.428ms`) & `test:aaa` (`0` vi phạm) PASS 100%.
- [2026-12-17] **V9.6 CHẶNG 2/3 KHÓA LIỀN MẠCH `0mm` CHUỖI CÁP–MA NÍ–TAI CẨU & DIỆT GIẬT NHÁY DEMO (`LOCK_DIFF = 0`):** (1) `DemoRiggingCoherenceSync.js` (`199L`) + `DemoRiggingCoherenceAudit.js` (`76L`): khóa `[Padeye -> Ma ní 1-DOF -> Bẹn/Đốt cuối -> Dây -> Móc/Dầm] <= 2.0mm` ngay trước render & giữ sàn lực căng ma ní (`computeSustainedSlingTensionN`); (2) `MainAnimationLoop.js` + `DemoDirector.js` (`hudOnly`) + `draw_update.js` + `telemetry.js` + `step_engine.js`: khóa `SafeLiftDemo.onFrame(SIM_STEP)` trước `stepPhysicsEngine()`, tắt `rafStagger`/`new PCS()` trong Demo; (3) `SlingStaticDrawCache.js` (bỏ `allowDemoReuse` lag `140–180mm`), `MechanicalBearingAndJitterGuard.js` (`slackHold >= 4`), `UnifiedShackleSync.js` (bỏ kẹp X), `XpbdFrameOrchestrator.js` (`substeps = 16`); (4) `test/v96` (`3/3` 240f wire/chain/web), `e2e/v91` (`3/3`), `e2e/v93` (`53.4–60.0 FPS` @ 1080p) PASS 100%.
- [2026-12-17] **V9.6 CHẶNG 1/3 GÙ TWISTLOCK PHẲNG SÀN `0.0mm` & NHÚN NGUYÊN KHỐI RƠ-MOÓC + ĐẦU KÉO (`LOCK_DIFF = 0`):** (1) `FlushForgedTwistlockMesh.js` + `TrailerTwistlockInterlock.js` (`TWISTLOCK_HOUSING_SEAT_OFFSET_M = 0`) + `TwistlockAlignmentSolver.js` (`resolveTrailerCargoSeatY`): xóa 4 cục hộp đế đen `+38mm`, container tựa `0.0mm` trên bolster, gù hàn chết `Trailer_Chassis_Sprung` (`<=0.5mm` drift); (2) `SuspensionBellowsAndLeafRig.js` (`CHASSIS_PRIORITY_RE`) + `RigidGroupStaticBatcher.js` (giữ hậu tố `_fw_mid/_low_r`) + `CoupledFleetSuspensionCalibrator.js` (`mmPerTonne=1.18, dampingRatio=0.78`): nhún đầm moóc+hàng `12–28mm` & cầu sau đầu kéo `10–20mm`, bánh bám `Y=0`; (3) `106/106` Contracts, `97/97` Fleet-Pair, `e2e/v84` (`0mm`), `e2e/v86b` (`tractorRearMaxY=1.187, rebound=41.6mm`), `38/38` Vitest PASS.
- [2026-12-17] **V9.5 MẶT BÃI CẦU CẢNG TỰ NHIÊN, SƠN VẠCH CHỮ L, ZERO-JITTER & CÁP CẤN GÃY KHÚC (`LOCK_DIFF = 0`):** (1) `NaturalQuaySurfaceMaps.js` + `PortQuayPbrGroundBuilder.js`: bê tông khô nhám (`roughness=0.90, metalness=0`), vũng ẩm khi `rain>0`, phá lặp `18m+47m`, xóa tấm nền xanh (`JobsiteSiteVisuals.js`), 4 vạch chữ L `+1.5mm` (`CompassAndHomePadMarks.js`), đạo cụ biên `R=26..58m` (`PortJobsitePerimeterProps.js`); (2) `MechanicalBearingAndJitterGuard.js` + `ShackleHingeKinematicsSolver.js` + `telemetry.js`: trễ `[T_release,T_engage]`, giảm chấn 1-DOF, ngủ `<0.8mm` (`<0.02°`@180f); (3) `ConvexEdgeCableDeflectionSolver.js` (SI) + `CableAndGearBearingCrushSync.js` + `GearOnCargoSolidRestSolver.js`: giải cáp gãy khúc OOG & tựa nóc `0mm`; (4) `test/v95`, `e2e/v95`, `131/131` Vitest (`699/699`) PASS.
- [2026-12-17] **V9.4 60 FPS @ 1080P, ZERO-FREEZE LOADING & ZERO-GC VFX (`LOCK_DIFF = 0`):** `TacticalLoadingController.js` + `AsyncTimeSlicedPrewarmer.js` (CSS GPU 4 pha); `InteriorPolygonPrunerAndCuller.js` + `RigidGroupStaticBatcher.js` + `GlbShaderSignatureUnifier.js` (gỡ nội thất khuất, giữ `DoubleSide` Container ISO); `Native1080p60FpsBudgetHelper.js` (`DPR=1.0`, `Anisotropy 16x`, Shadow Freeze `1.5mm`, pacer `58 FPS`); `InstancedImpactSmokeAndSparksPool.js` + `VolumetricDustShaderMaterial.js`; `test:aaa` 0 vi phạm.
- [2026-12-16] **V9.3 STUDIO CINEMA DEMO OVERHAUL (`LOCK_DIFF = 0`):** `DemoSceneDnaScanner.js` (SI) + `LiveMechanicalAnchorResolver.js` lọc điểm neo theo 4 trục DNA (`0` shot xe khi `yard_ground_only`); `StudioSightlineAndOcclusionSolver.js` (Raycast 360°, ép lệch `>=40°`) + `StudioCameraRigMovements.js` + `StudioDirectorArchetypes.js` (6 phong cách) + `BeatSyncedShotSequencer.js` (`<=25ms` Beat) + HUD `#btn-demo-cycle-archetype` -> `FPS 52.7–60.0` @ 1080p.
- [2026-12-16] **V9.3 ĐẠI TU CHUỖI KHỐI LƯỢNG, QUÁN TÍNH TỜI, MÓP DẺO & PHẢN ỨNG KHUNG GẦM (`LOCK_DIFF = 0`):** `RealisticMassAndLoadChainPolicy.js` (SI, `tareT/maxGrossT` 35 mã ISO, Ten-xơ rỗng/đặc, `Realistic Ops` vs `Stress Test`); `AerodynamicDragAndHoistInertiaSolver.js` + `CascadeSnapAndSwingDynamics.js` (`L0.1 -9.81 m/s²`, đứt dây chuyền); `PlasticImpactRestitutionModel.js` + `DirectionalImpactDentHelper.js` (Thornton `e<=0.04` @ `30.48t`, móp 3D); `HeavyDropChassisShockSolver.js` + `FailureLabContrastPresets.js` (nhún `6–10mm`/`45–70mm`, cắt Kingpin `125 kN`).
- [2026-12-16] **V9.2 OVERHAUL (`feat/[REDACTED_ACCOUNT]-v9-2-aaa-mechanical-visual-realism`):** `IsoMarkingEligibilityPolicy` + `Is

_(Đã tự rút gọn để giữ < 15 KB)_
