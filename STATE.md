# BẢNG TRẠNG THÁI & BỘ NHỚ DỰ ÁN — LIFTING PLAN SIMULATOR PRO (V7)
> **CHỈ THỊ CHO AI:** Đọc kỹ file này cùng `auto_memory/CONTEXT.md` đầu tiên ở mọi phiên làm việc. Tuyệt đối cấm sửa các file `[LOCKED]` và phải giữ nguyên kiến trúc Physics Quarantine bên dưới.

---

## 1. HỒ SƠ DỰ ÁN
- **Tên dự án:** `LIFTING PLAN SIMULATOR PRO` (`SafeLift3D`)
- **Khung Kiến trúc áp dụng:** Khung 8B + 8A — 3D Engineering & Physics Quarantine + SaaS Multi-Tenant (`MODULE_3D`)
- **Định danh Firebase (`appId` / `tenantId`):** `safelift3d` (Staging: `safelift3d-staging`, Test Emulator: `safelift3d-rules-test`)
- **Chế độ Multi-Tenant:** Chia theo `users/{uid}` và phân quyền RBAC (`admin`, `support`, `catalog-editor`, `user`) trong `src/saas/`
- **Giai đoạn:** `PRODUCTION`
- **Trạng thái bản dựng:** `LIVE` (Cloudflare Pages `safelift3d` / `safelift3d.com`, nhánh `main` · local dev `http://localhost:5173`)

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
- **Bản đồ cấu trúc:** Xem `auto_memory/MAP.md` (670+ file đã được đánh chỉ mục tự động).

---

## 3. DANH SÁCH FILE & MODULE ĐÃ KHÓA (`[LOCKED]` - BẤT KHẢ XÂM PHẠM)

| Mã Khóa | Đường dẫn File / Cụm | Chức năng cốt lõi | Quy tắc bảo vệ |
| :--- | :--- | :--- | :--- |
| **LOCK-01** | `/src/core/physics-world/*` (`PhysicsWorldManager.js`, `RapierBackend.js`, `CannonBackend.js`, `FixedStepLoop.js`, `ConstraintGraph.js`, `IPhysicsBackend.js`, `Units.js`, `RiggingMultibodyBridge.js`, `RiggingCompoundColliders.js`) | Lõi vật lý & vòng lặp bước cố định `1/60s` (`substeps=8`, `generic` joint + Hard Floor Guard) | `[LOCKED]` - Đã khóa cứng lại toàn bộ `[LOCK-01]` sau nâng cấp v5.3 và pass 100% Golden Tests (`113/113`) |
| **LOCK-02** | `/src/core/standards/*` (`RiggingRuleEngine.js`, `wireRope.js`, `chain.js`, `slingAngle.js`, `belowTheHook.js`, `hardware.js`, `steelGrades.js`, `syntheticSling.js`) | Công thức tiêu chuẩn cáp, xích, góc sling ASME B30.9 | `[LOCKED]` - Cấm đổi công thức khi chưa có lệnh |
| **LOCK-03** | `/src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` | Tính toán bảng tải cẩu, áp lực nền & giải cáp vật lý | `[LOCKED]` - Đã qua kiểm chứng 308 test |
| **LOCK-04** | `/firestore.rules` | Luật bảo mật Firestore nghiêm ngặt hiện có của dự án | `[LOCKED]` - Không tự ý nới lỏng rule |
| **LOCK-05** | `/src/sim/manifest.js` & các shim `/src/sim/{physics,session,cargo,library,gear,rigging}.js` | Hợp đồng lắp ghép runtime mô phỏng (`architecture:gate`) | `[LOCKED]` - Giữ nguyên thứ tự nạp |
| **LOCK-06** | `/src/utils/firestoreSanitize.js`, `/src/utils/localDataStore.js` | Bộ giáp lọc `undefined`/bí mật trước khi ghi Firestore & chống tràn 5MB `localStorage` | `[LOCKED]` - Bắt buộc đi qua khi lưu dữ liệu |

---

