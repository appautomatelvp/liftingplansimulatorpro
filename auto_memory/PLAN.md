# KẾ HOẠCH THỰC HIỆN (PLAN.md)
Trạng thái: ACTIVE
Tính năng: NÂNG CẤP LỚN SAFELIFT3D PLATFORM 2.0 — (1) SEO Đa Ngôn Ngữ Google/Bing + 4 Công Cụ Tính Nhanh Miễn Phí + Thư Viện Mẫu; (2) Nền Tảng Soạn Thảo 3D Chủ Động (3D Cargo Composer, Kho Dụng Cụ 1 Chạm, IndexedDB CAD Vault, Link Chia Sẻ 3D); (3) CMS Enterprise Plan & Entitlement Matrix (`/admin`)
Nhánh Git: feat/horizon-clouds (Backup kép tạo bởi `./scripts/auto_backup.ps1 -FeatureName "platform-v2-seo-composer-cms"`)
Người lập kế hoạch: Model cao nhất (CHƯA viết code ở bước này — Founder đã duyệt cả 3 giai đoạn và đồng ý mở khóa `firestore.rules` `[LOCK-04]` cho Giai đoạn 2 & 3).

---

## 0. QUYẾT ĐỊNH FOUNDER ĐÃ CHỐT (10 CÂU HỎI + MỞ KHÓA)
1. **(1C)** SEO Song ngữ Anh & Việt có đường dẫn riêng biệt (`/` cho EN, `/vi/` cho VI, kèm cặp `hreflang` + `canonical`).
2. **(2A)** Trang gốc `/` là **Trang chủ giới thiệu sản phẩm chuẩn SEO (HTML tĩnh 100% cho Googlebot/Bingbot)**; Xưởng 3D SafeLift3D + Auth + `/admin` chạy tại `/app/` (có nút **"Launch 3D Studio / Mở Xưởng 3D"** nổi bật, kèm `_redirects` Cloudflare Pages & `vercel.json`).
3. **(3A)** Bộ **4 trang công cụ tính nhanh miễn phí (không cần đăng nhập)** dùng trực tiếp công thức chuẩn trong `src/core/standards/` & `src/core/GroundPressureEngine.js` (`[LOCKED]`, không viết trùng lặp), mỗi trang có nút **"🚀 Chạy mô phỏng 3D phương án này trong SafeLift3D"** đẩy thẳng tham số vào `/app/?...`.
4. **(4)** Tên miền chính: **`https://safelift3d.com`** (Cloudflare Pages / Vercel). Sinh sẵn `public/robots.txt`, `public/sitemap.xml`, `JSON-LD` (`SoftwareApplication`, `FAQPage`, `HowTo`), ảnh OG + soạn hướng dẫn 5 phút `docs/SEO_SEARCH_CONSOLE_GUIDE.md` để Founder tự nối Google Search Console & Bing Webmaster Tools.
5. **(5A)** **Thư viện Phương án Mẫu công khai (`/gallery/`)** cho Google index + tính năng **Chia sẻ Link Xem Trước 3D Chỉ Đọc (`/share/:id`)** có dấu thương hiệu SafeLift3D và nút *"Tạo bản sao để chỉnh sửa"*.
6. **(6A)** **Trình Lắp Ghép Kiện Hàng 3D Chủ Động (`3D Cargo Composer`)**: ghép khối cơ bản (Hộp, Ống trụ/Bồn, Khung chữ I, Chân đế skid, Nón cụt), chỉnh kích thước/vị trí/xoay/màu/vật liệu, bấm gắn **Tai cẩu (Padeye)** tự do (2/4/6/8 điểm), nhập khối lượng từng khối tự tính **Trọng tâm `CoG`**, lưu JSON nhẹ lên Firestore (`users/{uid}/customCargos/{slot}`) và nạp thẳng lên sân khấu 3D chạy vật lý XPBD.
7. **(7A)** **Kho Dụng Cụ Nâng Hạ 1 Chạm (`My Rigging Warehouse`)**: 3 nhóm thiết bị công trường thực tế (Cáp/Xích/Cáp vải · Ma ní/Tăng đơ/Vòng khuyên · Dầm ngáng/Khung cẩu riêng) kèm hạn kiểm định; bấm **"⚡ Lắp vào 3D"** áp dụng thẳng thông số thật lên cảnh 3D & BOM xuất PDF.
8. **(8B)** Đăng nhập xong vẫn **vào thẳng Xưởng 3D** như hiện nay; mở Hub Dự án / Kho Kiện hàng 3D / Kho Dụng cụ bằng nút nổi bật trên thanh trên cùng (không xáo trộn bố cục nút hiện có).
9. **(9A)** File 3D nặng `.GLB/.OBJ/.STL` người dùng tự upload lưu bền vững nội bộ trên trình duyệt bằng **IndexedDB (`Local CAD Vault`)** (0 đồng, không tràn `localStorage` 5MB); toàn bộ mô hình ghép khối tham số JSON, Kho dụng cụ & Phương án nâng hạ lưu trên **Firestore miễn phí**.
10. **(10 + A2)** Test chức năng thật ngon cho tài khoản cá nhân trước, đồng thời xây **CMS Enterprise Plan & Entitlement Matrix** trong `/admin` (`system_config/tier_entitlements`) để Admin toàn quyền điều chỉnh chi tiết mọi hạn mức số lượng, quyền tính năng và ngoại lệ từng user theo thời gian thực. **Founder đã đồng ý mở khóa `firestore.rules` (`[LOCK-04]`)** cho 3 tập dữ liệu mới (`users/{uid}/customCargos`, `sharedPlans`, `system_config/tier_entitlements`) với luật bảo mật chặt + kiểm chứng Emulator test.

