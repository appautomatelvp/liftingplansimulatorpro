# GEMINI / ANTIGRAVITY WORKSPACE POINTER

Dự án **SafeLift3D (LIFTING PLAN SIMULATOR PRO)** sử dụng bộ quy tắc chuẩn hóa tại một nguồn duy nhất (tránh trùng lặp và cắt xén giới hạn 24 KB):

1. **Luật lõi & Bộ định tuyến V7.2:** Đọc đầy đủ [AGENTS.md](file:///d:/APP%20PROJECT/PHUONG%20PROJECT/LIFTING%20PLAN%20SIMULATOR%20PRO/AGENTS.md) (`<= 22 KB`, tự nạp ở root).
2. **Luật riêng SafeLift3D v4 & Định luật Vật lý SI:** Tự động nạp qua `trigger: always_on` từ [.agents/rules/safelift3d_v4_autonomous_rules.md](file:///d:/APP%20PROJECT/PHUONG%20PROJECT/LIFTING%20PLAN%20SIMULATOR%20PRO/.agents/rules/safelift3d_v4_autonomous_rules.md) và [.agents/rules/safelift3d_v4_physics_invariants.md](file:///d:/APP%20PROJECT/PHUONG%20PROJECT/LIFTING%20PLAN%20SIMULATOR%20PRO/.agents/rules/safelift3d_v4_physics_invariants.md).
3. **Bộ nhớ dự án bắt buộc đọc đầu mỗi yêu cầu:** `auto_memory/CONTEXT.md`, `STATE.md`, 5 mục mới nhất của `auto_memory/HISTORY.md`, `auto_memory/PLAN.md`, `auto_memory/MAP.md`.
