# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 1 (WAVE 1: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long `src/sim/cargo/specialty_meshes.js` (2.528 dòng) xuống `< 250` dòng theo chuẩn Strangler Fig (`ADR-001` & `ADR-002`) và dọn sạch `backsweep.com/` khỏi `auto_memory/MAP.md`.
> **Trạng thái:** `DONE` (Đã hoàn tất 6/6 bước ngày 2026-12-01 — `specialty_meshes.js` giảm từ `2.528` → `228` dòng `< 250`, toàn bộ 14 file con trong `src/sim/cargo/meshes/` đều `< 250` dòng; `90/90` Vitest `518/518` tests, `architecture:gate`, `vite build`, `check:dist` và Playwright `unified-physics` xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-173401122026 (test - refactor-wave1-specialty-meshes).zip`).

---

## CƠ CHẾ KẾT NỐI AN TOÀN KHÔNG ĐỤNG `[LOCK-05]` (`src/sim/manifest.js`)
- `src/sim/manifest.js` (`[LOCK-05]`) ghép nối 28 file trong `src/sim/` vào cùng 1 closure (`new Function(...)`) nên bên trong `specialty_meshes.js` **không thể** dùng câu lệnh ES `import` trực tiếp.
- **Giải pháp chuẩn đã có sẵn trong kiến trúc:** Cả `src/app/boot.js` (trình duyệt Vite) lẫn `test/sim_test_harness.js` (Vitest) đều đã nạp `GFX` từ `src/graphics/index.js`. Vì vậy:
  1. Toàn bộ 12 module con mới đặt tại `src/sim/cargo/meshes/*.js` (mỗi file `< 250` dòng, có `// @purpose: ...`, nhận tường minh `{ THREE, MATS, state, phy, ... }` qua tham số — không phụ thuộc biến toàn cục ẩn).
  2. Gom xuất qua 1 điểm `src/sim/cargo/meshes/index.js` (`~25` dòng) và re-export `export * as SpecialtyMeshes from '../sim/cargo/meshes/index.js'` trong `src/graphics/index.js` (+1 dòng).
  3. Giữ nguyên mọi tên hàm wrapper mỏng (`function ...(...) { return GFX.SpecialtyMeshes....(...); }`) và gắn `window.*` trong `src/sim/cargo/specialty_meshes.js` → **100% file khác gọi vào không bao giờ bị `undefined` hay circular dependency, không cần sửa `src/sim/manifest.js`!**

---

## RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không thay đổi bất kỳ công thức vật lý, kích thước 3D, màu sắc hay UI nào.
- **KHÔNG sửa** bất kỳ file `[LOCKED]` nào (`LOCK-01..06`, gồm `src/sim/manifest.js`, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`).
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mọi file mới `< 250` dòng** (có `// @purpose: ...`), mỗi bước 1 commit sạch, và **sau MỖI bước bắt buộc chạy `npx vitest run` (`90/90`) + `npm run architecture:gate` xanh 100%** mới sang bước kế tiếp.

---

## BẢNG TỔNG HỢP LỘ TRÌNH 6 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 1)

| Bước | File mới / sửa | Hàm di chuyển | `specialty_meshes.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `scripts/auto_map.ps1` (+1 mục loại trừ `"backsweep.com"`)<br>`src/sim/cargo/meshes/ReeferMachineryMesh.js` (~165 dòng)<br>`src/sim/cargo/meshes/OpenTopIsoMesh.js` (~215 dòng)<br>`src/sim/cargo/meshes/index.js` + `src/graphics/index.js` (+1 dòng) | `addReeferMachineryUnit`, `addOpenTopTopAssembly`, `addIsoFamily` | **2.528 → ~2.165 dòng** |
| **Bước 2** | `src/sim/cargo/meshes/VehicleCarMesh.js` (~175 dòng)<br>`src/sim/cargo/meshes/VesselShipMesh.js` (~160 dòng) | `addRealisticCar`, `addRealisticShip` | **~2.165 → ~1.860 dòng** |
| **Bước 3** | `src/sim/cargo/meshes/IsoContainerCargoBuilder.js` (~230 dòng)<br>`src/sim/cargo/meshes/IndustrialCargoBuilder.js` (~235 dòng) | `applyXRayToCargo`, `CARGO_MESH_NAMES`, `buildCargoMesh` (nhánh ISO + nhánh thiết bị công nghiệp/tùy chỉnh) | **~1.860 → ~1.320 dòng** |
| **Bước 4** | `src/sim/cargo/meshes/StsFitAndCadMeasure.js` (~175 dòng)<br>`src/sim/cargo/meshes/StsFeetAndHeadblock.js` (~155 dòng) | `isoTwistlockSpan`, `stsFtFromCargoLength`, `stsSpreaderSizeIndependent`, `resolveStsFitToCargo`, `measureStsCadFramePlanSpan`, `measureStsCadTwistlockSpan`, `addIsoTwistlockFeet`, `ensureStsHeadblockVisual`, `clearStsHeadblockVisual`, `updateStsHeadblockVisual` | **~1.320 → ~1.030 dòng** |
| **Bước 5** | `src/sim/cargo/meshes/BeamCatalogAndMass.js` (~230 dòng)<br>`src/sim/cargo/meshes/BeamHardwareDressing.js` (~150 dòng) | `memberCatalog`, `memberStore`, `memberSpec`, `getLPBoundingSpan`, `beamOuterDiameter`, `memberDiameter`, `estimateMemberStructuralMassKg`, `computeRiggingMassBreakdown`, `addLugPlate`, `addModuliftEnd`, `dressTubularStrut`, `tagMember`, `addPickMark`, `addJointShackle` | **~1.030 → ~640 dòng** |
| **Bước 6** | `src/sim/cargo/meshes/StsSpreaderMeshBuilder.js` (~185 dòng)<br>`src/sim/cargo/meshes/MultiBeamMeshBuilder.js` (~235 dòng) | `BEAM_MESH_NAMES`, toàn bộ nhánh dựng ngáng trong `rebuildSpreaderVisuals` (`container_spreader`, `spreader`, `lifting_beam`, `cascaded`, `modular_truss`, `frame`, `basket`, `inline4/inline8/spatial8`) | **~640 → ~235 dòng (`< 250`!)** |

---

## CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dọn `backsweep.com/` khỏi `auto_map.ps1` + Tách cụm Container Lạnh & Open-Top (`ReeferMachineryMesh.js`, `OpenTopIsoMesh.js`)
- [x] Thêm `"backsweep.com"` vào `$ExcludeDirs` trong `scripts/auto_map.ps1` (đã có trong `.gitignore`, giảm >100.000 dòng tham khảo khỏi `auto_memory/MAP.md`).
- [x] Tạo `src/sim/cargo/meshes/ReeferMachineryMesh.js` (`< 180` dòng) & `src/sim/cargo/meshes/OpenTopIsoMesh.js` (`< 225` dòng) + `src/sim/cargo/meshes/index.js`, nối qua `src/graphics/index.js` (`GFX.SpecialtyMeshes`).
- [x] Giữ wrapper mỏng trong `specialty_meshes.js`.
- [x] Kiểm chứng: `npx vitest run` (`90/90`) + `npm run architecture:gate` + commit Bước 1.

### Bước 2: Tách cụm Phương tiện & Tàu thuyền (`VehicleCarMesh.js`, `VesselShipMesh.js`)
- [x] Tạo `src/sim/cargo/meshes/VehicleCarMesh.js` (`< 185` dòng) & `src/sim/cargo/meshes/VesselShipMesh.js` (`< 170` dòng).
- [x] Giữ wrapper `addRealisticCar` / `addRealisticShip` trong `specialty_meshes.js`.
- [x] Kiểm chứng: `npx vitest run` (`90/90`) + `npm run architecture:gate` + commit Bước 2.

### Bước 3: Tách Bộ dựng Kiện hàng 3D (`IsoContainerCargoBuilder.js`, `IndustrialCargoBuilder.js`)
- [x] Tách `applyXRayToCargo`, `CARGO_MESH_NAMES` và toàn bộ 530 dòng của `buildCargoMesh` thành 2 module `< 240` dòng theo ranh giới ISO Container/FlatRack/Tank vs Thiết bị công nghiệp/Máy biến áp/Tàu/Xe/Thùng gỗ/Custom.
- [x] Giữ wrapper `applyXRayToCargo` / `buildCargoMesh` trong `specialty_meshes.js`.
- [x] Kiểm chứng: `npx vitest run` (`90/90`) + `npm run architecture:gate` + commit Bước 3.

### Bước 4: Tách cụm Đo & Căn chỉnh Ngáng STS + Headblock (`StsFitAndCadMeasure.js`, `StsFeetAndHeadblock.js`)
- [x] Tách 10 hàm STS (`isoTwistlockSpan` → `updateStsHeadblockVisual`) thành 2 module `< 190` dòng.
- [x] Giữ đầy đủ wrapper & gán `window.resolveStsFitToCargo`, `window.isStsDirectAttach`, `window.updateStsHeadblockVisual`, `window.clearStsHeadblockVisual` trong `specialty_meshes.js`.
- [x] Kiểm chứng: `npx vitest run` (`90/90`) + `npm run architecture:gate` + commit Bước 4.

### Bước 5: Tách Bộ tính Khối lượng Dầm & Phụ kiện Lắp ghép Ngáng (`BeamCatalogAndMass.js`, `BeamHardwareDressing.js`)
- [x] Tách `memberCatalog`, `memberSpec`, `getLPBoundingSpan`, `estimateMemberStructuralMassKg`, `computeRiggingMassBreakdown` vào `BeamCatalogAndMass.js` (`< 240` dòng) và các hàm `addLugPlate`, `addModuliftEnd`, `dressTubularStrut`, `addPickMark`, `addJointShackle` vào `BeamHardwareDressing.js` (`< 165` dòng).
- [x] Giữ nguyên wrapper & biến `jointLinks` dùng chung trong `specialty_meshes.js`.
- [x] Kiểm chứng: `npx vitest run` (`90/90`) + `npm run architecture:gate` + commit Bước 5.

### Bước 6: Tách Bộ dựng 3D Ngáng STS & Các Loại Ngáng Đa Dầm (`StsSpreaderMeshBuilder.js`, `MultiBeamMeshBuilder.js`) + Nghiệm thu cuối Đợt 1
- [x] Tách nhánh `container_spreader` của `rebuildSpreaderVisuals` vào `StsSpreaderMeshBuilder.js` (`< 200` dòng) và các nhánh còn lại (`spreader`, `lifting_beam`, `cascaded`, `modular_truss`, `frame`, `basket`, `inline4/8`, `spatial8`) vào `MultiBeamMeshBuilder.js` (`< 245` dòng).
- [x] `src/sim/cargo/specialty_meshes.js` gọn còn **`~235` dòng (`< 250` dòng — thoát khỏi danh sách `⚠️>300`!)**.
- [x] **Nghiệm thu cuối Đợt 1 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%)
  2. `npm run architecture:gate`
  3. `npm run build` & `npm run check:dist`
  4. `npx playwright test e2e/unified-physics.spec.js`
  5. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` (tự làm sạch `auto_memory/MAP.md`) và `./scripts/auto_check.ps1`.
