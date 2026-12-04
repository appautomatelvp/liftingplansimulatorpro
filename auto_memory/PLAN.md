# KẾ HOẠCH TRIỂN KHAI SAFELIFT3D 3.3 (UX TỐI ƯU · OOG 5 CHIỀU · AUTO BEAM LENGTH · KHUNG OHF CHO NGÁNG STS)

- **STATUS:** `COMPLETED` (Đã hoàn tất đủ 5 Phase, kiểm thử thực tế Chromium 2/2 & Vitest 12/12 + 0 lỗi console)
- **Nhánh làm việc:** `draft/safelift3d-3-0-phase5-dual-hook-143004122026`
- **Khóa `[LOCK-01..06]`:** **0 file khóa bị đụng tới** (giữ nguyên 100% Physics Quarantine & mọi file mới/sửa `<= 250` dòng kèm `// @purpose:`).

---

## PHASE 1 — FLAT RACK GIỮ KÍCH THƯỚC DANH NGHĨA + OOG 5 CHIỀU ĐỘC LẬP & OPEN TOP OOG TRONG CẨM NANG 3D
1. **Giữ kích thước phủ bì chuẩn ISO khi gập/mở vách Flat Rack:**
   - Khi gập vách (`collapsed`), bảng thông số ISO giữ nguyên kích thước danh nghĩa `L × W × H` chuẩn ISO 668 (`2.591 m / 2.896 m`), bổ sung dòng tham chiếu riêng *"Cao xếp chồng khi gập vách: 0.648 m"* (không nhảy số làm người dùng hiểu nhầm kích thước vỏ container bị thay đổi).
   - Ở Xưởng 3D, giữ cơ chế móc cáp thấp an toàn trên sàn gập vách để cáp không xuyên qua kiện hàng OOG.
2. **Nâng cấp Modal 3D Cẩm nang (`academy_3d_param_ui.js`, `academy_3d_viewer.js`, `academy_project_3d.js`, `academy_3d_viewer_ui.js`, `url_launch_apply.js`):**
   - **Flat Rack / Platform:** Chuyển từ 3 thanh đối xứng sang **5 thanh độc lập**: `OH (Cao so với nóc)`, `OW trái (-Z)`, `OW phải (+Z)`, `ΔL trước (+X)`, `ΔL sau (-X)` — khối OOG 3D trong modal dịch tâm chính xác theo độ lệch 2 bên và truyền đủ 5 tham số `oogOh/oogOwL/oogOwR/oogOlF/oogOlR` sang `/app/`.
   - **Open Top (`22U1/42U1/45U1/28U1`):** Bổ sung nút **📦 Có hàng / Cont rỗng** + 3 thông số kiện hàng Open Top (`Cao`, `Rộng`, `Dài`); khi hàng cao quá nóc (`overHeight`) tự động ẩn `Roof_Bows`, khóa nút bật thanh ngang và căng bạt PVC động (`OpenTopDynamicTarpMesh.js`) nếu đang bật `Phủ bạt`.

## PHASE 2 — TÁI CẤU TRÚC & GOM NHÓM MENU THAO TÁC + THU GỌN PHÍM GÓC XOAY §2C
1. **Modal 3D Cẩm nang:** Gom toàn bộ cụm thao tác container (**Dựng/Gập vách**, **Phủ/Mở bạt**, **Thanh ngang nóc**, **Đóng/Mở nắp thép**) lên **ngay cạnh nút `Có hàng / Cont rỗng`** trong hộp Điều chỉnh phía trên bảng thông số ISO.
2. **Tab 1 Xưởng 3D (`app/index.html`, `IsoFamilyTabsUi.js`, `OogCargoUiSync.js`):**
   - Đưa hộp **`#oog-cargo-panel` (Kiện OOG & 5 thông số)** lên **ngay dưới khối `1.1A Hệ Container ISO`** (trên `1.1B Hàng Dự Án` và `1.2 Kích thước`) để người dùng thao tác chọn loại container + bạt/vách/thanh ngang + bật/tắt hàng & kích thước OOG ở **1 cụm duy nhất** mà không phải cuộn chuột xuống đáy.
   - Bỏ nút `Phủ Bạt Nóc` trùng lặp trong `#oog-cargo-panel` (giữ 1 cặp nút chuẩn duy nhất ở cụm ISO).
3. **Thu gọn cụm phím Góc Xoay Kiện §2C (`app/index.html`):**
   - Sửa lỗi CSS khiến 9 nút `-90° .. 180°` bị dàn thành 9 hàng full-width dọc; dùng lưới CSS 5 cột + 4 cột tường minh (`style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;"`) siêu gọn chỉ 2 dòng nhỏ.