## 4. CÔNG VIỆC ĐANG LÀM DỞ (ONGOING WORK)
- **✅ ĐÃ HOÀN TẤT V5.5 (`draft/safelift3d-v5-5-visual-polish-and-demo-overhaul` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `115/115` Vitest `644` tests + Build `7.61s` + Playwright `5/5` 1920×1080 `0` lỗi console + 4 ảnh nghiệm thu `v55_*.png`):**
  - **Pha 1 — Gù Twistlock Bolster Raycast & Ẩn Đà Kê Gỗ (`TrailerTwistlockVisuals.js`, `TransportRigBuilder.js`, `JobsiteSiteVisuals.js`):** Bắn Raycast `-Y` chỉ lên mesh thép dầm bolster của rơ-moóc (0 gù bay chắn bùn, `<= 4` cụm gù/moóc), ẩn sạch gù vàng tĩnh trùng gốc `.glb` theo chuẩn Linear ColorSpace; tự động ẩn đà kê gỗ mặt đất (`Timber_Dunnage.visible = false`) khi có moóc dưới hàng.
  - **Pha 2 — Vá 4 Lỗi Container Khô / Lạnh / Cửa Sau (`ContainerMaritimeTagsHook.js`, `IsoDoorStencilRenderer.js`, `DynamicDataPlateRenderer.js`, `MaritimeTagRandomizer.js`, `ContainerAnatomyInspectorUi.js`, `SurfaceConformalDecal.js`):** Diệt trùng tam giác HC trên `45G1` (`=== 1`/vách) & đẩy chữ dọc sóng tôn `+4 mm` + `polygonOffset`; khóa lề phải Check Digit `Bay R2 >= 56 mm`; đặt hộp `IoT` giữa `Bay L1` cách `Rod #1 >= 30 mm`; Thẻ Hover tự né Bounding Box `>= 36 px`; nâng `Bay L2` IMDG `+4.5 mm` diệt Z-fighting & vẽ động bắt buộc đủ **4 chữ số UN** trên mọi Bảng UN Cam (`5.2→3105`, `3→1203/1993`, `8→1824/1830`, `9→3082`...).
  - **Pha 3 — ISO Tank `22T6/22T8/42T6` & Platform `29P0` (`SurfaceConformalDecal.js`, `DynamicDataPlateRenderer.js`, `IsoContainerCargoBuilder.js`, `UnifiedOogAndBeamSync.js`, `academy_3d_viewer.js`, `academy_project_3d.js`):** Bỏ hoàn toàn mảng vuông đen đặc ISO Tank, dựng cụm **Giá Đỡ Thép Trắng `TankPlacardRack`** (`30×30 mm` nối khung trên–đáy, 0 mm bay) + khay nhôm 45° sáng `#BCC4CE` + Tam giác Điện `115 mm` gọn trong `|Z| <= 1.219 m`; xuất Biển CSC Compact Ngang `200×100 mm` cho `29P0` & khóa đáy hàng OOG khít 0 mm lên `wood_deck`.
  - **Pha 4 — Đại Tu Chế Độ Demo 3D v5.5 (`DemoTimelineScript.js`, `DemoSmoothTransitions.js`, `DemoTransportActions.js`, `DemoCameraRig.js`, `DemoSceneActions.js`, `DemoDirector.js`):** Gỡ 100% nền dốc (`slopeDeg === 0` xuyên suốt Demo), tự động phân nhánh Bãi trống vs Xe/Moóc (mở rộng Frustum-Fit bao trọn Đầu kéo + Moóc A/B, tự mở 4/4 gù Twistlock trước khi kéo, cấm cắt cáp đè xe, Snapshot/Restore 100% trạng thái từng gù `FL/FR/RL/RR`).
  - **Pha 5 & 6 — Dọn Tồn Đọng & Nghiệm Thu 6/6 Cổng:** Rút `TransportPhysicsProfile.js` (`239` dòng) & `DemoSceneActions.js` (`240` dòng) `<= 242` dòng; xác nhận 2 shim `OpenTopIsoMesh.js`/`ReeferMachineryMesh.js` đang phục vụ headless test qua `meshes/index.js`; cập nhật `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md` v5.5 & `HANDOFF.md`; Golden Tests `test/v55_visual_polish_and_demo_overhaul.test.js` (`5/5`) + 4 ảnh 1080p `v55_1..4_*.png` xanh 6/6 cổng.
