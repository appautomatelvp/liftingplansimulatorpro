# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 5 (WAVE 5: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long `src/sim/gear/editor.js` (`3.665` dòng) xuống `< 250` dòng (`207` dòng thực tế, giảm `-94,4%`) theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 21 module chuyên trách (`90–230` dòng/file) đặt tại `src/sim/gear/modules/`.
> **Trạng thái:** `DONE` (Hoàn tất 8/8 bước & nghiệm thu xanh 100% ngày 2026-12-01).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-195201122026 (test - refactor-wave5-gear-editor).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & KẾT QUẢ QUÉT PHỤ THUỘC TRƯỚC KHI TÁCH
- **Phát hiện duy nhất 1 bài test kiểm tra thẳng chuỗi mã nguồn `src/sim/gear/editor.js` (KHÔNG thuộc `[LOCKED]`):**
  - `test/v2_ux_dunnage_ruler_regression.test.js` (dòng 47–50): kiểm tra 3 chuỗi logic Multi-select nhóm cùng loại (`'Multi-select: group similar kinds together'`, `'if (kind === \'sling\') renderSlingInspector(body, items);'`, `'sel.forEach(s => {'`).
  - → **Bước 6** cập nhật đúng đường dẫn kiểm tra trong `test/v2_ux_dunnage_ruler_regression.test.js` đọc gộp `src/sim/gear/editor.js` + `src/sim/gear/modules/*.js` (cùng mẫu đã dùng ở dòng 98–102 của chính file test đó) để tiếp tục kiểm chứng mã thực tế chạy trên trình duyệt.
- **Kiểm tra chéo toàn bộ `src/sim/`:**
  - `src/sim/scene.js` gọi `onPointerDown`, `onPointerMove`, `onPointerUp`.
  - `src/sim/physics/step_engine.js` gọi `gearIsSelected`, `gearIsCtrlHover`.
  - `src/sim/telemetry.js` gọi `refreshGearLive`, `updateGearSelectionRings`.
  - `src/sim/session/*` & `src/sim/ui-layout.js` & `src/sim/state.js` gọi `freshGear`, `gearRecord`, `releaseBeamLengthOverrides`, `clearSlingLengthOverridesForBeamChange`, `restoreUserRigs`, `syncRigFitButton`, `cargoIsoFamily`, `isoSiblingPresets`, `applyIsoCargoPresetFromEditor`, `renderGearFields`, `openGearEditor`, `closeGearEditor`, `bindGearEditor`.
  - 8 biến/hàm `window.*` cần giữ nguyên 100%: `window.clearSlingLengthOverridesForBeamChange`, `window.openGearEditor`, `window.closeGearEditor`, `window.applyIsoCargoPresetFromEditor`, `window.cargoIsoFamily`, `window.isoSiblingPresets`, `window.isOogCapableCargo`, `window.simState`.
