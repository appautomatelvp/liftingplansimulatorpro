# HƯỚNG DẪN 5 PHÚT KẾT NỐI GOOGLE SEARCH CONSOLE & BING WEBMASTER TOOLS CHO `safelift3d.com`

> Tài liệu dành riêng cho Founder — không cần biết lập trình. Chỉ làm **1 lần duy nhất** ngay sau khi bạn deploy bản nâng cấp SEO lên `https://safelift3d.com`.

---

## Phần 1 — Kết nối Google Search Console (3 phút)
1. Mở trang **https://search.google.com/search-console** và đăng nhập bằng Gmail quản lý dự án của bạn.
2. Bấm **Thêm tài sản (Add property)** → chọn ô bên trái **Miền (Domain)** → gõ `safelift3d.com` → bấm **Tiếp tục**.
3. Google sẽ hiện 1 dòng mã bắt đầu bằng `google-site-verification=...`.
   - Mở trang quản lý tên miền của bạn (Cloudflare DNS) → vào mục **DNS → Records → Add record**:
     - **Type:** `TXT`
     - **Name:** `@`
     - **Content:** dán nguyên dòng `google-site-verification=...`
     - Bấm **Save**.
4. Quay lại Google Search Console, chờ ~1 phút rồi bấm **Xác minh (Verify)** → hiện dấu tích xanh là xong!
5. **Gửi bản đồ trang (Sitemap) để Google lập chỉ mục toàn bộ 12 trang SEO + 4 công cụ:**
   - Ở menu bên trái chọn **Sơ đồ trang web (Sitemaps)**.
   - Gõ đúng `sitemap.xml` vào ô nhập → bấm **Gửi (Submit)**.
   - Google sẽ tự đọc `https://safelift3d.com/sitemap.xml` và bắt đầu lập chỉ mục `/` (EN), `/vi/` (VI), 4 công cụ miễn phí và `/gallery/`.

---

## Phần 2 — Kết nối Bing Webmaster Tools (2 phút — cực nhanh vì nhập thẳng từ Google!)
1. Mở trang **https://www.bing.com/webmasters** → đăng nhập bằng tài khoản Microsoft/Google.
2. Chọn nút **Import your sites from Google Search Console** (Nhập tự động từ Google Search Console) → chọn `safelift3d.com` → bấm **Import**.
3. Bing sẽ tự xác minh tên miền **và tự nhập sẵn `sitemap.xml`** mà bạn không cần thêm mã DNS nào nữa!

---

## Phần 3 — Mẹo kiểm tra kết quả sau 1–2 tuần
- Lên Google gõ: `site:safelift3d.com` → bạn sẽ thấy lần lượt cả 12 trang (Trang chủ EN/VI, 4 công cụ tính nhanh EN/VI, Thư viện mẫu EN/VI) xuất hiện đầy đủ.
- Trong Google Search Console → mục **Hiệu suất (Performance)**, bạn sẽ thấy chính xác người dùng đang gõ những từ khóa nào (*lifting plan software, sling tension calculator, phần mềm nâng hạ...*) để tìm tới `safelift3d.com`.