---

## 1. FILE CẤM ĐỤNG (`[LOCKED]` BẤT KHẢ XÂM PHẠM)
- `src/core/physics-world/*` (`LOCK-01`), `src/core/standards/*` (`LOCK-02` — chỉ **import đọc** vào 4 công cụ SEO, CẤM sửa công thức), `src/core/CraneLoadChartEngine.js`, `GroundPressureEngine.js`, `PhysicalCableSolver.js`, `DeformableSteelStructure.js` (`LOCK-03`), `src/sim/manifest.js` & các shim (`LOCK-05`), `src/utils/firestoreSanitize.js`, `src/utils/localDataStore.js` (`LOCK-06`), toàn bộ `src/sim/physics/*`.
- **Chỉ được phép sửa `firestore.rules` (`LOCK-04`)** tại Bước 5 & Bước 9 theo đúng phạm vi Founder đã duyệt, bắt buộc chạy kiểm chứng `test/firestore-rules-emulator.mjs`.

## 2. RỦI RO & PHÒNG NGỪA
- **Rủi ro 1 — Di chuyển Xưởng 3D từ `/` sang `/app/` làm gãy link/test cũ:** Dùng Vite Multi-Page (`rollupOptions.input`), cập nhật `playwright.config.js` (`baseURL` hoặc route `/app/`), thêm `_redirects` (Cloudflare Pages) + `vercel.json` để `/app`, `/app/`, `/admin`, `/share/*` đều định tuyến sạch về `app/index.html`, và cập nhật `test/auth_screen.test.js` kiểm tra cả `index.html` lẫn `app/index.html`.
- **Rủi ro 2 — Phình file cũ `⚠️>300` (`workspace_dashboard.js`, `admin_dashboard.js`, `shell_rebuild.js`, `presets_events.js`):** Mọi logic & UI mới bắt buộc tách thành module riêng **`< 250 dòng/file`** có `// @purpose:` ở dòng 1; file cũ chỉ thêm tối đa `≤ 25 dòng` import + gọi hàm.
- **Rủi ro 3 — Cháy quota Firebase Spark:** Không dùng `onSnapshot` trên danh sách lớn (`customCargos`, `equipment`, `sharedPlans` đều dùng `getDocs` phân trang `limit(20)`), chỉ `onSnapshot` 1 tài liệu cấu hình duy nhất `system_config/tier_entitlements` (nhỏ < 4KB).

## 3. BỔ SUNG SAU (KHÔNG LÀM Ở LƯỢT NÀY)
- Đồng bộ file `.GLB/.OBJ` nặng lên Cloudflare R2 đa thiết bị (đã chốt dùng IndexedDB 0 đồng trước).
- Kho dùng chung đa thành viên cho Doanh nghiệp / Team RBAC (làm sau khi chốt mô hình giá gói dịch vụ).
- Cổng thanh toán tự động VietQR / Stripe webhook (làm sau khi test xong chức năng và chốt bảng giá trong CMS).

---

## 4. CÁC BƯỚC THỰC HIỆN TUẦN TỰ (12 BƯỚC — 3 GIAI ĐOẠN)
*(Mỗi bước xong: chạy lệnh kiểm tra + `npm run architecture:gate` → tick `[x]` → `git commit` 1 việc/commit. Không tự `git push`/deploy.)*

---

### === GIAI ĐOẠN 1: SEO GOOGLE/BING ĐA NGÔN NGỮ + 4 CÔNG CỤ MIỄN PHÍ + THƯ VIỆN MẪU ===