- **Tái sử dụng đúng cầu nối sạch của Đợt 1–4 (KHÔNG đụng `[LOCK-05]` `src/sim/manifest.js`):**
  1. Đặt toàn bộ 21 module con (`85–230` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/gear/modules/*.js`, nhận tường minh phụ thuộc qua tham số `deps` + 1 túi trạng thái tương tác dùng chung `_gearRt` (giữ `cutHoverKey`, `cutHoverMarker`, `ctrlPickActive`, `ctrlPickPointer`, `gearMarquee`, `marqueeSelect`, `pendingCtrlSelect` không bị phân mảnh hay cấp phát rác).
  2. Gom xuất qua `src/sim/gear/modules/index.js` (`~50` dòng) và thêm đúng **+1 dòng** `export * as GearModules from '../sim/gear/modules/index.js';` vào `src/graphics/index.js` → cả trình duyệt Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.GearModules`.
  3. Giữ đầy đủ toàn bộ hàm wrapper mỏng và 8 gán `window.*` trong `src/sim/gear/editor.js` (`~150` dòng `< 250`) qua 1 hàm gom `_gearDeps()`.

## 2. RỦI RO & PHÒNG NGỪA
- **Các hàm lớn nội bộ (`renderCargoInspectorBody` 320 dòng, `renderSlingInspector` 495 dòng, `onPointerDown/Move/Up` 417 dòng):** Không bê nguyên khối >250 dòng sang 1 file mới mà chia theo ranh giới chức năng tự nhiên:
  - `renderCargoInspectorBody` → tách thành `CargoInspectorIsoAndCog.js` (Phần A Container/ISO + Phần C CoG) và `CargoInspectorOogSection.js` (Phần B Hàng quá khổ OOG/Flat Rack/Open Top).
  - `renderSlingInspector` → tách thành 3 file: `SlingInspectorTypeAndDia.js` (Phần 1 Loại cáp/Cấp bền/Số sợi/Đường kính), `SlingInspectorSpecsAndSwl.js` (`createAutoField` + Phần 2 Chiều dài/SWL/Khối lượng/SF/Tăng đơ) và `SlingInspectorFieldSync.js` (Phần 3 Đo đạc thực địa & đồng bộ cùng tầng).
  - Tương tác chuột 3D (`onPointerDown`, `onPointerMove`, `finishPendingCtrlClick`, `onPointerUp`) → truyền getter/setter tường minh cho các biến `let` ở shared scope (`camera`, `dragTarget`, `dragPlane`, `isDragging`, `lastPointer`, `hoverGear`, `prevFollowWorldPos`, `rulerDragActive`...) qua `_gearDeps()` để giữ 100% tương thích kéo thả CoG 3 trục, kéo đặt Thước 3D, kéo móc cẩu, Ctrl-Marquee và cắt cáp.
- **Tránh lỗi `gearIsSelected` / `gearIsCtrlHover` trong vòng lặp 60 FPS:** Giữ `_gearRt` làm tham chiếu object cố định, không cấp phát object mới khi chỉ kiểm tra hover/chọn trong `step_engine.js`.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 5 này):** Rút mỏng trọn bộ `src/sim/gear/editor.js` (`3.665` → `~150` dòng) qua 8 bước lát mỏng an toàn, giữ 100% hành vi chọn/multi-select, kéo thả CoG/Ruler/Hook, Inspector, cắt/nối cáp, nghiệm thu xanh 100% Vitest + `architecture:gate` + `vite build` + `check:dist` + Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 5):** Các file vật lý/vẽ lớn còn lại (`step_engine.js`, `draw_update.js`, `beams_seed.js`, `hoist_contacts.js`, `prelift_reset.js`) để sang các đợt tiếp theo.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không thay đổi bất kỳ hành vi chọn/multi-select thiết bị, khung quét Marquee Ctrl+kéo, raycast chuột 3D, kéo thả CoG 3 trục, kéo đặt Thước đo cao độ 3D, bảng Inspector Cáp/Ma ní/Dầm/Kiện, hay công cụ Cắt/Nối cáp thủ công nào.
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 8 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 5)

| Bước | File mới / sửa (`< 250` dòng/file) | Hàm / Khối di chuyển | `editor.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/gear/modules/GearCoreAndOverrides.js` (~160 dòng)<br>`src/sim/gear/modules/SpreaderInspectorAndRigLib.js` (~215 dòng)<br>`src/sim/gear/modules/index.js` + `src/graphics/index.js` (+1 dòng) | `freshGear`, `gearIsSelected`, `gearIsCtrlHover`, `gearRecord`, `gearItemLabel`, `gearTitle`, `gearItemKey`, `mainMemberId`, `subMemberIds`, `releaseBeamLengthOverrides`, `clearSlingLengthOverridesForBeamChange`, `appendSpreaderInspector`, `addMemberPick`, `addMemberCable`, `saveCurrentRigToLibrary`, `applyUserRig`, `mountUserRigCard`, `restoreUserRigs`, `syncRigFitButton` | **3.665 → ~3.340 dòng** |
| **Bước 2** | `src/sim/gear/modules/CutToolHoverAndPick.js` (~205 dòng)<br>`src/sim/gear/modules/CutToolActionsAndRepair.js` (~205 dòng) | `selectedCargoSupportCables`, `selectedRiggingCables`, `selectedRiggingActionText`, `cutSelectedRiggingCables`, `ensureCutHoverMarker`, `clearCutHoverVisual`, `pickSlingCutHit`, `updateCutToolHover`, `syncCutToolButton`, `setCutToolActive`, `collapsePanelsForCanvasClick`, `cutFractionAlongCable`, `cutCableAtHit`, `repairSelectedRiggingCables`, `syncGearEditorActionLabels` | **~3.340 → ~2.960 dòng** |
| **Bước 3** | `src/sim/gear/modules/GearAutoMathAndWidgets.js` (~185 dòng)<br>`src/sim/gear/modules/CargoIsoAndOogActions.js` (~220 dòng) | `calculateAutoSlingSWL`, `calculateAutoSlingMass`, `createStepperControl`, `createSliderRow`, `cargoIsoFamily`, `isOogCapableCargo`, `isDeckOogCargo`, `isoSiblingPresets`, `shortIsoChipLabel`, `applyIsoCargoPresetFromEditor`, `toggleOogHasCargoFromEditor`, `applyOogFieldFromEditor`, `applyCargoDimFromEditor`, `bindGearCogMapCanvas` | **~2.960 → ~2.580 dòng** |
| **Bước 4** | `src/sim/gear/modules/CargoInspectorIsoAndCog.js` (~180 dòng)<br>`src/sim/gear/modules/CargoInspectorOogSection.js` (~155 dòng) | `renderCargoInspector`, `renderCargoInspectorBody` (Phần A Container/ISO + Phần B Hàng quá khổ OOG + Phần C CoG) | **~2.580 → ~2.265 dòng** |
| **Bước 5** | `src/sim/gear/modules/SlingInspectorTypeAndDia.js` (~215 dòng)<br>`src/sim/gear/modules/SlingInspectorSpecsAndSwl.js` (~225 dòng)<br>`src/sim/gear/modules/SlingInspectorFieldSync.js` (~100 dòng) | `createAutoField`, `renderSlingInspector` (Phần 1 Loại cáp/Grade/Parts/Đường kính, Phần 2 Chiều dài/SWL/Khối lượng/SF/Tăng đơ, Phần 3 Đo đạc thực địa & đồng bộ tầng) | **~2.265 → ~1.735 dòng** |
| **Bước 6** | `src/sim/gear/modules/GenericGearAndFieldsRenderer.js` (~215 dòng)<br>`src/sim/gear/modules/GearFieldCommitAndModal.js` (~170 dòng)<br>`test/v2_ux_dunnage_ruler_regression.test.js` (cập nhật 1 khối đọc nguồn) | `renderGenericGearFields`, `renderGearFields` (Multi-select gộp cùng loại), `commitTargetsFromInput`, `commitGearField`, `openGearEditor`, `closeGearEditor` | **~1.735 → ~1.400 dòng** |
| **Bước 7** | `src/sim/gear/modules/GearMeshAndPosResolver.js` (~125 dòng)<br>`src/sim/gear/modules/CtrlPickHighlightController.js` (~155 dòng)<br>`src/sim/gear/modules/GearSelectionAndRings.js` (~165 dòng)<br>`src/sim/gear/modules/GearMarqueeSelector.js` (~165 dòng)<br>`src/sim/gear/modules/GearRaycastPicker.js` (~215 dòng) | `collectMeshesForGearItem`, `worldPosForGearItem`, `ensureCtrlPickCircle`, `isTypingFocusTarget`, `setCtrlPickMode`, `clearCtrlHoverHighlight`, `ensureCtrlHoverRing`, `applyCtrlHoverHighlight`, `updateCtrlPickHover`, `refreshGearLive`, `updateGearSelectionRings`, `normalizeGearItem`, `setGearSelection`, `applyGearSelection`, `ensureMarqueeEl`, `updateMarqueeEl`, `worldToScreenPx`, `collectGearItemsInScreenRect`, `finishMarqueeSelect`, `pickGearHit`, `screenDistToWorld`, `screenDistToBox3`, `pickGearNearPointer` | **~1.400 → ~670 dòng** |
| **Bước 8** | `src/sim/gear/modules/GearEditorBinderAndGizmos.js` (~160 dòng)<br>`src/sim/gear/modules/ViewportPointerDownHandler.js` (~210 dòng)<br>`src/sim/gear/modules/ViewportPointerMoveUpHandler.js` (~230 dòng) | `bindGearEditor`, `getInteractiveGizmos`, `hookDragNowMs`, `setHookDragCommand`, `onPointerDown`, `onPointerMove`, `finishPendingCtrlClick`, `onPointerUp` | **~670 → ~150 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.GearModules` + Tách Lõi Gear, Override Resets, Spreader Inspector & Thư viện Rig
- [x] **Tạo mới:** `src/sim/gear/modules/GearCoreAndOverrides.js` (`< 180` dòng), `src/sim/gear/modules/SpreaderInspectorAndRigLib.js` (`< 235` dòng), `src/sim/gear/modules/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as GearModules`), `src/sim/gear/editor.js` (dựng `_gearRt` + `_gearDeps()` + wrapper mỏng, giữ `window.clearSlingLengthOverridesForBeamChange`).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1.

### Bước 2: Tách Trọn bộ Công cụ Cắt cáp / Nối cáp (`Cut Tool`) & Nhãn Nút Hành động
- [x] **Tạo mới:** `src/sim/gear/modules/CutToolHoverAndPick.js` (`< 225` dòng), `src/sim/gear/modules/CutToolActionsAndRepair.js` (`< 225` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2.

### Bước 3: Tách Toán SWL/Mass Tự động, Widget Stepper/Slider & Cụm Cargo ISO/OOG/Bản đồ CoG
- [x] **Tạo mới:** `src/sim/gear/modules/GearAutoMathAndWidgets.js` (`< 205` dòng), `src/sim/gear/modules/CargoIsoAndOogActions.js` (`< 235` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js` (giữ `window.applyIsoCargoPresetFromEditor`, `window.cargoIsoFamily`, `window.isoSiblingPresets`, `window.isOogCapableCargo`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3.

### Bước 4: Tách Bảng Inspector Kiện hàng (`CargoInspector`: ISO Container, OOG & CoG)
- [x] **Tạo mới:** `src/sim/gear/modules/CargoInspectorIsoAndCog.js` (`< 205` dòng), `src/sim/gear/modules/CargoInspectorOogSection.js` (`< 180` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4.

### Bước 5: Tách Bảng Inspector Cáp treo 3 Phần (`SlingInspector` + `createAutoField`)
- [x] **Tạo mới:** `src/sim/gear/modules/SlingInspectorTypeAndDia.js` (`< 235` dòng), `src/sim/gear/modules/SlingInspectorSpecsAndSwl.js` (`< 240` dòng), `src/sim/gear/modules/SlingInspectorFieldSync.js` (`< 120` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5.

### Bước 6: Tách Inspector Thiết bị chung, Multi-select, Lưu Trường & Đóng/Mở Modal
- [x] **Tạo mới:** `src/sim/gear/modules/GenericGearAndFieldsRenderer.js` (`< 235` dòng), `src/sim/gear/modules/GearFieldCommitAndModal.js` (`< 195` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js` (giữ `window.openGearEditor`, `window.closeGearEditor`), cập nhật đọc nguồn trong `test/v2_ux_dunnage_ruler_regression.test.js` (kiểm tra gộp `editor.js` + `src/sim/gear/modules/*.js`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 6.

### Bước 7: Tách Ctrl-Pick Hover, Selection Rings, Khung quét Marquee & Raycast Picking
- [x] **Tạo mới:** `src/sim/gear/modules/GearMeshAndPosResolver.js` (`< 145` dòng), `src/sim/gear/modules/CtrlPickHighlightController.js` (`< 175` dòng), `src/sim/gear/modules/GearSelectionAndRings.js` (`< 185` dòng), `src/sim/gear/modules/GearMarqueeSelector.js` (`< 185` dòng), `src/sim/gear/modules/GearRaycastPicker.js` (`< 235` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 7.

### Bước 8: Tách `bindGearEditor`, Gizmos/Hook Drag & Tương tác chuột Viewport (`onPointerDown/Move/Up`) + Nghiệm thu cuối Đợt 5
- [x] **Tạo mới:** `src/sim/gear/modules/GearEditorBinderAndGizmos.js` (`< 180` dòng), `src/sim/gear/modules/ViewportPointerDownHandler.js` (`< 230` dòng), `src/sim/gear/modules/ViewportPointerMoveUpHandler.js` (`< 245` dòng).
- [x] **Sửa:** `src/sim/gear/modules/index.js`, `src/sim/gear/editor.js` (rút gọn còn **`~150` dòng `< 250` — thoát hẳn danh sách `⚠️>300`!**).
- [x] **Nghiệm thu cuối Đợt 5 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/gear/modules/` (22 file) và `src/sim/gear/editor.js` đều `< 250` dòng.
  2. `npm run architecture:gate`
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%)
  4. `npm run build` & `npm run check:dist`
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p`
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