- **✅ ĐÃ HOÀN TẤT V5.4 (`draft/safelift3d-v5-4-strict-linking-and-iso-profiles` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `114/114` Vitest `639` tests + Build `7.52s` + Playwright `5/5` 1920×1080 `0` lỗi console + 3 ảnh nghiệm thu):**
  - **Pha 1 — Ma Trận Khớp Nối 4/4 Cổng (`TransportCompatibilityMatrix.js`, `TransportFleetCatalog.js`, `TractorTrailerCoupler.js`):** Phân vai rõ 18 tài sản đầu kéo (`13` `tractor` độc lập, `17_RORO_GOOSENECK_40T` = `adapter`, `18_SPMT_DETACHABLE_PPU_360KW` = `ppu_module`, `10/15/16` = `specialized_non_container`) & 32 moóc (`9` `ISO_CONTAINER_FLEET`, `8` `PROJECT_OOG_FLEET`, `15` `NON_LIFT_REFERENCE` `topLiftCapable: false` loại sạch khỏi cẩu container); 4 cổng nghiêm ngặt (`couplingClass`, chiều cao `<= 0.14 m` / thủy lực cảng, SAE J701 `>= 0.65 m` & `>= 0.15 m`, chống xuyên lốp-gầm `>= 40 mm` & chân chống `>= 0.25 m` → `142` cặp chuẩn 4/4, `0` fallback ép ghép).
  - **Pha 2 — Tổ Hợp 3 Mảnh Ro-Ro, 1-1 SPMT, Bộ Lọc UI 2 Chiều & Vá Shared-GPU Dispose (`TransportRigBuilder.js`, `TransportRigLoader.js`, `TransportScenarioPanel.js`, `TransportPhysicsProfile.js`):** Nạp chuẩn tổ hợp 3 mảnh `08 + 17_RORO_GOOSENECK_40T + PORT_ROLL_TRAILER_RORO` & 1-1 `18 + SPMT_6AXLE_PPU`, dropdown Rơ-moóc lọc theo hàng + dropdown Đầu kéo lọc theo `VALID 4/4` kèm badge `#transport-coupling-badge`, vá triệt để lỗi `disposeTransportObjectTree` hủy nhầm GPU buffer dùng chung của cache prototype khi đổi xe.
  - **Pha 3 — Đủ 35/35 Mã ISO Trong Ma Trận Tem, Biển CSC/Tank Động & Bolt Seal Tay Gạt `Rod #3` (`DynamicDataPlateRenderer.js`, `placement_matrix.json`, `catalog.json`, `SafeLiftTagCatalog.js`, `MaritimeTagRandomizer.js`, `IsoDoorGeometryLayout.js`, `ContainerMaritimeTagsHook.js`, `MaritimeTagPlacer.js`):** 20 target container phủ đủ 35/35 mã ISO (`0` `null`, `0` fallback `22G1`), đổi `imdg_rear_door_right → imdg_rear_door_left_bay2`, kẹp trần `28U1` Half-Height `topY <= 1.24 m`, cấm seal/door tag trên Flat Rack & Platform, sinh CanvasTexture CSC/Tank động khớp chính xác `isoCode` & `maxGrossKg`, quét tọa độ hình học thật tay gạt ngang `Rod #3` (`<= 6 mm`, `0 mm` xuyên tôn cửa).
  - **Pha 4 — Nghiệm Thu 6/6 Cổng:** `test/v54_strict_coupling_and_35iso_tags.test.js` (5/5), 3 ảnh 1080p (`v54_1_roro_3piece.png`, `v54_2_highway_45G1.png`, `v54_3_academy_28U1_halfheight.png`) kiểm chứng mắt thường đạt chuẩn, xanh 6/6 `./scripts/auto_verify.ps1 -WithE2E`.
