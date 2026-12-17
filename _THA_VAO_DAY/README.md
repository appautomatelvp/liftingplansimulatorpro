<!-- @purpose: Hướng dẫn sử dụng hộp thả tính năng mới (_THA_VAO_DAY) và cấu trúc thư viện tài nguyên của dự án -->
# HỘP THẢ TÍNH NĂNG MỚI & TÀI NGUYÊN (`_THA_VAO_DAY/`)

Đây là **hộp nhận tạm** (không lưu vào Git) dành cho mọi file bạn muốn AI tự động kiểm tra, chuyển đổi và ghép vào dự án: file `.html` từ Gemini Web Canvas, mô hình 3D `.glb`/`.gltf`, ảnh/texture, hoặc dữ liệu mẫu `.json`.

## 1. Cấu trúc chuẩn trong dự án
```text
_THA_VAO_DAY/            <- TẠM: thả HTML, GLB/GLTF, ảnh, JSON mẫu... vào đây
  README.md
  _da_ghep/              <- AI tự chuyển file gốc vào đây sau khi ghép xong; bạn xóa lúc nào cũng được
_GUI_AI_WEB/             <- Chiều ra gửi AI Web: READY_FOR_GEMINI_CANVAS.md, 3 file @pack, TRA_VE.md
public/assets/models/    <- Thư viện GLB/GLTF VĨNH VIỄN (đã tối ưu/nén)
public/assets/textures/  <- Thư viện ảnh/texture vĩnh viễn
src/features/<ten>/      <- Code đã chuyển ngữ từ HTML: core/ (tính toán thuần) + ui/ (giao diện)
```

## 2. Cách dùng 3 bước
1. **Thả file** (`.html`, `.glb`, `.png`...) trực tiếp vào thư mục `_THA_VAO_DAY/` này.
2. Mở Antigravity và gõ:
   > **`ghép file trong _THA_VAO_DAY vào app`**
3. Hệ thống tự chạy `./scripts/auto_inbox_check.ps1` soát chuẩn:
   - Nếu file `.html` thiếu chuẩn hợp đồng, máy in sẵn **câu nhắn tiếng Việt** để bạn dán ngược cho Gemini Web tự sửa.
   - Nếu đạt chuẩn, AI tự tách code vào `src/features/<ten>/`, đặt mô hình 3D/ảnh vào `public/assets/...`, kiểm thử xanh rồi dời file gốc sang `_THA_VAO_DAY/_da_ghep/<ten>_YYYYMMDD.<đuôi>`.
