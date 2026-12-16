# KIỂM KÊ TOÀN BỘ NÚT BẤM & QUY HOẠCH MỘT NHÀ DUY NHẤT (SINGLE CONTROL HOME) — SAFELIFT3D v8.5

> Mục tiêu: Giảm `>= 30%` số nút hiển thị đồng thời trên viewport `1920×1080`, triệt tiêu trùng lặp điều khiển giữa 4 vùng UI, ẩn 100% nút sai ngữ cảnh, đồng nhất kích thước (`32px` Top / `28px` Dock, sai lệch `<= 2px`) và đạt độ tương phản **WCAG AA (`>= 4.5:1`)** trên cả **Dark Studio** lẫn **Light CAD**.

---

## 1. BẢNG ĐỐI CHIẾU SỐ LƯỢNG NÚT HIỂN THỊ ĐỒNG THỜI (1920×1080, NGĂN KÉO ĐÓNG)

| Kịch bản vận hành | Trước v8.5 (`#top` + `#hud` + `#smart` + `#bottom`) | Sau v8.5 (`#top` + `#hud` + `#smart` + `#bottom`) | Mức giảm |
| :--- | :---: | :---: | :---: |
| **Bãi trống + Cáp chùm / Ngáng thanh** (`Yard + Bridle`, không xe, không STS) | `10 + 1 + 5 + 14 = 30` nút | `9 + 1 + 0 + 6 = 16` nút | **-46.7%** |
| **Mặc định STS 40ft (chưa bật xe moóc)** | `10 + 1 + 8 + 14 = 33` nút | `9 + 1 + 3 + 6 = 19` nút | **-42.4%** |
| **Xe đầu kéo + Rơ-moóc + Ngáng STS** (`Trailer + STS`) | `11 + 1 + 11 + 14 = 37` nút | `9 + 1 + 6 + 6 = 22` nút | **-40.5%** |
| **Flat Rack 40ft (`42P3`) / Open Top (`42U1`) không xe** | `10 + 1 + 5 + 14 = 30` nút | `9 + 1 + 1 + 6 = 17` nút | **-43.3%** |

---

## 2. KIỂM KÊ CHI TIẾT & NƠI Ở DUY NHẤT (SINGLE CONTROL HOME)

### A. Thanh Trên (`#top-bar` — 1 hàng duy nhất, chuẩn `32px`, `radius: 7px`)

| Nút / Nhóm | Trước v8.5 | Quy hoạch v8.5 (Single Control Home) | Bảo toàn E2E |
| :--- | :--- | :--- | :--- |
| `#btn-start-demo` (🎬 Demo) | Trùng với `[data-dock-demo]` ở Floating Dock | **GIỮ LÀ NƠI Ở DUY NHẤT** (gắn `data-dock-demo="1"`, xóa bản sao ở Floating Dock) | `v61`, `aaa_watchdog` |
| `#btn-menu-camera` (📷 Góc Nhìn) | Popover góc nhìn 3D | **GIỮ** (`32px`) | `layout`, `saas-a11y` |
| `#btn-display-options` (👁️ Hiển Thị) | Checkbox lớp 3D | **GIỮ & GOM THÊM** nút mở `VisualContrastPopover` (*🎨 Màu 4 Nhóm & Studio*) + mở nhanh *🎨 Đồ họa* | `layout` |
| `#btn-toggle-gfx` (🎨 Đồ Họa) | Nằm rời trên `#top-bar` | **GOM VÀO `#display-options-popover`** (ẩn nút rời trên `#top-bar` để giảm tải thanh trên, giữ nguyên `#gfx-menu-popover`) | Không test nào gọi trực tiếp |
| `#btn-quick-studio-theme` (🌙 / ☀️) | Đổi nhanh Dark Studio ↔ Light CAD | **GIỮ** (`32px`), đồng bộ tương phản Light CAD AA | `v85` |
| `#btn-top-trailer-locks` (🔒 Gù Moóc) | Trùng với `#sl-dock-trailer-locks` & Tab 6 | **LOẠI BỎ KHỎI `#top-bar`** → Nơi ở duy nhất: hàng ngữ cảnh dưới (`#sl-dock-trailer-locks`) | `v61` dùng `[data-trailer-lock-btn]` ở Dock |
| `#btn-top-random-sandbox` (🎲 Ngẫu nhiên) | Nằm rời trên `#top-bar` | **GOM VỚI FAILURE LAB** thành 1 nút duy nhất `#btn-top-lab-menu` (🧪 Thử nghiệm & Sự cố) mở popover gồm: Sandbox Seed Ngẫu nhiên + 3 nút Failure Lab (`✂ Cắt cáp`, `💥 Xung lực`, `🔒 Kẹt 1 góc RR`) | `v74`, `v80` |
| `#btn-menu-docs` (📄 Hồ Sơ) | PDF, Lift Plan, Compliance, Thư viện 3D | **GIỮ** (`32px`) | `layout`, `v4_aaa`, `saas-a11y` |
| `#btn-toggle-drawer` (📐 Thông Số (1-6)) | Trùng với `[data-dock-collapse]` ở Floating Dock | **GIỮ LÀ NƠI Ở DUY NHẤT** (xóa bản sao `[data-dock-collapse]`) | `layout`, `v4_aaa`, `aaa_watchdog` |
| `#btn-menu-system` (⚙️) & `#btn-open-auth` (👤) | Hệ thống VI/EN & Đăng nhập | **GIỮ** (`32px`) | `v4_aaa`, `saas-a11y`, `seo` |

