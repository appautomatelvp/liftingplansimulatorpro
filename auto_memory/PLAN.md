# KẾ HOẠCH NÂNG CẤP SAFELIFT3D 3.2B — HOÀN THIỆN TRÌNH XEM 3D CẨM NANG CHUYÊN NGHIỆP (ĐỦ 23 KIỆN · CHỈNH THÔNG SỐ & CHUYỂN SANG XƯỞNG 3D · ẢNH SẠCH KHÔNG MA NÍ · ĐỒNG BỘ 4 MÃ CONTAINER LẠNH)
> **Trạng thái:** `DONE — HOÀN TẤT 5/5 BƯỚC ✅ (ĐÃ KIỂM THỬ THỰC TẾ TRÊN CHROMIUM PLAYWRIGHT 2/2 + CARRY-OVER /app/ + VITEST + BUILD XANH 100%)`
> **Nhánh hiện tại:** `draft/safelift3d-3-0-phase5-dual-hook-143004122026` *(Đã tạo backup: `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-194404122026 (test - safelift3d-3-2b-hub3d-params-reefer).zip`)*
> **Cam kết `[LOCKED]`:** **0 chạm `[LOCK-01..06]`**; mọi file mới/sửa `<= 250` dòng kèm `// @purpose:`; 0% thương hiệu thứ 3 (IP 3.0); giữ `0 KB` WebGL khi mới mở trang Cẩm nang.

---

## PHÁT HIỆN GỐC ĐÃ KIỂM CHỨNG TRÊN FILE THẬT
1. **Nguyên nhân Container Lạnh `22R1` & `45R1` bị đen mặt máy so với `42R1` & `L5R1`:** Đã giải nén trực tiếp texture & hình học bên trong cả 4 file `.glb` v8.0 (`22R1`, `42R1`, `45R1`, `L5R1`) — **cả 4 file v8.0 đều có cùng cụm quạt đôi màu bạc sắc nét 100% đồng bộ** (`22R1_mach.png` giống hệt `42R1_mach.png`). Lý do trình duyệt hiển thị mặt đen trên `22R1` & `45R1` là vì 2 file này giữ trùng tên cũ của bản v7 nên **Chrome vẫn lấy lại bản cũ từ bộ nhớ đệm (HTTP Cache)**, còn `42R1` & `L5R1` là tên mới nên tải mới! → Gắn tham số phá cache `?v=8` khi tải `.glb` trong trình duyệt sẽ đồng bộ lập tức cả 4 mã Reefer.
2. **Nguyên nhân ảnh tĩnh bên ngoài dính 4 điểm móc cáp (ma ní) ở góc container:** `scripts/capture-cargo-thumbs.mjs` chụp cả nhóm `lug`/`padeye`/`shackle` nằm bên trong `cargoRootGroup`.
3. **Nguyên nhân Flat Rack có khung dây vàng bao quanh trong popup 3D:** `academy_3d_viewer.js` đang bật mặc định `showCage = true`.

---

## 5 BƯỚC THỰC HIỆN CHI TIẾT

### BƯỚC 1: ĐỒNG BỘ 4 MÃ CONTAINER LẠNH (`?v=8`) & CHỤP LẠI ẢNH TĨNH 3/4 SẠCH (0 MA NÍ/ĐIỂM MÓC)
- [ ] **1.1** `src/graphics/IsoContainerGlbLoader.js` & `src/academy/academy_3d_viewer.js`: tự động gắn đuôi `?v=8` khi nạp URL `.glb` qua HTTP trình duyệt để triệt tiêu 100% cache v7 cũ → `22R1`, `42R1`, `45R1`, `L5R1` đồng bộ cụm quạt đôi sắc nét như nhau.
- [ ] **1.2** `scripts/capture-cargo-thumbs.mjs`: ẩn toàn bộ điểm móc cáp / tai cẩu / ma ní (`lug`, `padeye`, `shackle`, `lashing`, `pin`, `ring`) khi chụp; chạy chụp lại đủ **23 ảnh tĩnh 3/4** (`public/images/cargo-thumbs/*.png`) sạch đẹp chỉ gồm đúng container / kiện hàng.

### BƯỚC 2: TẮT VIỀN VÀNG MẶC ĐỊNH & MỞ TRÌNH XEM 3D CHO ĐỦ 23 KIỆN (CẢ 8 HÀNG DỰ ÁN)
- [ ] **2.1** `src/academy/academy_3d_viewer.js` & `academy_3d_viewer_ui.js`: đổi mặc định `showCage = false` (tắt khung dây vàng trên Flat Rack và mọi kiện, chỉ hiện khi người dùng chủ động bấm nút bật).
- [ ] **2.2** Tạo mới `src/academy/academy_project_3d.js` (`<= 230` dòng, lazy-import `0 KB` lúc mở trang): dựng khối 3D tương tác mượt cho đủ **8 khối Hàng Dự Án** (*Heavy Lift Crate, Máy Biến Áp, Bồn Áp Lực, Tua-bin Điện Gió, Máy Xúc, Tàu Kéo/Vỏ Tàu, Ống Thép OOG, Xe Cơ Giới*) cập nhật trực tiếp theo `L × W × H` người dùng chỉnh, kèm dựng khối **Hàng OOG trên sàn Flat Rack / Platform** ngay trong popup 3D.
- [ ] **2.3** `src/academy/academy_renderer.js`: gắn nút & sự kiện bấm mở xoay 3D (`data-open-academy-3d` / `data-open-project-3d`) cho cả **8 khối Hàng Dự Án** giống hệt 15 nhóm Container ISO.