- **✅ ĐÃ HOÀN TẤT V5.3 (`draft/safelift3d-v5-3-aaa-transport-physics` — mở khóa tối thiểu `[LOCK-01]` đã khóa cứng lại, `0` chạm `[LOCK-02..06]`, xanh 6/6 Cổng: `113/113` Vitest `634` tests + Build `8.11s` + Playwright `5/5` 1920×1080 `0` lỗi console):**
  - **Pha 1 — Trọng lượng thực SI & 5+4 Compound Colliders (`TransportPhysicsProfile.js`):** Đủ 18 Đầu kéo (`6,500–13,200 kg`, CoG lệch trước Fifth-Wheel `1.65–2.15 m`, `Y=1.05 m`) & 32 Rơ-moóc (`3,800–15,800 kg`); 5 khối đầu kéo + 4 khối moóc chạm bánh `Y = 0.000 m` & `deckTopY` chuẩn tới `1 mm`.
  - **Pha 2 — Single-World Rapier3D CCD (`substeps=8`, `solverIterations=16`), Khớp Kingpin 0 mm & Bứt gãy `125 kN` (`RapierBackend.js`, `RiggingMultibodyBridge.js`, `TransportMultibodyPhysics.js`):** Đồng bộ tâm CoG Three.js ↔ Rapier3D (`nodePos = p_rig - q_rig * c_rig` → sai số tách khớp `0.000 m`, chúi mũi tự nhiên `19–22°`); **Hard Floor Guard** (`minY >= -0.008 m`, 0 mm chìm sàn); cơ chế bứt gãy Kingpin quá tải / mỏi treo ngược (`KINGPIN_SHEARED`) tạo giật ngược Newton III & rơi tự do `-9.81 m/s²`.
  - **Pha 3 & 4 — Móp hư hỏng AAA, Reset 100% & 2 Xe A/B (`TransportImpactDestruction.js`, `FullResetHealHelper.js`, `TransportHazardHud.js`, `TransportScenarioPanel.js`):** Va đập `> 1.8 m/s` gây móp đỉnh lưới thật (`DynamicMeshDentingEngine`), trầy sơn, tia lửa/bụi bê tông, decal nứt sàn, rung camera & âm thanh CC0; bấm Reset phục hồi `< 0.0001 m`; hiển thị bảng tải thực (`Đầu kéo + Moóc + Hàng`), thanh **Ứng suất Kingpin (%)**, công tắc bứt gãy & 2 xe `Moóc A ↔ B` không xuyên nhau.
  - **Pha 5 — Nghiệm thu 6/6 Cổng & Khóa lại `[LOCK-01]`:** `test/v53_aaa_transport_multibody_physics.test.js` (4/4), 4 ảnh Playwright 1080p (`v53_1..4_*.png`) xác nhận trực quan 0 mm tách khớp & 0 mm chìm sàn, khóa cứng lại `[LOCK-01]` trong `STATE.md`.
