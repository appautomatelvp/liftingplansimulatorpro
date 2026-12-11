# GEMINI / ANTIGRAVITY WORKSPACE POINTER (V8.2)

Dự án dùng **1 nguồn luật duy nhất** (chống cắt xén 24 KB và chống nạp trùng):

1. **Luật lõi, 3 Luồng Tốc Độ & Bộ định tuyến V8.2:** Đọc đầy đủ [AGENTS.md](./AGENTS.md) (`<= 16 KB`, tự nạp ở root).
2. **Luật chuyên ngành riêng của dự án (nếu có):** Đặt trong `.agents/rules/` (`always_on`).
3. **Chọn đúng Luồng Tốc Độ (AGENTS.md Mục 9.A):** Hỏi đáp / Việc nhỏ chạy luồng nhanh; Việc lớn đọc `auto_memory/` (`HANDOFF`, `CONTEXT`, `CANVAS_BRIDGE_BLUEPRINT`, `HISTORY`, `PLAN`, `MAP`) + `STATE.md`.
