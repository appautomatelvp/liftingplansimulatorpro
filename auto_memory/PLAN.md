# KẾ HOẠCH TRIỂN KHAI (PLAN) — TÁI CẤU TRÚC AN TOÀN ĐỢT 3 (WAVE 3: STRANGLER FIG)
> **Mục đích:** Tách mỏng file khủng long `src/sim/session/ui_units_bom.js` (`1.968` dòng) xuống `< 250` dòng theo kiến trúc Strangler Fig (`ADR-001` & `ADR-002`) thành 13 module chuyên trách (`< 250` dòng/file) đặt tại `src/sim/session/modules/`.
> **Trạng thái:** `DONE` (Hoàn tất 6/6 bước — `ui_units_bom.js`: `1.968` → **`85` dòng**, `-95,7%`; toàn bộ 15 file `< 250` dòng; `90/90` Vitest, `architecture:gate`, `vite build`, `check:dist` & Playwright xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-183501122026 (test - refactor-wave3-ui-units-bom).zip`).

---

## 1. GIẢ ĐỊNH ĐÃ CHỌN & CƠ CHẾ KẾT NỐI KHÔNG ĐỤNG `[LOCK-05]` (`src/sim/manifest.js`)
- **Kết quả kiểm tra trước khi lập kế hoạch:**
  - Quét toàn bộ `test/` và `e2e/`: **0 bài test nào đọc thẳng mã nguồn `ui_units_bom.js`** (100% kiểm thử qua hành vi runtime).
  - Quét toàn bộ `src/sim/`: **0 file nào dùng trực tiếp hằng `M_TO_FT`/`FT_TO_M`** bên ngoài `ui_units_bom.js`; mọi tương tác bên ngoài đều gọi qua 21 hàm và 10 hàm `window.*` (`getRiggingTopology`, `getRiggingBOM`, `updateRiggingBOMUI`, `syncCableControlsSelection`, `syncSlingSlidersFromState`, `updateCableQuickSelector`, `updateStsBeamDimUI`, `applyStsAttachMode`, `applyLiftingBeamModes`, `applyStsSpreaderSize`).
- **Tái sử dụng đúng cầu nối đã thành công tuyệt đối ở Đợt 1 & Đợt 2:**
  1. Đặt toàn bộ 13 module con (`105–220` dòng/file, mở đầu `// @purpose: ...`) tại `src/sim/session/modules/*.js`, truyền tường minh phụ thuộc qua tham số `deps` (`{ THREE, CAE, state, phy, ... }`).
  2. Gom xuất qua `src/sim/session/modules/index.js` (`~45` dòng) và thêm đúng **+1 dòng** `export * as SessionModules from '../sim/session/modules/index.js';` vào `src/graphics/index.js` → cả trình duyệt Vite (`boot.js`) lẫn Vitest (`sim_test_harness.js`) tự nhận `GFX.SessionModules` mà **KHÔNG sửa `src/sim/manifest.js` (`[LOCK-05]`)**.
  3. Giữ đầy đủ 21 hàm wrapper mỏng + 10 gán `window.*` trong `src/sim/session/ui_units_bom.js` (`~145` dòng `< 250`) với 1 hàm gom `_sessionDeps()` duy nhất để mọi file khác gọi vào không bao giờ bị `undefined` hay circular dependency.

## 2. RỦI RO & PHÒNG NGỪA
- **2 hàm lớn trong file gốc (`syncOogCargoUI` 291 dòng & `initSlingControls` 601 dòng):** Không bê nguyên khối >250 dòng sang 1 file mới mà chia theo ranh giới nghiệp vụ rõ ràng:
  - `syncOogCargoUI` → tách thành `LpCogAndOogDefaults.js` (khởi tạo mặc định OOG + badge + LP/CoG sliders) và `OogCargoUiSync.js` (đồng bộ giao diện Flat Rack/Platform/Open Top).
  - `initSlingControls` → tách thành 4 binder chuyên trách (`SlingBeamControlsBinder.js`, `SlingTierLengthBinder.js`, `SlingSelectionAndHangerBinder.js`, `SlingWllUnitSafetyBinder.js`), nối tiếp hàm `onUpperChange`/`onLowerChange` trả về để nút bước/preset dùng lại 100% logic cũ, không lặp code.

## 3. PHẠM VI MVP & BỔ SUNG SAU
- **MVP (Làm trong Đợt 3 này):** Rút mỏng trọn bộ 21 hàm trong `src/sim/session/ui_units_bom.js` (`1.968` → `~145` dòng) qua 6 bước lát mỏng an toàn, giữ 100% hành vi hiện có, nghiệm thu xanh 100% Vitest + `architecture:gate` + `vite build` + `check:dist` + Playwright.
- **BỔ SUNG SAU (Không làm trong Đợt 3):** Các file phình lớn khác (`step_engine.js`, `draw_update.js`, `beams_seed.js`, `hoist_contacts.js`) sẽ để sang các đợt tiếp theo.

---

## 4. RÀNG BUỘC AN TOÀN TUYỆT ĐỐI (ZERO-REGRESSION)
- **100% Behavior Preservation:** Không đổi bất kỳ hành vi UI, đổi đơn vị `m ⇄ ft`, bảng vật tư BOM, điều khiển OOG, STS/H-Beam, thanh kéo cáp, WLL/đường kính cáp hay nút preset an toàn ASME B30.9 nào.
- **CẤM ĐỤNG `[LOCK-01..06]`:** Tuyệt đối không sửa `src/core/physics-world/*`, `src/core/standards/*`, `src/core/*` (`[LOCK-03]`), `firestore.rules`, `src/sim/manifest.js` + 6 shim, `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`.
- **Giữ nguyên Physics Quarantine:** Cấm import DOM/Three.js vào `src/core/`.
- **Mỗi bước = 1 commit sạch** và bắt buộc đo số dòng `< 250` + chạy `npm run architecture:gate` + `npx vitest run` (`90/90` file, `518/518` tests) xanh 100% mới sang bước kế tiếp.

---

## 5. BẢNG TỔNG HỢP LỘ TRÌNH 6 BƯỚC LÁT MỎNG (STRANGLER FIG WAVE 3)

| Bước | File mới / sửa | Hàm di chuyển | `ui_units_bom.js` Trước → Sau |
|---|---|---|---|
| **Bước 1** | `src/sim/session/modules/LpCogAndOogDefaults.js` (~135 dòng)<br>`src/sim/session/modules/OogCargoUiSync.js` (~195 dòng)<br>`src/sim/session/modules/index.js` + `src/graphics/index.js` (+1 dòng) | `selectLPTab`, `syncLPSlidersFromState`, `syncCoGSlidersFromState`, `syncOogCargoUI` (chia sạch phần mặc định/badge vs đồng bộ slider OOG) | **1.968 → ~1.675 dòng** |
| **Bước 2** | `src/sim/session/modules/UnitConversionUi.js` (~105 dòng)<br>`src/sim/session/modules/RiggingTopologyResolver.js` (~160 dòng)<br>`src/sim/session/modules/RiggingBomUiRenderer.js` (~105 dòng) | `M_TO_FT`, `FT_TO_M`, `isImperial`, `toDisplayLen`, `fromInputLen`, `getLenUnit`, `updateUnitDisplayElements`, `getRiggingTopology`, `getRiggingBOM`, `updateRiggingBOMUI` | **~1.675 → ~1.365 dòng** |
| **Bước 3** | `src/sim/session/modules/CableSelectorAndSelection.js` (~145 dòng)<br>`src/sim/session/modules/SlingSlidersSync.js` (~205 dòng) | `updateCableQuickSelector`, `syncCableControlsSelection`, `syncSlingSlidersFromState` | **~1.365 → ~1.050 dòng** |
| **Bước 4** | `src/sim/session/modules/StsAndBeamModeUi.js` (~155 dòng)<br>`src/sim/session/modules/StsAttachAndSizeActions.js` (~220 dòng) | `updateLiftingBeamModeUI`, `updateStsBeamDimUI`, `applyLiftingBeamModes`, `applyStsAttachMode`, `applyStsSpreaderSize` | **~1.050 → ~705 dòng** |
| **Bước 5** | `src/sim/session/modules/SlingBeamControlsBinder.js` (~125 dòng)<br>`src/sim/session/modules/SlingTierLengthBinder.js` (~175 dòng) | `initSlingControls` phần 0–2 (thanh kéo/preset chiều dài Dầm, nút STS/H-Beam/Auto-fit, thanh kéo & góc cáp Tầng 1 Upper + Tầng 2 Lower) | **~705 → ~445 dòng** |
| **Bước 6** | `src/sim/session/modules/SlingSelectionAndHangerBinder.js` (~215 dòng)<br>`src/sim/session/modules/SlingWllUnitSafetyBinder.js` (~130 dòng) | `initSlingControls` phần 3–7 (cáp đang chọn, cáp giữa Hanger, nút bước/preset Tier 1/2/Selected, Sync/Reset/Clear, WLL/SWL, đường kính cáp, nút đổi `m ⇄ ft`, nút preset ASME B30.9) | **~445 → ~145 dòng (`< 250`!)** |

---

## 6. CHI TIẾT TỪNG BƯỚC & CHỐT KIỂM CHỨNG

### Bước 1: Dựng cầu nối `GFX.SessionModules` + Tách cụm LP/CoG & Bảng Hàng Quá Khổ OOG
- [x] **Tạo mới:** `src/sim/session/modules/LpCogAndOogDefaults.js` (`< 160` dòng), `src/sim/session/modules/OogCargoUiSync.js` (`< 220` dòng), `src/sim/session/modules/index.js`.
- [x] **Sửa:** `src/graphics/index.js` (+1 dòng `export * as SessionModules`), `src/sim/session/ui_units_bom.js` (thay dòng `6–354` bằng wrapper mỏng + `_sessionDeps()`).
- [x] **CẤM đụng:** Toàn bộ `[LOCK-01..06]`.
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 1.

### Bước 2: Tách cụm Đổi Đơn vị (`m ⇄ ft`) + Phân tích Cấu trúc Cáp (`Topology`) & Bảng Vật tư BOM
- [x] **Tạo mới:** `src/sim/session/modules/UnitConversionUi.js` (`< 120` dòng), `src/sim/session/modules/RiggingTopologyResolver.js` (`< 175` dòng), `src/sim/session/modules/RiggingBomUiRenderer.js` (`< 120` dòng).
- [x] **Sửa:** `src/sim/session/modules/index.js`, `src/sim/session/ui_units_bom.js` (giữ đầy đủ wrapper & `window.getRiggingTopology`, `window.getRiggingBOM`, `window.updateRiggingBOMUI`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 2.

### Bước 3: Tách cụm Bộ chọn Cáp Nhanh & Đồng bộ Thanh Kéo Cáp (`SlingSlidersSync`)
- [x] **Tạo mới:** `src/sim/session/modules/CableSelectorAndSelection.js` (`< 165` dòng), `src/sim/session/modules/SlingSlidersSync.js` (`< 225` dòng).
- [x] **Sửa:** `src/sim/session/modules/index.js`, `src/sim/session/ui_units_bom.js` (giữ đầy đủ wrapper & `window.syncCableControlsSelection`, `window.syncSlingSlidersFromState`, `window.updateCableQuickSelector`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 3.

### Bước 4: Tách cụm Giao diện & Hành động Chuyển Chế độ H-Beam / STS Spreader
- [x] **Tạo mới:** `src/sim/session/modules/StsAndBeamModeUi.js` (`< 175` dòng), `src/sim/session/modules/StsAttachAndSizeActions.js` (`< 235` dòng).
- [x] **Sửa:** `src/sim/session/modules/index.js`, `src/sim/session/ui_units_bom.js` (giữ đầy đủ wrapper & `window.updateStsBeamDimUI`, `window.applyStsAttachMode`, `window.applyLiftingBeamModes`, `window.applyStsSpreaderSize`).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 4.

### Bước 5: Tách Phần đầu `initSlingControls` (Điều khiển Dầm/STS & Cáp Tầng 1/Tầng 2)
- [x] **Tạo mới:** `src/sim/session/modules/SlingBeamControlsBinder.js` (`< 145` dòng), `src/sim/session/modules/SlingTierLengthBinder.js` (`< 195` dòng).
- [x] **Sửa:** `src/sim/session/modules/index.js`, `src/sim/session/ui_units_bom.js` (gọi 2 binder trong `initSlingControls` và truyền các hàm `onUpperChange`/`onLowerChange` sang phần còn lại).
- [x] **Kiểm tra xong:** Đo số dòng `< 250` + `npm run architecture:gate` + `npx vitest run` (`90/90`) + commit Bước 5.

### Bước 6: Tách Phần cuối `initSlingControls` (Cáp Chọn, Hanger, Nút Bước/Preset, WLL/Đường kính, Đổi Đơn vị & ASME B30.9) + Nghiệm thu cuối Đợt 3
- [x] **Tạo mới:** `src/sim/session/modules/SlingSelectionAndHangerBinder.js` (`< 235` dòng), `src/sim/session/modules/SlingWllUnitSafetyBinder.js` (`< 150` dòng).
- [x] **Sửa:** `src/sim/session/modules/index.js`, `src/sim/session/ui_units_bom.js` (rút gọn còn **`~145` dòng `< 250` — thoát hẳn danh sách `⚠️>300`!**).
- [x] **Nghiệm thu cuối Đợt 3 (chạy tuần tự, không chạy song song Vitest + Playwright):**
  1. Kiểm tra số dòng 100% file trong `src/sim/session/modules/` và `src/sim/session/ui_units_bom.js` đều `< 250` dòng.
  2. `npm run architecture:gate`
  3. `npx vitest run` (`90/90` file, `518/518` tests xanh 100%)
  4. `npm run build` & `npm run check:dist`
  5. `npx playwright test e2e/unified-physics.spec.js --project=fhd-1080p`
  6. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