- **✅ ĐÃ HOÀN TẤT V5.2 (`draft/safelift3d-v5-2-iso6346-anatomy-surface-lock` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `112/112` Vitest `630` tests + Build `7.83s` + Playwright `5/5` 1920×1080 `0` lỗi console):**
  - **Pha 1 — Giải mã ISO 6346 & 16 Vùng Giải phẫu SI (`Iso6346Decoder.js`, `ContainerAnatomyCatalog.js`):** Giải mã 11 ký tự + bảng tính **Check Digit Mod-11 từng bước** (xử lý dư `10 → 0`), giải mã 4 ký tự Size/Type cho đủ **35 mã ISO**, xác minh `maxGrossKg === tareKg + payloadKg`, 0% thương hiệu hãng thứ 3 (White-Label `ISOU`, `INTL CLASS · ISO 1496`, `MARITIME LOGISTICS`, `ISO-BUILD`).
  - **Pha 2 — Đại tu Cửa sau 4 Khoang Chuẩn (`IsoDoorGeometryLayout.js`, `IsoDoorStencilRenderer.js`):** Đo thực tế 4 thanh khóa `Rod #1..#4`, ẩn hoàn toàn stencil cũ lỗi đen, vẽ Canvas `1024×2048` WCAG 2.1 Trắng/Đen chia chính xác `Bay L1 / L2 / R1 / R2` gắn con cánh cửa (`0 mm` đè chạm thanh khóa/chữ).
  - **Pha 3 — Khóa bề mặt 0 mm Bay & ISO Tank + Đổi tem động (`SurfaceConformalDecal.js`, `ContainerMaritimeTagsHook.js`):** 2 vị trí bấm Seal chuẩn **ISO 17712 / TIR** trên `Rod #3` (`#1 Tai khóa tay cầm`, `#2 Lỗ cam đáy TIR`, `Cả 2`, `Tắt`) + Thẻ treo CY gắn con `Door_Right_Pivot`; ISO Tank `22T6/22T8/42T6` ẩn placard tĩnh kẹt sau thang, hàn khay nhôm có chân giá thép vào `Tank_Frame` cách `ladderBBox >= 120 mm` (`<= 5 mm` khung) & uốn cong `16×4` ôm vỏ trụ bồn (`<= 4 mm`); đổi nhanh biển IMDG đồng bộ đủ 4 mặt.
  - **Pha 4 & 5 — Interactive Anatomy Inspector & Kiểm chứng 6/6 Cổng (`ContainerAnatomyHotspots.js`, `ContainerAnatomyInspectorUi.js`, `ContainerAnatomyAppBridge.js`, `iso_anatomy_inspector.css`):** Hover 30 Hz + SVG Leader Line + Thẻ giải mã Mod-11/Size-Type + Đổi tem/Seal nhanh khi Click ghim + chế độ **ISO Callout** (tự ẩn mặt khuất & chống tràn khung 3D) đồng bộ trên cả `/academy/` & `/app/`; Golden Tests `test/v52_iso6346_inspector_and_surface_lock.test.js` (4/4) & E2E 1080p xanh 6/6 cổng.
- **✅ ĐÃ HOÀN TẤT V5.1 (`draft/safelift3d-v5-1-physics-twistlock-decals` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `111/111` Vitest `626` tests + Build `8.21s` + Playwright `5/5` 1920×1080 `0` lỗi console):**
  - **Pha 1 — Gù Twistlock 3D ISO 1161 & 4 góc độc lập (`TrailerTwistlockVisuals.js`, `TrailerTwistlockInterlock.js`, `TransportScenarioPanel.js`):** Hộp đế đúc `186×98×186 mm` + bù tựa `+38 mm` bao kín 100% gù tĩnh GLB (0 z-fighting), đầu nấm vát `104×56×68 mm` + tay gạt rèn ngang đồng bộ xoay `0° ↔ 90°`, bỏ hoàn toàn quả cầu lơ lửng; khóa độc lập 4 góc `FL/FR/RL/RR` + chặn mở gù giữa không trung (`trailerMinY > 0.08m`).
  - **Pha 2 — Tem/Nhãn & Seal 3D bám mặt thực + Uốn cong ISO Tank (`CurvedSurfaceDecalHelper.js`, `MaritimeTagPlacer.js`, `ContainerMaritimeTagsHook.js`, `MaritimeTagPopover.js`):** Raycast 5 điểm khóa sóng tôn `maxDepth + 2 mm` (`<= 4 mm`); uốn cong lưới `16×4` ôm trụ bồn ISO Tank (`<= 5 mm`); Bolt Seal & Hanging Tag gắn con trực tiếp `Door_Right_Pivot` bám tai khóa (`<= 15 mm`); Popover click song ngữ VI/EN đồng bộ `/app/` & `/academy/`.
  - **Pha 3 — Khe hở Quay cua SAE J701 / ISO 1726 (`generated_transport_specs.js`, `TransportFleetCatalog.js`, `TractorTrailerCoupler.js`):** Đo đỉnh thực 18 Đầu kéo × 32 Moóc (`576` cặp), áp dụng Sliding Fifth-Wheel Offset đảm bảo 100% cặp hợp lệ đạt `straightGap >= 0.65 m` & `turn45 >= 0.15 m`, tiếp xúc mâm kéo `< 5 mm`, bánh chạm sàn `Y = 0`.
  - **Pha 4 — Vật lý Đa vật thể 6-DOF Rapier3D (`TransportPhysicsProfile.js`, `TransportMultibodyPhysics.js`, `TransportHazardHud.js`):** Compound Box Colliders rắn (`1.0 m` drop xuyên `1.0 mm <= 10 mm`), khớp `SphericalJoint` Kingpin + 4 khớp gù góc; gỡ chặn nút tời giả — kéo lúc `LOCKED` nhấc bổng moóc (`trailerMinY > 0.30 m`), bênh gập Kingpin (`+8.4° > 5°`), nhấc cầu sau đầu kéo (`+1.49 m`), tăng Hook Load `+9.8 t` & bật Banner ĐỎ + còi CC0 (`TWISTLOCK_LOCKED_LIFT_HAZARD`).
  - **Pha 5 & 6 — Tinh gọn Repo Diet & Nghiệm thu 6/6 Cổng:** Xóa 69 PNG trùng lặp trong `public/models/maritime-tags/textures/` (`public/models`: `142.34 → 140.50 MB`, `dist`: `180.25 → 178.44 MB`), giữ 2 fallback mesh đang dùng, siết `.gitignore` (`*.zip`, `_RAW_ASSETS/`, `3Dmodels/`, `_BACKUPS_LOCAL/`, `backsweep.com/`); tạo Golden Tests `test/v51_twistlock_conformal_tractor_physics.test.js` (5/5) & chụp ảnh Chromium 1080p.