### B. Hàng Ngữ Cảnh Thông Minh (`#sl-smart-rigging-dock` — `0px` chồng lấn `#bottom-dock-bar`, gắn `data-sl-cinema-hide="1"`)

| Điều khiển | Trước v8.5 | Quy hoạch v8.5 | Điều kiện hiển thị |
| :--- | :--- | :--- | :--- |
| `[data-dock-collapse]` (◫ Bảng) | Luôn hiện (trùng `#btn-toggle-drawer`) | **XÓA/ẨN** | Không bao giờ hiện |
| `[data-dock-hoist="up"]` / `["down"]` | Luôn hiện (trùng `#bottom-dock-bar`) | **XÓA/ẨN** | Không bao giờ hiện |
| `[data-dock-demo]` (▶ Demo) | Luôn hiện (trùng `#btn-start-demo`) | **CHUYỂN `data-dock-demo` LÊN `#btn-start-demo`** | Không bao giờ lặp |
| `[data-dock-contrast]` (🎨 Màu 4 Nhóm) | Luôn hiện trên Floating Dock | **CHUYỂN VÀO `#display-options-popover`** | Mở từ *👁️ Hiển Thị* |
| **Nhóm STS** (`Flipper`, `Gù STS`, `Cỡ 20→45ft`) | Ẩn khi không STS nhưng thanh vẫn mở trống | **CHỈ HIỆN KHI `beamType === 'container_spreader'`** | `STS` |
| **Nhóm Gù Moóc** (`#sl-dock-trailer-locks`: Xe A/B + badge `4/4 🔒` mở Popover 4 góc FL/FR/RL/RR) | Trùng với `#btn-top-trailer-locks` | **NƠI Ở DUY NHẤT CHO THAO TÁC NHANH GÙ MOÓC** | `transportMode !== 'none'` |
| **Nhóm Vỏ Container Đặc Biệt** (`[data-dock-iso-variant]`: *Gập vách* / *Mở bạt* / *Mở nóc*) | Phải mở Tab 4 mới bấm được | **THÊM MỚI — 1 NÚT NGỮ CẢNH THÔNG MINH** | Flat Rack (`wall`) / Open Top (`tarp`) / Hard Top (`roof`) |
| **Toàn bộ thanh `#sl-smart-rigging-dock`** | Luôn hiện ngay cả khi trống ngữ cảnh | **TỰ ẨN 100%** khi cả 3 nhóm ngữ cảnh đều không kích hoạt | Có ít nhất 1 nhóm ngữ cảnh active |