### BƯỚC 3: PHÂN LOẠI HỌ + ĐỔI TRỰC TIẾP CÙNG LOẠI KHÁC CỠ + MÔ TẢ CHI TIẾT & THÔNG SỐ ISO ĐẦY ĐỦ TRONG POPUP
- [ ] **3.1** Tạo mới `src/academy/academy_cargo_profiles.js` (`<= 230` dòng): bộ mô tả chuyên sâu song ngữ VI/EN cho đủ **10 họ Container ISO** và **8 Hàng Dự Án** gồm 3 phần rõ ràng: *(1) Mô tả thiết kế*, *(2) Mục đích sử dụng chuẩn theo thiết kế*, *(3) Đặc điểm cấu tạo & lưu ý nâng hạ đặc biệt*.
- [ ] **3.2** Nâng cấp `src/academy/academy_3d_viewer_ui.js` & `academy_3d_viewer.css`:
  - Thanh phân loại **10 Họ Container** + dãy **nút bấm trực tiếp đổi các mã cùng họ nhưng khác kích thước** (ví dụ họ Lạnh: `22R1 20' | 42R1 40' | 45R1 40'HC | L5R1 45'HC`; họ Flat Rack: `22P3 20' | 42P3 40' | 45P3 40'HC | L5P3 45'HC | 22P1 | 42P1`).
  - Bảng thông số chuẩn **ISO 668 / 6346 / 1496 / 1161** đầy đủ chuyên nghiệp: Mã ISO, Phủ bì (`mm` & `m`), Lọt lòng (`mm` & `m`), Thể tích lọt lòng (`m³`), Khẩu độ cửa/mở nóc, Cao độ mặt sàn (`deckTopY`), Bước gù khóa xoắn (`ISO 1161`, ghi rõ 40+45ft & Pallet-Wide `2.438 m`), Trọng lượng vỏ (`Tare kg/t`), Tải hàng tối đa (`Max Payload kg/t`), Tổng tải tối đa (`MGW kg/t`), Tải xếp chồng/sàn tham chiếu (*Reference Specification*).

### BƯỚC 4: CHỈNH THÔNG SỐ TRONG POPUP (KHÔNG CHỈNH CoG) & CHUYỂN NGUYÊN VẸN SANG XƯỞNG 3D (`/app/`)
- [ ] **4.1** Bộ điều chỉnh thông số ngay trong Popup 3D (**tuyệt đối không có ô chỉnh Trọng tâm CoG** — CoG chỉ chỉnh trong `/app/`):
  - **Container ISO:** `L × W × H` khóa cứng chuẩn ISO 668; **cho phép chỉnh Trọng lượng tổng (`t`)** trong dải `[Tare .. MGW]`.
  - **Flat Rack & Platform:** Khung container khóa cứng ISO 668; **cho phép chỉnh Trọng lượng + bật/chỉnh Kích thước (`oogL × oogW × oogH`) & Trọng lượng kiện hàng nằm trên sàn** (cập nhật khối OOG 3D theo thời gian thực).
  - **8 Hàng Dự Án:** **Cho phép chỉnh tự do `L`, `W`, `H` và Trọng lượng (`t`)** (khối 3D co giãn theo thời gian thực).
- [ ] **4.2** `src/seo/url_launch_apply.js` & `src/ui/IsoContainerSelectorUi.js`: nâng cấp truyền & nhận đầy đủ tham số qua URL (`cargo`, `iso`, `variant`, `color`, `load`, `L`, `W`, `H`, `oog`, `oogL`, `oogW`, `oogH`) để khi bấm **"Đưa vào Xưởng Mô Phỏng Nâng Hạ →"**, Xưởng 3D `/app/` nạp chính xác 100% thông số người dùng vừa thiết lập (vẫn khóa cứng `L/W/H` với Container ISO và giữ nguyên `L/W/H` tự chỉnh với Hàng Dự Án & kiện OOG Flat Rack!).

### BƯỚC 5: KIỂM THỬ TỰ ĐỘNG & KIỂM CHỨNG THỰC TẾ TRÊN CHROMIUM
- [ ] **5.1** Cập nhật `test/iso_containers_glb_upgrade.test.js`, `test/academy_2d_hub.test.js` & `e2e/safelift3d_32_iso_library.spec.js`: kiểm chứng `22R1/45R1` v8 cache-bust, 23 ảnh tĩnh không ma ní, viền vàng mặc định TẮT, popup 3D cho cả 8 Hàng Dự Án, chỉnh trọng lượng Container + chỉnh OOG Flat Rack + chỉnh L/W/H/Weight Hàng Dự Án, và bấm chuyển sang `/app/` giữ nguyên đúng thông số!
- [ ] **5.2** Chạy `npm run architecture:gate`, `npx vitest run`, `npm run build`, `npm run check:dist`, Playwright Chromium E2E, `./scripts/auto_log.ps1` và commit sạch trên nhánh nháp.