#### [x] Bước 1: Kiến trúc Vite Multi-Page (`/` Trang chủ SEO EN, `/vi/` Trang chủ SEO VI, `/app/` Xưởng 3D) & Định tuyến Hosting
- **Sửa / Tạo mới:**
  - Di chuyển nội dung ứng dụng 3D hiện tại từ `index.html` sang `app/index.html` (giữ nguyên 100% DOM ID, script `/src/main.js`, CSS).
  - Tạo mới `index.html` (< 240 dòng) — **Trang chủ SEO Tiếng Anh (`https://safelift3d.com/`)**: HTML tĩnh 100%, chuẩn `H1–H3`, từ khóa tự nhiên (*3D Lifting Plan Software*, *Rigging Simulator*, *Crane Lift Planner*, *ASME P30.1 / B30.9 / B30.20 / DNV-ST-N001*), thẻ `canonical`, `hreflang` (`en`, `vi`, `x-default`), `OpenGraph` + `Twitter Card`, `JSON-LD` (`SoftwareApplication` + `FAQPage`), nút nổi bật **"Launch 3D Studio →"** (`/app/`), liên kết tới 4 công cụ miễn phí & `/gallery/`.
  - Tạo mới `vi/index.html` (< 240 dòng) — **Trang chủ SEO Tiếng Việt (`https://safelift3d.com/vi/`)**: tối ưu từ khóa *"Phần mềm lập phương án nâng hạ 3D"*, *"Mô phỏng cẩu hàng 3D"*, *"Tính toán lực căng góc cáp sling"*, song ngữ đầy đủ với `/`.
  - Tạo mới `src/seo/landing.css` (< 220 dòng, `@purpose: Giao diện chuẩn công nghiệp tối giản, tải siêu nhanh (<0.5s) cho Trang chủ SEO, 4 Công cụ miễn phí và Thư viện Mẫu`).
  - Cập nhật `vite.config.js`: khai báo `build.rollupOptions.input` đa trang (`main`, `vi`, `app`, `gallery`, và 4 cặp công cụ).
  - Tạo `public/_redirects` (Cloudflare Pages) & `vercel.json`: định tuyến sạch `/app`, `/app/*`, `/admin`, `/share/*` → `/app/index.html` (giữ nguyên security headers trong `public/_headers`).
- **Cập nhật test:** Cập nhật đường dẫn kiểm tra trong `test/auth_screen.test.js` (kiểm tra cả `index.html`, `vi/index.html`, `app/index.html` không lộ SĐT/email thô) và `playwright.config.js` (`baseURL` trỏ `/app/` cho bộ test simulator hiện có).
- **Kiểm tra xong:** `npm run build` + `npx vitest run test/auth_screen.test.js test/security_headers.test.js` + `npm run architecture:gate`.

#### [x] Bước 2: Động cơ Tính Toán Dùng Chung & 4 Trang Công Cụ Tính Nhanh Miễn Phí (EN + VI)
- **Tạo mới:**
  - `src/seo/mini_tools_engine.js` (< 210 dòng, `@purpose: Cầu nối hàm thuần giữa 4 công cụ tính nhanh công khai và lõi tiêu chuẩn [LOCKED] (slingAngle, wireRope, chain, syntheticSling, GroundPressureEngine) + sinh đường dẫn mở thẳng vào Xưởng 3D /app/`):
    - `calcSlingTensionTool({ loadT, legs, angleDeg, slingType, diameterMm })` → gọi `src/core/standards/slingAngle.js` + `wireRope.js`/`chain.js`/`syntheticSling.js`.
    - `lookupRiggingWllTool({ category, grade, sizeMm, hitch })` → tra bảng SWL/MBL chuẩn ASME B30.9 / EN 1492-1 / B30.26.
    - `calcGroundPressureTool({ outriggerLoadT, matLengthM, matWidthM, soilType })` → gọi `src/core/GroundPressureEngine.js`.
    - `calcCogAsymmetricTool({ loadT, L, W, cogX, cogZ })` → tính tải 4 điểm lệch trọng tâm & cảnh báo vượt SWL.
    - `buildLaunch3dUrl(toolParams)` → sinh URL `/app/?fromTool=...&load=...&L=...&W=...&angle=...` để người dùng bấm **"🚀 Chạy mô phỏng 3D ngay"** là Xưởng 3D tự nạp đúng thông số đó!
  - `src/seo/mini_tools_ui.js` (< 220 dòng, `@purpose: Gắn tương tác thời gian thực không cần đăng nhập cho 4 trang công cụ SEO song ngữ EN/VI`).
  - Tạo 4 trang công cụ Tiếng Anh & 4 trang Tiếng Việt (HTML tĩnh gọn < 180 dòng/trang, có bảng FAQ + `JSON-LD` `HowTo` + nút mở 3D):
    - `tools/sling-tension-calculator/index.html` & `vi/cong-cu/tinh-luc-cang-cap/index.html`
    - `tools/rigging-wll-lookup/index.html` & `vi/cong-cu/tra-tai-trong-cap-xich-ma-ni/index.html`
    - `tools/ground-bearing-pressure/index.html` & `vi/cong-cu/tinh-ap-luc-nen-chan-chong-cau/index.html`
    - `tools/cog-asymmetric-lift/index.html` & `vi/cong-cu/kiem-tra-lech-trong-tam-cog/index.html`
