# SafeLift3D v5.2 — Chuẩn hóa Ký hiệu Container ISO 6346 / IMDG 1:1, Khóa Bề Mặt 0 mm Bay & Hệ Thống Soi Giải Phẫu Tương Tác

- **STATUS:** `ACTIVE`
- **Nhánh thực thi:** `draft/safelift3d-v5-2-iso6346-anatomy-surface-lock` (tách từ mốc `v5.1` đã xanh 6/6 cổng, có backup checkpoint)
- **Khóa `[LOCK-01..06]` & Physics Quarantine:** **0 chạm tuyệt đối `[LOCK-01..06]`**; `src/core/` thuần SI (`m, kg, rad`, 0 DOM, 0 Three.js); **0% thương hiệu hãng thứ 3** (dùng White-Label trung tính `ISOU`, `INTL CLASS · ISO 1496`, `MARITIME LOGISTICS`, `ISO-BUILD`); mọi file mới/sửa `< 250` dòng; giữ `shadowCasters < 1200`.
- **Phát hiện thực địa từ quét `.glb` thật (`22G1`, `22U6`, `22T6`):**
  - Cửa sau Dry/HC/Reefer/Hard-Top có sẵn 2 primitive lỗi cũ `left_door_stencil` & `right_door_stencil` trên `Door_Left_Pivot` (`+Z`) & `Door_Right_Pivot` (`-Z`), cùng 4 thanh khóa `dark_steel/galv_steel` tại khoảng `Z_local ≈ ±0.45 m` & `±0.94 m` → ẩn 2 primitive cũ, đo chính xác 4 thanh khóa thực tế để chia đúng **4 khoang sạch `Bay L1 / L2 / R1 / R2`** (0 mm đè thanh khóa, 0 chấm đen lỗi texture).
  - ISO Tank `22T6` có sẵn primitive tĩnh lỗi `imdg_placard` (bị kẹt sau thang `galv_steel`) và `tank_plate` → ẩn 2 primitive tĩnh này, đo `Tank_Vessel` (`R ≈ 1.076 m`), `Tank_Frame` & `ladderBBox` để gắn khay nhôm 3D có chân thép hàn sát khung (0 mm bay, cách thang `>= 120 mm`) và uốn cong `16×4` ôm vỏ trụ bồn (`<= 4 mm`).

## Các bước thực thi (5 Pha MVP — <= 3 file mới/bước, mọi file < 250 dòng)

- [x] **Pha 1 — Bộ Giải mã Chuẩn ISO 6346 & Danh mục 16 Vùng Giải phẫu Thuần SI (`src/core/`):**
  - Tạo `src/core/Iso6346Decoder.js` (`< 220` dòng, thuần SI): giải mã 11 ký tự (`ownerCode`, `categoryId` `U/J/Z`, `serialNumber`, `checkDigit` kèm bảng diễn giải thuật toán **Mod-11 từng bước**, xử lý dư `10 → 0`), giải mã 4 ký tự Size/Type cho đủ **35 mã ISO** trong `IsoContainerCatalog.js`, tính & xác minh `maxGrossKg === tareKg + payloadKg` (kg/lb & m³/ft³).
  - Tạo `src/core/ContainerAnatomyCatalog.js` (`< 220` dòng, thuần SI): định nghĩa đủ **16 vùng giải phẫu chuẩn ISO 6346 / CSC / ISO 17712 / IMDG** song ngữ VI/EN (kích thước `mm`, quy định vị trí, ý nghĩa vận hành, cờ `swappable`, họ container áp dụng).

- [x] **Pha 2 — Đại tu Cửa Sau Container 4 Khoang Chuẩn ISO 6346 (`Bay L1/L2/R1/R2`):**
  - Tạo `src/graphics/IsoDoorStencilRenderer.js` (`< 230` dòng): đo thực tế 4 thanh khóa `Rod #1..#4`, tay nắm & mặt ngoài `Door_Left_Pivot` / `Door_Right_Pivot`; ẩn primitive cũ `left_door_stencil` / `right_door_stencil`; dựng Canvas độ phân giải cao (`1024×2048`, `SRGBColorSpace`, max anisotropy, tự đổi chữ Trắng/Đen chuẩn tương phản WCAG 2.1 theo màu sơn vỏ) gắn làm con trực tiếp của từng cánh cửa (`+2.0 mm` Raycast) cho đủ 4 khoang:
    - `Bay L1`: Logo chủ sở hữu trung tính + vùng chừa sạch cho Biển CSC `235×270 mm` + tem `PES` (cách `Rod #1 >= 25 mm`, tay nắm `>= 20 mm`).
    - `Bay L2`: Huy hiệu Đăng kiểm trung tính `INTL CLASS · ISO 1496` sắc nét (hết lỗi đen đặc) + khoảng trống `~550 mm` dành riêng cho Biển IMDG `250×250 mm`.
    - `Bay R1`: `ISOU` (chữ `100 mm`) + 4 nhãn `MAX. GROSS / TARE / PAYLOAD / CU. CAP.` (`50 mm`).
    - `Bay R2`: `200036 [0]` (`100 mm`, cách mép ron `>= 40 mm`) + Mã `45G1/22G1/...` (`100 mm`) + 4 cặp số liệu kg/lb & m³/ft³ thẳng hàng 100% + Tam giác High Cube `2.9m / 9'6"` (chỉ HC) / nhãn `ISO-BUILD`.
  - Tích hợp gọn vào `src/sim/cargo/meshes/IsoContainerCargoBuilder.js` và `src/academy/academy_3d_viewer.js`.