## PHASE 3 — TỰ ĐỘNG KHỚP CHIỀU DÀI DẦM NGÁNG (`SPREADER BEAM`) CHUẨN THỰC TẾ
1. Tạo hàm thuần `resolveAutoSpreaderBeamLength({ cargoL, spanX, isoSpec, oogCargoL })` trong `src/core/AutoBeamLengthPolicy.js` (`<= 80` dòng, `// @purpose:`, 0 DOM/Three.js):
   - Container ISO (`10ft/20ft/40ft/45ft`): tự động đặt chiều dài dầm ngáng khớp đúng bước gù ISO (`2.79m / 5.85m / 11.99m / 13.51m`), tuyệt đối không còn lỗi dầm 12m vươn thừa trên cont 20ft!
   - Kiện hàng tự do / Dự án: tự động khớp theo chiều dài kiện / nhịp tai cẩu, làm tròn theo bước nối module thực tế (`0.5m` / `1.0m` gần nhất, ví dụ `2.3m → 2.5m` hoặc khớp nhịp LP; `10.5m → 11.0m–12.0m`).
2. Gọi reset/đồng bộ tự động trong `IsoContainerSelectorUi.js` và bộ đổi kiện hàng Tab 1 §1.1B khi đổi kiện (giữ nguyên quyền chỉnh tay của người dùng ở Tab 3 sau khi đã chọn kiện).

## PHASE 4 — TÍCH HỢP KHUNG NÂNG QUÁ KHỔ **OHF (OVER-HEIGHT FRAME)** CHO NGÁNG CẨU **STS SPREADER**
1. **Nguồn dữ liệu thuần SI (`src/core/OhfSpecs.js`, `<= 80` dòng, `// @purpose:`):**
   - Khai báo đúng 3 mẫu `.glb` tại `public/models/OHF/`: `20ft` (`L=6.058m`, `pitch=5.853×2.259m`, `tare=2.3t`, `swl=50t`), `40ft` (`12.192m`, `11.985×2.259m`, `3.2t`, `50t`), `45ft` (`13.716m`, `13.509×2.259m`, `3.6t`, `50t`), `clearHeightM = 2.000`, `stackOffsetY = 2.438` (`2.503 - 0.065`).
   - Hàm thuần `evaluateOhfClearance({ ohfSpec, cargoH, oogTopRelRoofM, cargoWeightT })` kiểm tra tĩnh không `2.000 m` và `SWL 50 t`.
2. **Bộ nạp & gắn 3D (`src/graphics/OhfFrameLoader.js`, `<= 130` dòng, `// @purpose:`):**
   - Lazy-Load + Cache 3 file `ohf_*_overheight_frame.glb` (cỡ khớp tự động `20ft / 40ft / 45ft` của STS Spreader).
   - Mount khung OHF ngay bên dưới 4 chốt Twistlock của Ngáng STS: mặt đỉnh receiver OHF (`Y = 2.503 m`) áp khít `0.000 m` vào đáy chốt STS (`-0.34 m`), 4 chốt đáy OHF (`Y = 0.065 m`) áp khít `0.000 m` vào 4 gù trên của container!
3. **Vật lý & Tải trọng (`StsSpreaderSeating.js`, `StsUnifiedPhysicsAdapter.js`, `StsSpreaderMeshBuilder.js`, `RiggingMassBreakdown.js`, `StsAttachAndSizeActions.js`, `StsAndBeamModeUi.js`):**
   - Hỗ trợ chế độ thứ 3: `state.stsAttachMode = 'ohf'` (coi là khớp cứng Twistlock giống `direct`, nhưng nâng cao độ Ngáng STS lên đúng `+2.438 m` để tạo khoang trống `2.000 m` cho hàng quá khổ Open Top / Flat Rack!).
   - Cộng tự trọng OHF (`+2.3 / +3.2 / +3.6 t`) vào Trọng lượng Bộ Treo & Tải Móc; cảnh báo ngay nếu hàng cao quá `2.00 m` hoặc vượt `SWL 50 t`; tự khóa khi bật `Twin-lift`.
4. **UI Tab 3 (`app/index.html`) + Kiến thức Cẩm nang (`academy_gear_data.js`):**
   - Thêm nút chế độ thứ 3 **🟡 Khung quá khổ OHF (+2.0m OOG)** cạnh **Gắp trực tiếp** và **Dùng cáp / xích** trong bảng Ngáng STS.
   - Thêm mục kiến thức **Khung Nâng Quá Khổ OHF (Over-Height Frame)** vào Cẩm nang 2D/3D (Tab 1 Giải phẫu Dụng cụ).

## PHASE 5 — KIỂM THỬ TOÀN DIỆN (VITEST + ARCHITECTURE GATE + BUILD + PLAYWRIGHT CHROMIUM)
- Thêm Golden Tests cho `AutoBeamLengthPolicy.js` và `OhfSpecs.js` (`evaluateOhfClearance`), audit 3 file `public/models/OHF/*.glb` (0% thương hiệu bên thứ 3).
- Chạy `npm run architecture:gate`, `npx vitest run`, `npm run build`, `npm run check:dist`, và Playwright Chromium E2E kiểm chứng đủ 6 hạng mục (Flat Rack 5 chiều + Open Top OOG trong Cẩm nang, Tab 1 gom nhóm + §2C 2 dòng gọn, 20ft auto beam ~5.85m, STS + OHF 3D nâng hạ êm với khoảng hở `2.00 m`, `0` lỗi console).