- **Sửa mỏng (`≤ 18 dòng`):** `src/sim/session/presets_events.js` đọc query param `?fromTool=...` khi Xưởng 3D khởi động để nạp sẵn trọng lượng/kích thước/CoG từ công cụ SEO sang!
- **Tạo test:** `test/seo_mini_tools.test.js` (Golden Test kiểm chứng số liệu 4 công cụ khớp 100% tiêu chuẩn `[LOCKED]` & URL truyền tham số sang `/app/`).
- **Kiểm tra xong:** `npx vitest run test/seo_mini_tools.test.js` + `npm run build` + `npm run architecture:gate`.

#### [x] Bước 3: Thư Viện Phương Án Mẫu Công Khai (`/gallery/` & `/vi/thu-vien-mau/`)
- **Tạo mới:**
  - `src/seo/sample_gallery_data.js` (< 190 dòng, `@purpose: Danh mục 8 phương án nâng hạ 3D tiêu biểu (Flat Rack 40ft, Transformer OOG, H-Beam Spreader, Steel Pipe, STS Container, Crane Tandem...) kèm thông số ASME & link mở 3D trực tiếp`).
  - `gallery/index.html` & `vi/thu-vien-mau/index.html` (< 190 dòng/trang): trang HTML tĩnh trình bày 8 thẻ phương án mẫu (có bảng tải, góc sling, chuẩn ASME/DNV, JSON-LD `CollectionPage`), mỗi thẻ có nút **"Mở chạy thử 3D trong SafeLift3D →"** (`/app/?sample=<id>`).
- **Sửa mỏng (`≤ 15 dòng`):** `src/sim/session/presets_events.js` nhận `?sample=<id>` nạp đúng preset kiện hàng + ngáng + cẩu tương ứng.
- **Kiểm tra xong:** `npm run build` + kiểm tra 8 sample ID khớp 100% trong `test/seo_mini_tools.test.js`.

#### [ ] Bước 4: Bộ SEO Kỹ Thuật Hoàn Chỉnh (`robots.txt`, `sitemap.xml`, OG Image) & Tài Liệu Search Console 5 Phút
- **Tạo mới:**
  - `public/robots.txt`: cho phép Googlebot/Bingbot lập chỉ mục toàn bộ trang công khai (`/`, `/vi/`, `/tools/`, `/vi/cong-cu/`, `/gallery/`, `/vi/thu-vien-mau/`), chặn `/admin`, khai báo `Sitemap: https://safelift3d.com/sitemap.xml`.
  - `public/sitemap.xml` (và script nhỏ `scripts/generate-sitemap.mjs` < 90 dòng tự đồng bộ ngày `lastmod` và cặp `xhtml:link hreflang` cho mọi URL `https://safelift3d.com/...`).
  - `docs/SEO_SEARCH_CONSOLE_GUIDE.md` (< 150 dòng): hướng dẫn từng bước bằng tiếng Việt đời thường cách xác minh `https://safelift3d.com` trên **Google Search Console** & **Bing Webmaster Tools**, gửi `sitemap.xml` và kiểm tra index sau deploy.
- **Tạo test:** `test/seo_assets.test.js` kiểm tra `robots.txt`, `sitemap.xml` hợp lệ XML, mọi URL đều là `https://safelift3d.com/...`, tất cả trang SEO có đủ `<title>`, `meta description`, `canonical`, `hreflang`, `JSON-LD` và **0 chuỗi lộ SĐT/email thô**.
- **Kiểm tra xong:** `npx vitest run test/seo_assets.test.js test/seo_mini_tools.test.js` + `npm run build` + `npm run check:dist`.

---

### === GIAI ĐOẠN 2: NỀN TẢNG SOẠN THẢO 3D CHỦ ĐỘNG (KIỂU WORD / POWERPOINT 3D) ===