- [x] **Pha 3 — Khóa Bề Mặt 0 mm Bay Trên Mọi Container & ISO Tank + Đổi Tem Động:**
  - Tạo `src/graphics/SurfaceConformalDecal.js` (`< 180` dòng): tập hợp Raycast 5 điểm khóa đỉnh sóng tôn (`+2.0 mm`), bộ kiểm tra cấm chồng lấn `forbiddenRects` (0 mm đè bảng trọng lượng / số công / 4 thanh khóa / biển CSC), đo `Tank_Vessel` / `Tank_Frame` / `ladderBBox`, uốn cong lưới `16×4` trên trụ bồn (`R_tank + 2.5 mm`) & dựng chân giá thép 3D nối khay nhôm placard vào khung thép ISO Tank.
  - Cập nhật `src/graphics/MaritimeTagPlacer.js` & `src/graphics/ContainerMaritimeTagsHook.js`:
    - 2 vị trí bấm Seal thực tế trên `Door_Right_Pivot` (`Rod #3` Handle Retainer Hasp `#1` mặc định + Lower Cam-Keeper Eyelet TIR `#2` ở đáy `Rod #3`, cho phép chọn `#1 / #2 / Cả 2 / Tắt`) + Thẻ treo CY móc cần tay nắm `Rod #3` (cách lẫy `80 mm`).
    - Trên ISO Tank (`22T6`, `22T8`, `42T6`): ẩn `imdg_placard` & `tank_plate` tĩnh lỗi; đặt khay nhôm + Placard + UN cam + Biển áp suất **ngoài hoàn toàn `ladderBBox` (`>= 120 mm`)** gắn chặt vào khung thép; Tam giác điện cao thế `150 mm` sát cạnh ngoài chân thang (`Y ≈ 1.15 m`); uốn cong tem thân trụ bồn.
    - Đánh dấu `userData.swappableSlot = true` + API đổi tem động đồng bộ đủ 4 mặt chuẩn IMDG Code (không rò VRAM).

- [ ] **Pha 4 — Hệ Thống Soi Giải Phẫu Tương Tác ISO 6346 / IMDG Cho Sinh Viên (`ContainerAnatomyInspector`):**
  - Tạo `src/graphics/ContainerAnatomyHotspots.js` (`< 210` dòng): sinh 16 hitbox 3D vô hình (`0` shadowCaster) + khung highlight viền vàng/xanh `#F59E0B/#38BDF8` bám đúng từng vùng trên cửa sau (gắn con cánh cửa để xoay theo khi mở cửa), vách hông, nóc, gù góc, lỗ xe nâng, vị trí Seal #1/#2 & tem đang gắn.
  - Tạo `src/ui/ContainerAnatomyInspectorUi.js` (`< 230` dòng) + `src/styles/iso_anatomy_inspector.css` (`< 140` dòng):
    - Hover (throttled 30 Hz) hiện Thẻ giải mã VI/EN + đường dẫn SVG (Leader Line), tách màu 4 phần mã ISO + hiển thị bảng tính **Check Digit Mod-11**, giải nghĩa 4 ký tự Size/Type, quy cách kích thước `mm`, vị trí & nút nhanh **"Đổi tem / Đổi vị trí Seal"** khi Click ghim thẻ.
    - 2 chế độ: Công tắc **"Soi chuẩn ISO (Hover)"** (bật mặc định ở `/academy/`, nút bật/tắt nhanh ở `/app/`, tự nhường khi kéo CoG/cắt cáp) & nút **"Chú thích toàn bộ (ISO Callout)"** có tự ẩn nhãn mặt khuất (backface occlusion).
  - Nối gọn vào `/academy/` (`src/academy/academy_3d_viewer.js`) và `/app/` (`src/app/boot.js` / `ViewportPointerMoveUpHandler.js`).

- [ ] **Pha 5 — Kiểm Chứng Định Lượng 6/6 Cổng (Golden Tests + Chụp Ảnh E2E 1920×1080 + Đồng Bộ Bộ Nhớ):**
  - Tạo `test/v52_iso6346_inspector_and_surface_lock.test.js` (`< 240` dòng): test Mod-11 trên 35 mã + dư `10 → 0`; `maxGrossKg === tareKg + payloadKg`; 0 giao cắt AABB giữa IMDG/CSC với Weight Table/ID/`Rod #1..#4`; Bolt Seal `<= 12 mm` tới lẫy `Rod #3`; ISO Tank khoảng cách khung `<= 5 mm`, 0 giao cắt `ladderBBox`, uốn cong trụ `<= 4 mm` trên 16 cột đỉnh; 0 thương hiệu thứ 3 & Physics Quarantine.
  - Cập nhật `e2e/v50_fleet_decals_twistlock.spec.js`: hover >= 8 vùng giải phẫu kiểm tra nội dung VI/EN, đổi tem động sang `Class 3 Flammable Liquid` đủ 4 mặt, bật chế độ **ISO Callout**, chụp ảnh 1920×1080 cho Dry (`22G1/45G1/22U6`), ISO Tank (`22T6`), và Anatomy Inspector trên `/academy/` & `/app/`.
  - Chạy `./scripts/auto_verify.ps1 -WithE2E` xanh **6/6 cổng**, chạy `./scripts/auto_log.ps1` đồng bộ `STATE.md`, `CONTEXT.md`, `MAP.md`, `HISTORY.md` & `CANVAS_BRIDGE_BLUEPRINT.md`.
