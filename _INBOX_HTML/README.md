# HỘP NHẬN FILE HTML TÍNH NĂNG MỚI (`_INBOX_HTML/`)

Thư mục này dành riêng để bạn thả các file `.html` mới tạo từ Gemini Chat (hoặc công cụ khác) vào dự án mà không làm rối code chính.

## Cách dùng chỉ 3 bước:
1. **Thả file `.html` mới** (VD: `baocao_kiemdinh.html`, `bang_gia_moi.html`) vào thư mục **`01_NEW_FEATURES/`**.
2. **Nhắn AI trong chat:**
   > *"Đọc file HTML trong `_INBOX_HTML/01_NEW_FEATURES/`, kiểm tra xung đột rồi tái cấu trúc và ghép vào hệ thống."*
3. **Sau khi AI ghép xong & test xanh:** AI tự chuyển bản nháp `.html` sang **`02_DONE_ARCHIVE/`** để lần sau không ghép nhầm lại, và xóa rác trên cây code chính.