#### [ ] Bước 5: Mô Hình Dữ Liệu `Custom 3D Cargo`, Bộ Dựng Mesh 3D Tham Số & Luật Firestore `[LOCK-04]`
- **Tạo mới:**
  - `src/core/CustomCargoSchema.js` (< 210 dòng, `@purpose: Định nghĩa chuẩn JSON cho kiện hàng 3D ghép khối tham số (box, cylinder, ibeam, skid, frustum), bộ gắn tai cẩu padeye và hàm thuần tính tổng khối lượng, kích thước bao & Trọng tâm CoG thực — không phụ thuộc DOM/Three.js`):
    - `PRIMITIVE_KINDS = ['box', 'cylinder', 'ibeam', 'skid', 'frustum']`.
    - `validateCustomCargoDef(raw)` (kẹp giới hạn tối đa 32 khối con, 16 tai cẩu, chuẩn hóa tên/màu/vật liệu, chống lỗi NaN/âm).
    - `computeCustomCargoMassAndCoG(def)` → tính tổng khối lượng `totalMassT`, hộp bao `{ L, W, H }` và tọa độ Trọng tâm `{ cogX, cogY, cogZ }` bằng trung bình gia quyền theo từng khối con!
  - `src/graphics/CustomCargoMeshBuilder.js` (< 230 dòng, `@purpose: Dựng nhóm lưới Three.js sắc nét chuẩn PBR (có castShadow, underside shading, padeye 3D) từ bản vẽ JSON của CustomCargoSchema`):
    - `buildCustomCargoGroup(THREE, cargoDef, pbrFactory)` → trả về `{ group, bounds, lugLocals }`, tự gắn padeye thép có lỗ chốt vào đúng tọa độ `(x, y, z)` người dùng đặt.
  - `src/saas/custom_cargo_data.js` (< 180 dòng, `@purpose: CRUD đọc/lưu/nhân bản/xóa kiện hàng 3D tự tạo trong Firestore users/{uid}/customCargos/{slot} qua bộ giáp prepareFirestorePayload`).
- **Sửa (`firestore.rules` `[LOCK-04]` — Founder đã đồng ý mở khóa):**
  - Thêm luật chặt cho `users/{uid}/customCargos/{itemId}` (kiểm tra `activeOwner(uid)`, `validCustomCargo(uid)`, giới hạn JSON `<= 24 KB`, slot hợp lệ) và cập nhật `test/firestore-rules-emulator.mjs`.
- **Tạo test:** `test/custom_cargo_composer.test.js` kiểm tra validate schema, công thức tính `totalMassT` & `CoG` lệch tâm (Golden Test), dựng mesh Three.js đủ khối + padeye.
- **Kiểm tra xong:** `npx vitest run test/custom_cargo_composer.test.js` + `npm run architecture:gate`.

#### [ ] Bước 6: Giao Diện Trình Lắp Ghép `3D Cargo Composer` & Đưa Thẳng Lên Sân Khấu 3D
- **Tạo mới:**
  - `src/ui/custom_cargo_composer.js` (< 245 dòng, `@purpose: Giao diện trình lắp ghép kiện hàng 3D kiểu PowerPoint 3D (thêm/xóa/chỉnh khối con, gắn tai cẩu 2/4/6/8 điểm, xem trước CoG & bấm đưa thẳng lên Xưởng 3D)`):
    - Danh sách khối con + nút thêm nhanh (`+ Hộp`, `+ Ống/Bồn`, `+ Dầm chữ I`, `+ Chân đế`, `+ Nón cụt`), thanh chỉnh `Dài/Rộng/Cao`, `X/Y/Z`, góc xoay, khối lượng `tấn`, chất liệu (`Thép sơn`, `Inox`, `Gỗ`, `Bê tông`) & bảng màu công nghiệp.
    - Trình quản lý **Tai cẩu (Padeyes)**: nút chọn nhanh mẫu `4 góc đỉnh`, `4 góc đáy`, `2 điểm đối xứng` hoặc nhập tọa độ `(x, y, z)` tự do.
    - Live readout: Tổng tải trọng, kích thước `L × W × H`, tọa độ `CoG` tự động + 2 nút hành động: **"💾 Lưu vào Kho 3D"** và **"🚀 Đưa lên Sân khấu 3D"**.
  - `src/styles/composer_modal.css` (< 140 dòng, `@purpose: Giao diện gọn chuẩn Than chì – Vàng công nghiệp cho 3D Cargo Composer và Kho Dụng Cụ 1 Chạm`).
- **Sửa mỏng (`≤ 22 dòng/file`):**
  - `src/sim/cargo/shell_rebuild.js`: hỗ trợ `state.cargoType === 'custom_composed'` gọi `GFX.buildCustomCargoGroup(THREE, state.customCargoDef, pbrFactory)` và đồng bộ danh sách tai cẩu `lugLocals` + `L, W, H, mass, cogX, cogZ` vào mô phỏng XPBD!
  - `src/saas/workspace_views.js` & `src/saas/workspace_dashboard.js`: thêm tab thứ 3 **`📦 Kiện hàng 3D của tôi`** (cạnh *Phương án* và *Kho Dụng cụ*) kèm nút **"+ Tạo Kiện 3D mới"** và nút **"⚡ Đưa vào 3D"** trên từng thẻ kiện hàng.
- **Tạo test:** bổ sung kiểm thử áp dụng `custom_composed` vào headless sim trong `test/custom_cargo_composer.test.js`.
- **Kiểm tra xong:** `npx vitest run test/custom_cargo_composer.test.js test/workspace_data.test.js` + `npm run architecture:gate`.

