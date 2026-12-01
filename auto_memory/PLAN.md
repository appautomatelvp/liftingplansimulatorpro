# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 4 (WAVE 4: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long LỚN NHẤT toàn dự án `src/sim/session/presets_events.js` (`3.681` dòng) xuống `< 250` dòng (`~120` dòng, giảm `-96,7%`) theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 19 module chuyên trách (`< 250` dòng/file) đặt tại `src/sim/session/presets/`.
> **Trạng thái:** `DONE` (Hoàn tất 8/8 bước — `presets_events.js`: `3.681` → **`156` dòng**, `-95,8%`; toàn bộ 22 file `< 250` dòng; `90/90` Vitest, `architecture:gate`, `vite build`, `check:dist` & Playwright xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-190801122026 (test - refactor-wave4-presets-events).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & KẾT QUẢ QUÉT PHỤ THUỘC TRƯỚC KHI TÁCH
- **Phát hiện 2 bài test kiểm tra thẳng chuỗi mã nguồn `presets_events.js` (cả 2 đều KHÔNG thuộc `[LOCKED]`):**
  1. `test/v3_ruler_drag_hoist_sts_gear_regression.test.js` (dòng 90–91): kiểm tra chuỗi `'if (!rec || !rec.userSet || rec._manualLengthOverride) return;'` trong khối `Nhấc thử`. → **Bước 6** cập nhật đúng đường dẫn file kiểm tra sang `src/sim/session/presets/HoistTrialAndResetBinder.js` để tiếp tục kiểm chứng mã thực tế chạy trên trình duyệt.
  2. `test/cog_gizmo_drag.test.js` (dòng 107–111): kiểm tra sự tồn tại của 4 ID `btn-qt-angle`, `btn-qt-tension`, `btn-qt-ruler`, `btn-qt-cog`. → **Bước 7** cập nhật đường dẫn kiểm tra sang `src/sim/session/presets/TopDropdownsAndTogglesBinder.js` để tiếp tục kiểm chứng đúng nơi gắn sự kiện thật.
- **Kiểm tra chéo toàn bộ `src/sim/`:**
  - `src/sim/session/prelift_reset.js`, `src/sim/session/ui_units_bom.js`, `src/sim/session/modules/SlingWllUnitSafetyBinder.js` gọi `applyPullAnglePreset`, `applyMinSafeRiggingPreset`, `applyAbsoluteSafeRiggingPreset`.
  - `src/sim/state.js`, `src/sim/ui-layout.js`, `src/sim/gear/editor.js` gọi `openRightDrawer`, `closeRightDrawer`, `toggleRightDrawer`, `syncSheetButtons`, `setupUIEvents`. (`ui-layout.js` có getter `isDrawerOpen` riêng, không đọc biến toàn cục).
  - `src/sim/library/core.js` gọi `libText`.
- **Tái sử dụng đúng cầu nối sạch của Đợt 1–3 (KHÔNG đụng `[LOCK-05]` `src/sim/manifest.js`):**
  1. Đặt toàn bộ 19 module con (`85–235` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/session/presets/*.js`, nhận tường minh phụ thuộc qua tham số `deps` (`{ THREE, CAE, RIG, state, phy, ... }`).
  2. Gom xuất qua `src/sim/session/presets/index.js` (`~35` dòng) và thêm đúng **+1 dòng** `export * as PresetModules from '../sim/session/presets/index.js';` vào `src/graphics/index.js` → cả trình duyệt Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.PresetModules`.
  3. Giữ đầy đủ toàn bộ hàm wrapper mỏng (`applyPullAnglePreset`, `applyMinSafeRiggingPreset`, `applyAbsoluteSafeRiggingPreset`, `syncDrawerHeaderLanguage`, `openRightDrawer`, `closeRightDrawer`, `toggleRightDrawer`, `syncSheetButtons`, `toggleLeftPanel`, `toggleRightPanel`, `UI_EN`, `UI_VI`, `libText`, `applyTextTranslation`, `applyAttributeTranslations`, `applyPhrases`, `observeLiveTranslations`, `applyLang`, `syncSoundButton`, `setupUIEvents`, `updateSiteEngineeringCalculations`) + toàn bộ gán `window.*` trong `src/sim/session/presets_events.js` (`~120` dòng `< 250`) qua 1 hàm gom `_presetDeps()`.

## 2. RỦI RO & PHÒNG NGỪA
- **Khối từ điển `UI_EN` dài `913` dòng (dòng `309–1221`):** Không bê nguyên 913 dòng vào 1 file mới (sẽ vi phạm luật `< 250` dòng). Chia làm 4 mảnh từ điển tĩnh theo nhóm chức năng (`UiDictCoreNav.js`, `UiDictCargoRigging.js`, `UiDictPhysicsControls.js`, `UiDictToolsAndMisc.js`, mỗi file `~225–235` dòng `< 250`) rồi ghép bằng `Object.assign({}, ...)` trong `UiI18nEngine.js`, giữ nguyên 100% khóa/giá trị dịch VI ↔ EN (kể cả thứ tự ghi đè nếu có khóa trùng).
- **Biến trạng thái dùng chung trong `presets_events.js`:** Các biến cục bộ (`drawerState`, `localeObserverStarted`, `hoistHoldArmed`, `isDraggingMap`, `syncDisplayOptionsUI`, `closeAllTopDropdowns`) được lưu trong túi trạng thái rõ ràng hoặc truyền qua kết quả trả về giữa các binder — không làm rò rỉ hay mất trạng thái giữa các lần bấm nút.
- **Khối `setupUIEvents()` dài `2.044` dòng:** Được tách lần lượt theo đúng 12 phần nguyên bản thành 11 binder chuyên trách (`110–235` dòng/file), giữ nguyên thứ tự đăng ký sự kiện DOM 100%.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 4 này):** Rút mỏng trọn bộ `src/sim/session/presets_events.js` (`3.681` → `~120` dòng) qua 8 bước lát mỏng an toàn, giữ 100% hành vi, nghiệm thu xanh 100% Vitest + `architecture:gate` + `vite build` + `check:dist` + Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 4):** Các file phình còn lại (`step_engine.js`, `draw_update.js`, `beams_seed.js`, `hoist_contacts.js`, `prelift_reset.js`) để sang các đợt tiếp theo.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không đổi bất kỳ hành vi preset ASME B30.9, chuyển ngôn ngữ VI/EN, nút Kéo/Hạ/Nhấc thử/Nhớm cáp/Hạ đất/Reset/Cắt cáp, thẻ Cẩu/Kiện/Dầm/Cáp, bản đồ CoG 2D, Display Popover, 4 Quick Toggles, Camera `Auto/Giữ/Góc/Fly`, Dual 3D/2D hay tính toán Tab 6 Công trường.
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 8 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 4)

| Bước | File mới / sửa (`< 250` dòng/file) | Hàm / Khối di chuyển | `presets_events.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/session/presets/AsmeSafetyPresets.js` (~155 dòng)<br>`src/sim/session/presets/DrawerAndPanelController.js` (~165 dòng)<br>`src/sim/session/presets/index.js` + `src/graphics/index.js` (+1 dòng) | `applyPullAnglePreset`, `applyMinSafeRiggingPreset`, `applyAbsoluteSafeRiggingPreset`, `syncDrawerHeaderLanguage`, `openRightDrawer`, `closeRightDrawer`, `toggleRightDrawer`, `syncSheetButtons`, `toggleLeftPanel`, `toggleRightPanel` | **3.681 → ~3.410 dòng** |
| **Bước 2** | `src/sim/session/presets/UiDictCoreNav.js` (~230 dòng)<br>`src/sim/session/presets/UiDictCargoRigging.js` (~230 dòng)<br>`src/sim/session/presets/UiDictPhysicsControls.js` (~230 dòng)<br>`src/sim/session/presets/UiDictToolsAndMisc.js` (~230 dòng)<br>`src/sim/session/presets/UiI18nEngine.js` (~225 dòng) | Toàn bộ `UI_EN` (913 dòng chia 4 mảnh `< 240` dòng) + `UI_VI`, `libText`, `applyTextTranslation`, `I18N_ATTRIBUTES`, `applyAttributeTranslations`, `applyPhrases`, `observeLiveTranslations`, `applyLang`, `syncSoundButton` | **~3.410 → ~2.305 dòng** |
| **Bước 3** | `src/sim/session/presets/ThemeGraphicsAndPanelsBinder.js` (~210 dòng)<br>`src/sim/session/presets/CargoAndOogCardsBinder.js` (~210 dòng) | `setupUIEvents` phần đầu + mục 1–5B: Graphics/HDRI/Dark Studio theme, nút Drawer phải, thu gọn panel/clean view, X-Ray, chọn Cẩu, thẻ Thư viện Kiện & bảng OOG/Bạt phủ | **~2.305 → ~1.925 dòng** |
| **Bước 4** | `src/sim/session/presets/LpAndCogMapBinder.js` (~175 dòng)<br>`src/sim/session/presets/DimensionsAndOogSteppersBinder.js` (~180 dòng)<br>`src/sim/session/presets/RiggingStoreCardsBinder.js` (~160 dòng) | `setupUIEvents` mục 6–9: Tab LP1–LP4, bản đồ CoG 2D kéo thả, thanh kéo/stepper kích thước L/W/H/Weight/CoG/OOG, nút Reset CoG, thẻ chọn Dầm/Cáp/Phụ kiện | **~1.925 → ~1.470 dòng** |
| **Bước 5** | `src/sim/session/presets/HoistHeightAndSlewBinder.js` (~110 dòng)<br>`src/sim/session/presets/HoistPendantHoldBinder.js` (~230 dòng) | `setupUIEvents` mục 10 (nửa đầu): Cao độ móc `num-hook-y`/`inp-hook-y`, quay cần Slew, nút nhấn giữ Kéo/Hạ tay bấm Pendant & tốc độ tời (`window.syncHoistSpeedUI`) | **~1.470 → ~1.150 dòng** |
| **Bước 6** | `src/sim/session/presets/HoistTrialAndResetBinder.js` (~235 dòng)<br>`test/v3_ruler_drag_hoist_sts_gear_regression.test.js` (cập nhật 1 dòng đường dẫn kiểm tra tĩnh) | `setupUIEvents` mục 10 (nửa sau): Các nút mô phỏng hợp nhất (`Nhấc thử`, `Nhớm cáp`, `Hạ đất`, `Reset`, `Cắt cáp`) | **~1.150 → ~930 dòng** |
| **Bước 7** | `src/sim/session/presets/DisplayOptionsSyncBinder.js` (~160 dòng)<br>`src/sim/session/presets/TopDropdownsAndTogglesBinder.js` (~170 dòng)<br>`test/cog_gizmo_drag.test.js` (cập nhật 1 dòng đường dẫn kiểm tra tĩnh) | `setupUIEvents` mục 11: Tùy chọn hiển thị 3D (`window.syncDisplayOptionsUI`), dropdown thanh trên (`closeAllTopDropdowns`), HUD phụ, All/None, checkbox & 4 Quick Toggles (`btn-qt-*`) | **~930 → ~665 dòng** |
| **Bước 8** | `src/sim/session/presets/OrientationAndDualProjBinder.js` (~230 dòng)<br>`src/sim/session/presets/CameraModesBinder.js` (~160 dòng)<br>`src/sim/session/presets/SiteEngineeringCalculator.js` (~220 dòng) | `setupUIEvents` mục 12 + Camera (`applyYawChange`, `window._dualProj`, `window.syncCameraFollowUI`, `Auto/Giữ/Góc/Fly`) + `updateSiteEngineeringCalculations` (Tab 6 Công trường) | **~665 → ~120 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.PresetModules` + Tách ASME B30.9 Safety Presets & Điều khiển Drawer/Panel
- [x] **Tạo mới:** `src/sim/session/presets/AsmeSafetyPresets.js` (`< 175` dòng), `src/sim/session/presets/DrawerAndPanelController.js` (`< 185` dòng), `src/sim/session/presets/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as PresetModules`), `src/sim/session/presets_events.js` (thay dòng `5–308` bằng `_presetDeps()` + wrapper mỏng, giữ nguyên `window.applyMinSafeRiggingPreset`, `window.applyAbsoluteSafeRiggingPreset`, `window.initSlingControls`).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1.

### Bước 2: Tách Bộ từ điển Song ngữ `UI_EN` (4 mảnh `< 240` dòng) & Bộ máy dịch `UiI18nEngine` + `syncSoundButton`
- [x] **Tạo mới:** `src/sim/session/presets/UiDictCoreNav.js`, `UiDictCargoRigging.js`, `UiDictPhysicsControls.js`, `UiDictToolsAndMisc.js`, `UiI18nEngine.js` (mỗi file `< 245` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js` (giữ `const UI_EN = ...`, `const UI_VI = ...` và wrapper mỏng cho `libText`, `applyTextTranslation`, `applyAttributeTranslations`, `applyPhrases`, `observeLiveTranslations`, `applyLang`, `syncSoundButton`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`, gồm `test/i18n_keys.test.js`) + commit Bước 2.

### Bước 3: Tách `setupUIEvents` phần đầu + mục 1–5B (Đồ họa/HDRI/Dark Studio, Panel, X-Ray, Chọn Cẩu, Thẻ Kiện & OOG)
- [x] **Tạo mới:** `src/sim/session/presets/ThemeGraphicsAndPanelsBinder.js` (`< 230` dòng), `src/sim/session/presets/CargoAndOogCardsBinder.js` (`< 230` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js` (gọi 2 binder trong `setupUIEvents()`, giữ nguyên `window._studioTheme`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3.

### Bước 4: Tách `setupUIEvents` mục 6–9 (Tab LP1–LP4, Bản đồ CoG 2D, Kích thước/OOG Steppers & Thẻ Dầm/Cáp/Phụ kiện)
- [x] **Tạo mới:** `src/sim/session/presets/LpAndCogMapBinder.js` (`< 195` dòng), `src/sim/session/presets/DimensionsAndOogSteppersBinder.js` (`< 205` dòng), `src/sim/session/presets/RiggingStoreCardsBinder.js` (`< 180` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4.

### Bước 5: Tách `setupUIEvents` mục 10 nửa đầu (Cao độ Móc, Slew, Tay bấm Nhấn giữ Kéo/Hạ & Tốc độ Tời)
- [x] **Tạo mới:** `src/sim/session/presets/HoistHeightAndSlewBinder.js` (`< 130` dòng), `src/sim/session/presets/HoistPendantHoldBinder.js` (`< 245` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js` (giữ nguyên `window.syncHoistSpeedUI`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5.

### Bước 6: Tách `setupUIEvents` mục 10 nửa sau (Nút Hợp nhất `Nhấc thử`, `Nhớm cáp`, `Hạ đất`, `Reset`, `Cắt cáp`)
- [x] **Tạo mới:** `src/sim/session/presets/HoistTrialAndResetBinder.js` (`< 245` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js`, cập nhật 1 dòng đường dẫn kiểm tra nguồn trong `test/v3_ruler_drag_hoist_sts_gear_regression.test.js` (trỏ vào `HoistTrialAndResetBinder.js`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 6.

### Bước 7: Tách `setupUIEvents` mục 11 (Tùy chọn Hiển thị 3D, Dropdown Thanh trên, HUD phụ & 4 Quick Toggles)
- [x] **Tạo mới:** `src/sim/session/presets/DisplayOptionsSyncBinder.js` (`< 180` dòng), `src/sim/session/presets/TopDropdownsAndTogglesBinder.js` (`< 190` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js` (giữ nguyên `window.syncDisplayOptionsUI` & `closeAllTopDropdowns`), cập nhật 1 dòng đường dẫn kiểm tra nguồn trong `test/cog_gizmo_drag.test.js` (trỏ vào `TopDropdownsAndTogglesBinder.js`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 7.

### Bước 8: Tách `setupUIEvents` mục 12 + Camera Modes + `updateSiteEngineeringCalculations` (Tab 6) & Nghiệm thu cuối Đợt 4
- [x] **Tạo mới:** `src/sim/session/presets/OrientationAndDualProjBinder.js` (`< 245` dòng), `src/sim/session/presets/CameraModesBinder.js` (`< 180` dòng), `src/sim/session/presets/SiteEngineeringCalculator.js` (`< 235` dòng).
- [x] **Sửa:** `src/sim/session/presets/index.js`, `src/sim/session/presets_events.js` (rút gọn còn **`~120` dòng `< 250` — xóa sổ file khủng long LỚN NHẤT toàn dự án!**).
- [x] **Nghiệm thu cuối Đợt 4 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/session/presets/` (20 file) và `src/sim/session/presets_events.js` đều `< 250` dòng.
  2. `npm run architecture:gate`
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%)
  4. `npm run build` & `npm run check:dist`
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p`
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