- **✅ ĐÃ HOÀN TẤT V5.0 (`draft/safelift3d-v4-7-physics-perf-133007122026` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `110/110` Vitest `621` tests + Build `6.56s` + Playwright `5/5` `0` lỗi console):**
  - **Tem/Nhãn Hàng Hải chuẩn ISO/IMDG (`/app/` & `/academy/`):** `SafeLiftTagCatalog.js` + `MaritimeTagRandomizer.js` + `MaritimeTagPlacer.js` + `ContainerMaritimeTagsHook.js` gắn tự động & ngẫu nhiên đúng chuẩn (CSC/Bolt Seal/HC `>=2.85m`/Reefer 440V/4-mặt IMDG/ẩn khi Flat Rack gập vách), bù tâm `-H/2` (`/app/`) vs đáy `0` (`/academy/`).
  - **Nén Meshopt+WebP 63 GLB (`454.4 MB → 74.2 MB`) & 13 Ngáng STS Fleet CAD:** `scripts/sync_v50_3d_assets.mjs`, `StsFleetCatalog.js`, `StsFleetCadLoader.js` (MeshoptDecoder + LRU cache) nối vào `StsSpreaderMeshBuilder.js`.
  - **Đội xe 18 Đầu kéo × 32 Rơ-moóc SI 1:1 & 3 Kịch bản nâng (`Đất ↔ Moóc`, `Moóc A ↔ B`):** `TransportFleetCatalog.js` + `TractorTrailerCoupler.js` (khớp Fifth-Wheel ↔ Kingpin `<1mm`, xoay `+Z→+X`, sạch 100% thương hiệu thứ 3), `TransportRigLoader.js`, `TransportRigBuilder.js`, `TerrainGeometryAndSupport.js` (`supportY` sàn moóc, 0 ảnh hưởng khi tắt), `TransportScenarioPanel.js`.
  - **Khóa An Toàn Gù Twistlock Moóc Chở Container (`TrailerTwistlockInterlock.js` & `TrailerTwistlockVisuals.js`):** Mặc định `LOCKED` chặn nâng tại `step_engine.js` & `LiftMission3DVisualizer.js`, mở/khóa xoay `90°` trong `0.85s` + nháy đỏ & âm thanh cơ khí Web Audio CC0.