#### [ ] Bước 7: Kho Dụng Cụ Nâng Hạ 1 Chạm (`My Rigging Warehouse`) & Kho CAD Nội Bộ (`IndexedDB`)
- **Tạo mới:**
  - `src/saas/equipment_3d_bridge.js` (< 190 dòng, `@purpose: Ánh xạ 1 chạm thiết bị trong Kho Dụng Cụ cá nhân (Cáp/Xích/Cáp vải, Ma ní/Tăng đơ, Dầm ngáng) lên đúng thông số 3D hiện tại và kiểm tra hạn kiểm định an toàn`):
    - `evaluateInspectionStatus(expiryDateStr, nowMs)` → trả `'valid' | 'expiring_soon' | 'expired'` (cảnh báo đỏ rõ ràng nếu hết hạn kiểm định!).
    - `applyEquipmentItemTo3DScene(item, simApi)` → bấm **"⚡ Lắp vào 3D"** trên thẻ thiết bị sẽ cập nhật ngay `slingType`/`slingLength`/`SWL`/`diameter` (cho cáp/xích/đai vải), thông số ma ní (cho shackle), hoặc `beamType`/`span`/`selfWeight` (cho dầm ngáng) và kích hoạt `rebuildCargoAndRig()`.
  - `src/utils/localCadVault.js` (< 195 dòng, `@purpose: Lưu trữ bền vững file 3D nặng (.GLB/.OBJ/.STL) do người dùng upload bằng IndexedDB nội bộ trình duyệt (0 đồng, chống tràn localStorage 5MB) kèm kiểm tra hạn mức số file`):
    - `saveLocalCadFile({ id, name, format, blobOrBuffer, meta })`, `listLocalCadFiles()`, `loadLocalCadFile(id)`, `deleteLocalCadFile(id)` (bọc `try/catch` đầy đủ + fallback an toàn trong môi trường test Node).
- **Sửa mỏng (`≤ 22 dòng/file`):**
  - `src/saas/workspace_views.js` & `src/saas/workspace_dashboard.js`: nâng cấp form tạo thiết bị cho đủ 3 nhóm (Cáp/Xích/Vải · Ma ní/Tăng đơ · Dầm ngáng), hiển thị badge hạn kiểm định + nút **"⚡ Lắp vào 3D"** trên từng thẻ, và tab/mục **"🗂️ File CAD trên máy (IndexedDB)"** cho phép mở lại file `.GLB/.OBJ/.STL` đã tải sau F5.
  - `src/sim/library/parsers.js` (`≤ 12 dòng`): khi người dùng tải file `.GLB/.OBJ/.STL` mới, có tùy chọn lưu ngay bản sao vào `localCadVault`.
- **Tạo test:** `test/equipment_bridge_and_cad_vault.test.js` kiểm tra lắp 3 loại thiết bị vào state 3D, cảnh báo hết hạn kiểm định, và đọc/ghi/xóa `localCadVault`.
- **Kiểm tra xong:** `npx vitest run test/equipment_bridge_and_cad_vault.test.js test/workspace_data.test.js` + `npm run architecture:gate`.

#### [ ] Bước 8: Chia Sẻ Link Xem Trước 3D Chỉ Đọc (`Read-Only Share Link`)
- **Tạo mới:**
  - `src/saas/shared_plan_service.js` (< 210 dòng, `@purpose: Tạo, thu hồi và mở đường dẫn Chia Sẻ Xem Trước 3D Chỉ Đọc (/share/:id) trên Firestore sharedPlans/{shareId}, lọc sạch thông tin cá nhân và hỗ trợ tạo bản sao chỉnh sửa`):
    - `createSharedPlanLink(db, profile, { title, snapshot, customCargoDef, entitlements })` → kiểm tra hạn mức `maxSharedLinks`, lọc bỏ email/UID nhạy cảm qua `prepareFirestorePayload`, sinh mã ngắn `shareId` và trả link `https://safelift3d.com/share/<id>`.
    - `readSharedPlanById(db, shareId)` & `revokeSharedPlan(db, uid, shareId)`.
    - `mountReadOnlyShareBanner({ plan, onCloneToWorkspace })`: thanh gọn ở đầu Xưởng 3D khi mở qua `/share/:id` hiển thị tên phương án, dấu bản quyền SafeLift3D, khóa nút sửa cấu trúc gốc và có nút **"📋 Tạo bản sao vào tài khoản của tôi"**.