### C. Thanh Điều Khiển Chính Dưới (`#bottom-dock-bar` — 1 hàng chính siêu gọn, chuẩn `28px`, gắn `data-sl-cinema-hide="1"`)

| Điều khiển | Trước v8.5 | Quy hoạch v8.5 | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Tời móc:** `#btn-hoist-down`, `#num-hook-y`, `#btn-hoist-up` | Rải ở hàng 2 cùng `-1m`, `+1m`, `Tốc độ`, `Cần` | **HÀNG CHÍNH DUY NHẤT** (`28px`, `tabular-nums`) | Luôn hiện |
| **Thao tác nhanh:** `#btn-pretension`, `#btn-reset-initial`, `#btn-hard-reset` | Chung hàng 1 với 4 nút phụ | **HÀNG CHÍNH DUY NHẤT** (`28px`) | Luôn hiện |
| **Nút mở rộng:** `#btn-dock-more` (⋯ Thêm) | Mở `#dock-more-popover` | **HÀNG CHÍNH DUY NHẤT** (`28px`) | Giữ nguyên E2E `v74` |
| **Điều khiển phụ:** `#btn-test-lift`, `#btn-hoist-sub1`, `#btn-hoist-add1`, `#btn-yaw-ccw/zero/cw`, `Tốc độ`, `#btn-cut-tool`, `#btn-stress-shock` | Chiếm cả 2 hàng dưới (`14` nút) | **GOM SẠCH VÀO `#dock-more-popover`** (nhóm *Tinh chỉnh tời & cần* + *Sự cố & X-Ray*), giảm từ `14` → `6` nút thường trực | Không phá sự kiện cũ (chuyển DOM node nguyên vẹn vào popover!) |

### D. Ngăn Kéo Phải 6 Tab (`#right-side-drawer` — 3×2 giữ nguyên thứ tự đường truyền lực)
- Giữ nguyên 100% 6 Tab (`1. Biên móc`, `2. Ngáng/Dầm`, `3. Cáp treo`, `4. Hàng hóa`, `5. Tai cẩu`, `6. Hiện trường`) và phím tắt `1–6`.
- Sửa toàn bộ màu chữ vàng nhạt (`text-amber-200/300`, `text-yellow-300`, `text-sky-300`, `text-emerald-300`, `text-slate-300/400`) sang bộ token tương phản cao **WCAG AA (`>= 4.5:1`)** khi bật `body.theme-light-cad`.

---

## 3. HỆ MÀU TƯƠNG PHẢN WCAG AA (`src/styles/ui_design_tokens_v85.css`)

| Vai trò ngữ nghĩa | Dark Studio (`#0F172A` / `#1E293B`) | Light CAD (`#FFFFFF` / `#F8FAFC` / `#E5E9EF`) | Tỷ lệ tương phản Light CAD |
| :--- | :---: | :---: | :---: |
| Chữ chính (`--sl-ink`) | `#F8FAFC` | `#0F172A` | `17.8:1` ✅ |
| Chữ phụ (`--sl-ink-muted`) | `#CBD5E1` | `#334155` | `10.5:1` ✅ |
| Nhấn Cảnh báo / Trọng tải (`--sl-accent-amber`) | `#FBBF24` | `#92400E` (trên nền `#FEF3C7` hoặc trắng `#FFFFFF`) | `7.1:1` ✅ |
| Trạng thái Đạt / Mở khóa (`--sl-accent-green`) | `#34D399` | `#047857` (trên nền `#ECFDF5` hoặc trắng `#FFFFFF`) | `5.4:1` ✅ |
| Trạng thái Thông tin (`--sl-accent-sky`) | `#38BDF8` | `#0369A1` (trên nền `#F0F9FF` hoặc trắng `#FFFFFF`) | `5.9:1` ✅ |
| Trạng thái Nguy hiểm / Khóa (`--sl-accent-red`) | `#F87171` | `#B91C1C` (trên nền `#FEF2F2` hoặc trắng `#FFFFFF`) | `6.4:1` ✅ |