- **✅ ĐÃ HOÀN TẤT V4.7 (`draft/safelift3d-v4-7-physics-perf-133007122026` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `109/109` Vitest `616` tests + Build + Playwright `3/3` `0` lỗi console):**
  - Khơi thông cổng Kit V8.2 (`kit_governance_and_scripts.test.js` 5/5) và tự lọc thư mục `.gitignore` khỏi `auto_map.ps1`/`auto_check.ps1` (`660` file sạch).
  - Hoàn tất cơ học dầm nhiều tầng 4/8 điểm (`MultiTierRiggingLayout.js`, `BeamRestAndVisuals.js`, `BeamSolidDepenetration.js`, `footprint_rig.js`, `prelift_reset.js`), nâng `spatial8`/`inline8` `>= 2.0m` cân bằng đủ 8 nhánh.
  - Đồng bộ ma sát Khô/Mưa ướt & lực ghìm Tagline đơn phương vào `normal_hoist` (`NormalHoistPhysicsSync.js` ↔ `XpbdFrameOrchestrator.js` & `XpbdGroundAndDamping.js`).
  - Tối ưu 60 FPS iGPU: giảm pool cáp còn `36×32` + tắt đổ bóng phụ (`468` `shadowCasters < 1200`), Zero-Alloc cache 29 điểm `contactLocals`, vá sạch `VÙNG NGUY HIỂM` Tab 6 & ổn định screenshot E2E.
- **✅ ĐÃ HOÀN TẤT V4.6.1 (KIỂM TOÁN ỔN ĐỊNH, ĐỒNG BỘ RULE ANTIGRAVITY + CURSOR & DỌN CODE CHẾT):**
  - Đồng bộ & vá cắt xén 24 KB: `AGENTS.md` (`15.3 KB`), `GEMINI.md` (`1.1 KB` pointer), `.cursor/rules/auto_kit.mdc` (`15.4 KB`, bỏ `.cursorrules` trùng lặp); bật `trigger: always_on` cho `.agents/rules/safelift3d_v4_*.md` và khóa cứng lại `[LOCK-01..06]`.
  - Xóa `src/styles/composer_modal.css`, `src/utils/localCadVault.js`, ~142 dòng HTML ẩn & ~105 dòng listener chết trong `app/index.html` + `src/sim/library/core.js`, dọn `docs/ui-after/` cũ & `docs/SafeLift3D_v4_Upgrade_Kit_v2/` (giữ 2 JSON `specs/example_*.manifest.json` cho Golden Test). Xanh 6/6 cổng (`107/107` Vitest `606` tests + Playwright `2/2`).
- **✅ ĐÃ HOÀN TẤT TRỌN BỘ SAFELIFT3D V4.6 (`feat/safelift3d-v4-aaa-upgrade` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng: `107/107` Vitest `607` tests + Playwright `2/2` `0` lỗi console + 4 ảnh `1920×1080`):**
  - **Bước 1:** Khôi phục Ngăn kéo phải **6 Tab (3×2)** đúng trình tự truyền lực (`Biên móc → Dầm ngáng → Cáp treo → Hàng hóa → Điểm nâng → Hiện trường`, phím `1..6`, VI/EN sạch 100% — vá tận gốc `applyLang` phát `safelift:language-changed`), đồng bộ Design System (`rigging_cards_6tab.css`), Tab 6 gom 3 Accordion (`6.1/6.2/6.3`) sạch tiếng Việt (`LiftMissionUiController.js`).
  - **Bước 2:** Đại tu Tab 3 với `RiggingEquipmentSvg.js` (13 SVG kỹ thuật chia 4 tiểu mục `3.1A–3.1D` lưới 2 cột bo tròn `10px`, giữ nguyên binding `RiggingStoreCardsBinder.js`).
  - **Bước 3:** Nâng cấp `/studio/` 3 Bước (`StudioPortDragAttach.js`: khay 4 điểm nâng SVG kéo thả / chấm gắn Raycaster tạo tai cẩu 3D hữu hình `0mm` vuông góc bề mặt, `TransformControls` trượt 3D, 3 nút đối xứng 1 chạm, `RoomEnvironment` IBL CAD sáng `#E5E9EF`, bỏ đánh số cũ `3A/4A`, hết cắt chữ `PADEYE_HOLE`).
  - **Bước 4:** Mở rộng `e2e/safelift3d_v4_aaa.spec.js`, chụp 4 ảnh `docs/ui-after/v46_*.png`, đồng bộ `CONTEXT.md` (`<= 80` dòng) và commit sạch trên `feat/safelift3d-v4-aaa-upgrade`.