- **Sửa mỏng (`≤ 20 dòng/file`):**
  - **`firestore.rules` (`[LOCK-04]` — đã duyệt):** thêm `match /sharedPlans/{shareId}` (`allow get: if resource.data.active == true; allow list: if false; allow create/update/delete: if activeOwner(...)`, giới hạn payload `<= 48 KB`, cấm chứa trường `email`/`phone`).
  - `src/saas/session.js`: nhận diện đường dẫn `/share/:id` để cho phép mở xem 3D chỉ đọc không bắt buộc đăng nhập (giữ nguyên khóa đăng nhập cho toàn bộ `/app/` và `/admin`!).
  - `src/saas/workspace_dashboard.js`: thêm nút **"🔗 Chia sẻ 3D"** trên thẻ Phương án nâng hạ (copy link vào clipboard + báo Toast).
- **Tạo test:** `test/shared_plan_preview.test.js` kiểm tra lọc sạch PII khi chia sẻ, tạo/thu hồi link và chế độ chỉ đọc `/share/:id`.
- **Kiểm tra xong:** `npx vitest run test/shared_plan_preview.test.js` + `npm run architecture:gate`.

---

### === GIAI ĐOẠN 3: CMS ENTERPRISE PLAN & ENTITLEMENT MATRIX (`/admin`) ===

#### [ ] Bước 9: Nguồn Chân Lý Ma Trận Gói Dịch Vụ (`tier_entitlements.js`) & Luật Firestore `[LOCK-04]`
- **Tạo mới:**
  - `src/saas/tier_entitlements.js` (< 235 dòng, `@purpose: Nguồn chân lý duy nhất định nghĩa, chuẩn hóa, đồng bộ realtime (system_config/tier_entitlements) và đánh giá chi tiết hạn mức số lượng + quyền tính năng theo gói (Free / Trial 24h / Pro / Enterprise) kèm ngoại lệ riêng từng user`):
    - `ENTITLEMENT_QUOTA_KEYS`: `maxLiftPlans`, `maxCustomCargos`, `maxEquipmentItems`, `maxSharedLinks`, `maxLocalCadFiles`, `maxPdfExportsPerDay`.
    - `ENTITLEMENT_FEATURE_KEYS`: `customCargoComposer`, `oneClickRiggingWarehouse`, `readOnlyShareLink`, `cadUploadVault`, `darkStudioAnd2dOrtho`, `windSimulation`, `riskAssessmentPdf`, `replay60s`, `hideWatermark`.
    - `DEFAULT_TIER_MATRIX`: cấu hình mặc định hợp lý cho 4 gói (`free`, `trial`, `pro`, `enterprise`) — đặt mở rộng rãi trong giai đoạn test sản phẩm nhưng Admin đổi bất kỳ con số/công tắc nào là có hiệu lực tức thì.
    - `normalizeTierEntitlementsDoc(raw)` & `evaluateUserEntitlements({ profile, tierMatrix, nowMs })` → trả đầy đủ `{ effectiveTier, quotas, features, hasOverride }` (ưu tiên: `admin` toàn quyền → `user.entitlementOverrides` nếu Admin cấp riêng → gói hiệu lực `enterprise | pro | trial | free`).
    - `subscribeTierEntitlements(db, onChange, onError)` & `saveTierEntitlements(db, adminUid, docData, reason)` (ghi kèm audit log `TIER_MATRIX_UPDATE`).
- **Sửa (`firestore.rules` `[LOCK-04]` — Founder đã duyệt):**
  - Mở rộng `match /system_config/{docId}` cho `docId in ['feature_locks', 'tier_entitlements']` (`get` cho signed-in, chỉ `activeAdmin()` được ghi).
  - Cho phép `activeAdmin()` cập nhật thêm trường `entitlementOverrides` (ngoại lệ riêng từng user) trên `users/{uid}` (giữ cấm user tự sửa!).
  - Cập nhật `test/firestore-rules-trial-cms.mjs` & `test/firestore-rules-emulator.mjs`.
- **Tạo test:** `test/tier_entitlements_cms.test.js` kiểm tra đánh giá hạn mức cho 4 gói, hết hạn Trial tự rớt về hạn mức Free, và ưu tiên Per-User Override.
- **Kiểm tra xong:** `npx vitest run test/tier_entitlements_cms.test.js test/trial_access.test.js test/saas_access.test.js` + `npm run architecture:gate`.

#### [ ] Bước 10: Giao Diện Bảng Ma Trận Gói Dịch Vụ & Ngoại Lệ User Trong `/admin`
- **Tạo mới:**
  - `src/saas/admin_tier_matrix_panel.js` (< 240 dòng, `@purpose: Giao diện tab "Plan & Entitlement Matrix" chuẩn Enterprise trong /admin cho phép Admin chỉnh trực tiếp toàn bộ hạn mức số lượng, quyền tính năng của 4 gói (Free / Trial 24h / Pro / Enterprise) và ngoại lệ riêng từng user`):
    - Bảng ma trận 4 cột rõ nét: nhập trực tiếp số hạn mức (`maxLiftPlans`, `maxCustomCargos`, `maxEquipmentItems`, `maxSharedLinks`, `maxLocalCadFiles`, `maxPdfExportsPerDay`) và bật/tắt 3 trạng thái (`Active / Locked / Upgrading`) cho từng tính năng theo từng gói.
    - Thanh công cụ: ô nhập Lý do kiểm toán (bắt buộc/chip nhanh), nút **"💾 Lưu & Đồng bộ Realtime"**, nút **"↺ Khôi phục mặc định"**, và bộ mô phỏng **"👁️ Xem trước quyền của gói..."**.
    - Phần **"Ngoại lệ riêng (Per-User Override)"** nhúng vào Modal chi tiết tài khoản để Admin tặng thêm slot hoặc mở/khóa tính năng riêng cho 1 user cụ thể.
