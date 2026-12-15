# BÁO CÁO KIỂM ĐỊNH VẬT LÝ TỰ ĐỘNG — SAFELIFT3D v8.2 (`npm run test:physics`)

- **Ngày xuất:** 2026-12-15T13:32:21.052Z · **Tổng thời gian:** `14.57 s` (< 60 s)
- **Kết quả tổng thể:** **✅ PASS 100%**
- **Physics Contracts:** `106/106` hợp lệ (Auto-expanding Covering-Array: `55` ca · `100%` phủ 2-wise)
- **Headless Truth Pyramid (L0–L4):** `39/39` PASS · `0` FAIL
- **Ngân sách hiệu năng cảnh nặng (180 frames @ 1/60s, substeps=8):** `p50 = 2.685 ms` · `p95 = 3.985 ms` · `max = 5.387 ms` (ngưỡng `<= 4 ms/frame`, `31` bodies, `8` joints — 2 trailers + 2 tractors + H-Beam + 6 XPBD cables + 20 shattered crate planks + 2 stacked containers) → **PASS**
- **Chromium Intel Arc 1920×1080 (`workers=1`, cảnh nặng thật):** `avg = 52.2 FPS` · `p5 = 29.9 FPS` · `frame p50 = 16.7 ms` · `frame p95 = 33.4 ms` (120 frames, 42G1 + H_Beam + trailer_to_trailer (2 trailers + 2 tractors) + live cut_1_leg Rapier+XPBD)

## 1. Bảng Luật Giải Tích L0 (9 Benchmark Thuần SI)
| Bài kiểm chứng giải tích | Kết quả | Thời gian |
| :--- | :---: | :---: |
| L0.1 Free fall under gravity: a_y = -9.81 m/s^2 within +-1% | ✅ PASS | 406 ms |
| L0.2 Simple small-angle pendulum: T = 2*pi*sqrt(L/g) within <= 2% | ✅ PASS | 240 ms |
| L0.3 Inclined plane friction (Table 2.1 steel::concrete dry=0.40 sticks vs wet=0.25 slides at 18 deg) | ✅ PASS | 139 ms |
| L0.4 1D Elastic (e=0.85) & Inelastic (e=0.0) collisions conserve momentum (<=1%) & restitution (+-5%) | ✅ PASS | 34 ms |
| L0.5 Mechanical energy conservation over 10s free pendulum (< 1% drift) | ✅ PASS | 115 ms |
| L0.6 Static 4-leg suspended cable equilibrium: |sum(Fy) - W| <= 2% & per-leg T = W/(4*cos theta) <= 3% | ✅ PASS | 61 ms |
| L0.7 Slack catenary law: T === 0, arc in [0.985..1.015]*L0, hangs strictly below chord (midY < chordMidY) | ✅ PASS | 42 ms |
| L0.8 Cable rupture elastic recoil matches true snap tension (no 12kN cap) & cargo free-falls at -9.81 m/s^2 | ✅ PASS | 52 ms |
| L0.9 Chain rupture splits into 2 continuous halves with zero vanish, zero teleport, zero floor sink | ✅ PASS | 65 ms |

## 2. Top 5 Tổ Hợp Sát Ngưỡng & Lệnh Tái Hiện 1 Chạm (`npm run replay <id>`)
| Case ID | Mô tả kịch bản | Lệnh tái hiện 1 chạm |
| :--- | :--- | :--- |
| `seed-8` | 22G1 khóa 4 gù + nhấc thử (kiểm chống nổ Baumgarte & UFO) | `npm run replay seed-8` |
| `seed-20` | 42P3 Flat Rack + 11.60m OOG đứt 2 cáp (kiểm xuyên vách <= 12 mm) | `npm run replay seed-20` |
| `seed-21` | 22T6 khóa 2 gù FL+FR (kiểm chống cắt xuyên sàn moóc <= 12 mm) | `npm run replay seed-21` |
| `ca-1` | Pairwise Covering-Array tổ hợp đầu tiên (Mulberry32 seed 8101) | `npm run replay ca-1` |
| `holdout-1` | Holdout ẩn: 22G1 + Modular Spreader + gió bão mưa ướt | `npm run replay holdout-1` |