- **✅ ĐÃ HOÀN TẤT TRỌN BỘ SAFELIFT3D V4.5 (`feat/safelift3d-v4-aaa-upgrade` — `0` chạm `[LOCK-01..06]`, xanh 6/6 Cổng + 4 ảnh `1920×1080`):**
  - **Pha 1:** Chuẩn thẻ lưới 2 cột `3.1` & chuyển dropdown `Hồ Sơ & Chuẩn` + 4 popover thanh đỉnh sang **Compact Menu List** (`215–280px`), bỏ trùng nút `Xếp Khối Phương Án`.
  - **Pha 2:** Tái cấu trúc Ngăn kéo phải thành **5 Tab chuẩn kỹ sư** (`1. Hàng` gom cụm `[Dựng/Gập vách] + [Có hàng/Rỗng] + [Phủ bạt]` → `2. Ngáng` → `3. Điểm` → `4. Cáp` → `5. Móc/Site` Accordion qua `FiveTabFlowEnhancer.js`); thêm bộ minh họa SVG sạch bản quyền (`VisualPlanStackSvg.js`) vào `Xếp Khối Phương Án`.
  - **Pha 3:** Thiết kế lại `/studio/` kiểu **Meshy AI + nền Xám sáng AutoCAD (`#E5E9EF`)** 3 Bước (`1. Khối 3D` nạp `.GLB/.OBJ` + tạo nhanh Hộp/Trụ/Skid → `2. Vật lý & Điểm móc` → `3. Thử & Dùng Ngay` Rapier3D), sửa dứt điểm lỗi lệch `COLLIDER_*` / `CoG` / `PORT_*` khi đổi `originRule`/xoay/scale (`syncGeometryAndOverlays`), tinh gọn lối vào trong `/app/`.
  - **Pha 4:** Xóa sạch 9 file thừa/trùng lặp (giảm bundle `/app/` `-51.5 KB`), rút `UnifiedPhysicsRuntime.js` xuống `244` dòng (`<= 245`), xanh `architecture:gate`, `ip_and_trademark_guard` (`5/5`), `golden_physics_invariants` + `v4_real_wiring_integration` (`12/12`), `vite build` + `check:dist`, và Playwright Chromium `2/2` (`0` lỗi console) + 4 ảnh `1920×1080` trong `docs/ui-after/`.
- **Bước tiếp theo:** Chờ Founder nghiệm thu thực tế tại `/app/` và `/studio/`, sau đó chạy `./scripts/manual_chot_ban.ps1` để chốt bản ổn định về `main`.

---

## 5. CHECKLIST NGHIỆM THU TRƯỚC KHI CHỐT `STABLE VERSION`
- [x] Toàn bộ file code mới từ v4.0 → v4.6.1 đều `<= 250` dòng, mở đầu `@purpose`, không sinh `patch*.js` (xác minh bởi `./scripts/auto_check.ps1`).
- [x] Giữ nguyên Physics Quarantine (`/src/core/` thuần SI; `[LOCK-01..06]` khóa cứng) và qua `npm run architecture:gate`.
- [x] Đã tích hợp bộ tự kiểm chứng 6 cổng `./scripts/auto_verify.ps1` và cập nhật `auto_memory/HISTORY.md` + `auto_memory/MAP.md` qua `./scripts/auto_log.ps1`.
- [x] Mốc `v5.5` đã qua toàn bộ **`115/115` file Vitest (`644` tests)**, `npm run build`, `npm run check:dist`, Playwright Chromium 1920×1080 (`5/5`, 4 ảnh kiểm chứng `v55_1..4_*.png`, `0` lỗi console) và giữ **0 chạm `[LOCK-01..06]`**.