- **Sửa mỏng (`≤ 22 dòng/file`):**
  - `src/saas/admin_dashboard.js` & `src/saas/admin_panels.js`: thêm tab **`💎 Gói & Hạn Mức (Plans)`** (`activeSection === 'plans'`) nối tới `subscribeTierEntitlements` + `saveTierEntitlements`.
  - `src/i18n/cms_keys.js`: bổ sung khóa song ngữ VI/EN cho bảng Ma trận Gói & Hạn mức.
- **Tạo test:** thêm test render ma trận 4 gói & đọc payload form vào `test/tier_entitlements_cms.test.js`.
- **Kiểm tra xong:** `npx vitest run test/tier_entitlements_cms.test.js test/cms_data.test.js test/i18n_keys.test.js` + `npm run architecture:gate`.

#### [ ] Bước 11: Đấu Nối Thực Thi Hạn Mức Realtime Trên Toàn Xưởng 3D & Workspace
- **Sửa mỏng (`≤ 20 dòng/file`):**
  - `src/saas/session.js`: đăng ký `subscribeTierEntitlements`, cập nhật `window.SafeLift.saas.entitlements = evaluateUserEntitlements(...)` mỗi khi Admin lưu ma trận hoặc khi gói Trial hết hạn; đồng bộ `syncViewportWatermark` theo quyền `hideWatermark`.
  - `src/saas/workspace_data.js` & `src/saas/custom_cargo_data.js`: dùng `entitlements.quotas.maxLiftPlans`, `maxEquipmentItems`, `maxCustomCargos`, `maxSharedLinks` thay cho số cố định cũ.
  - `src/saas/feature_access_ui.js`: kiểm tra quyền theo `entitlements.features` cho các nút mới (`3D Cargo Composer`, `Lắp dụng cụ 1 chạm`, `Chia sẻ link 3D`, `Upload CAD`, `Xuất PDF JSA/HSE`) và hiển thị thông báo rõ ràng bằng tiếng Việt/Anh khi vượt hạn mức hoặc đang bảo trì.
- **Tạo test:** bổ sung test realtime cập nhật hạn mức trong `test/tier_entitlements_cms.test.js` và chạy lại `test/feature_locks_cms.test.js` + `test/workspace_data.test.js`.
- **Kiểm tra xong:** `npx vitest run test/tier_entitlements_cms.test.js test/feature_locks_cms.test.js test/workspace_data.test.js` + `npm run architecture:gate`.

#### [ ] Bước 12: Kiểm Thử Toàn Diện E2E, Build Đa Trang, Kiểm Tra SEO & Nghiệm Thu Cuối
- **Tạo mới:** `e2e/seo-and-platform.spec.js` (< 140 dòng): kiểm thử trên Chromium thật:
  1. Trang chủ `/` (EN) & `/vi/` (VI) tải sạch, có đủ thẻ SEO & JSON-LD, nút mở `/app/` hoạt động.
  2. 4 công cụ miễn phí tính ra số đúng và bấm nút mở sang `/app/` nạp đúng tham số.
  3. Trong `/app/`: mở `3D Cargo Composer` ghép khối + gắn tai cẩu đưa lên cảnh 3D, lắp thiết bị từ Kho Dụng Cụ 1 chạm, kiểm tra không lỗi Console.
- **Chạy đầy đủ bộ kiểm định cuối:**
  - `npx vitest run` (toàn bộ ~75+ file test xanh 100%).
  - `npm run architecture:gate`, `npm run build`, `npm run check:dist`.
  - `npx playwright test e2e/seo-and-platform.spec.js e2e/saas-accessibility.spec.js --project=fhd-1080p`.
  - `./scripts/auto_check.ps1` (mọi file mới < 300 dòng, có `@purpose`, không key lộ).
- Cập nhật `auto_memory/CONTEXT.md`, `STATE.md`, chuyển `auto_memory/PLAN.md` sang `DONE`, chạy `./scripts/auto_log.ps1`.
- **KHÔNG tự `git push`/deploy** khi chưa có lệnh cho phép + chạy chốt chặn `./scripts/auto_cloud.ps1` theo Mục 7B.
