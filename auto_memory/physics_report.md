<!-- physics-gate: status=PASS commit=90d4f73 generated=2026-12-16T09:19:23.320Z -->
# BÁO CÁO KIỂM ĐỊNH VẬT LÝ TỰ ĐỘNG — SAFELIFT3D (`npm run test:physics`)

- **Commit:** `90d4f73` · **Trạng thái cổng:** **✅ PASS**
- **Ngày xuất:** 2026-12-16T09:19:23.320Z · **Tổng thời gian:** `36.37 s`
- **Máy đo:** `Intel(R) Core(TM) Ultra 5 225H` (14 luồng) · **Power plan:** `Balanced` · **Nguồn điện:** `AC (cắm sạc)` · Node `v24.14.0`
- **Baseline calib:** `4.86 ms` (khóa `Intel(R) Core(TM) Ultra 5 225H | Balanced`, ghi 2026-12-16T05:36:55.419Z) · **calib (trung vị N lượt):** `1.165` (giới hạn `<= 1.3`) · **CV p95:** `24.6%` (giới hạn `<= 25%`) · **N:** `5` (+ warm-up bỏ: p95 = 3.33 ms)
- **Bộ đếm:** `0` lần INCONCLUSIVE liên tiếp trên commit này (giới hạn 3)

## 1. Cổng chức năng
- **Physics Contracts:** `106/106` hợp lệ
- **Headless Truth Pyramid (L0–L4):** `45/45` PASS · `0` FAIL
- **Pairwise L3.2 chạy vật lý thật:** `30` ca (nằm trong L0–L4 ở trên). Covering-array mở rộng theo catalog: `55` ca · `100%` phủ 2-wise — **chỉ tính độ phủ tổ hợp, chưa chạy vật lý** (25 ca chứa hàng dự án mở rộng chưa có mô hình headless).

## 2. Ngân sách hiệu năng cảnh nặng (180 frames @ 1/60 s, substeps = 8, ngưỡng `<= 4 ms/frame` — KHÔNG ĐỔI)
- **Cảnh:** `31` bodies, `8` joints — 2 trailers + 2 tractors + H-Beam + 6 XPBD cables + 20 shattered crate planks + 2 stacked containers
- **Kết luận:** **PASS** · trung vị p95 = `2.692 ms` — trung vị p95 2.692 ms <= 4 ms

| Lượt | p50 (ms) | p95 (ms) | max (ms) | calib | CPU app khác (%) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | 1.667 | 2.692 | 3.335 | 1.252 | 23.1 |
| 2 | 1.739 | 2.362 | 3.746 | 1.049 | 19.9 |
| 3 | 1.767 | 2.517 | 3.284 | 1.065 | 17 |
| 4 | 1.688 | 2.893 | 5.653 | 1.165 | 27.4 |
| 5 | 1.751 | 4.166 | 5.591 | 1.331 | 33.7 |

- **Chromium 1920×1080:** không thuộc `test:physics`. Đo riêng bằng `npm run test:perf:browser` trước khi merge (chế độ theo dõi, không chặn; baseline hiện tại `avg 52.2 FPS / p5 29.9 FPS`) → kết quả tại `auto_memory/perf_browser_report.md`.

## 3. Bảng Luật Giải Tích L0 (9 Benchmark Thuần SI)
| Bài kiểm chứng giải tích | Kết quả | Thời gian |
| :--- | :---: | :---: |
| L0.1 Free fall under gravity: a_y = -9.81 m/s^2 within +-1% | ✅ PASS | 151 ms |
| L0.2 Simple small-angle pendulum: T = 2*pi*sqrt(L/g) within <= 2% | ✅ PASS | 89 ms |
| L0.3 Inclined plane friction (Table 2.1 steel::concrete dry=0.40 sticks vs wet=0.25 slides at 18 deg) | ✅ PASS | 69 ms |
| L0.4 1D Elastic (e=0.85) & Inelastic (e=0.0) collisions conserve momentum (<=1%) & restitution (+-5%) | ✅ PASS | 13 ms |
| L0.5 Mechanical energy conservation over 10s free pendulum (< 1% drift) | ✅ PASS | 59 ms |
| L0.6 Static 4-leg suspended cable equilibrium: |sum(Fy) - W| <= 2% & per-leg T = W/(4*cos theta) <= 3% | ✅ PASS | 39 ms |
| L0.7 Slack catenary law: T === 0, arc in [0.985..1.015]*L0, hangs strictly below chord (midY < chordMidY) | ✅ PASS | 28 ms |
| L0.8 Cable rupture elastic recoil matches true snap tension (no 12kN cap) & cargo free-falls at -9.81 m/s^2 | ✅ PASS | 34 ms |
| L0.9 Chain rupture splits into 2 continuous halves with zero vanish, zero teleport, zero floor sink | ✅ PASS | 36 ms |

## 4. Lệnh tái hiện 1 chạm (`npm run replay <id>`)
| Case ID | Mô tả kịch bản |
| :--- | :--- |
| `seed-8` | 22G1 khóa 4 gù + nhấc thử (kiểm chống nổ Baumgarte & UFO) |
| `seed-20` | 42P3 Flat Rack + 11.60m OOG đứt 2 cáp (kiểm xuyên vách <= 12 mm) |
| `seed-21` | 22T6 khóa 2 gù FL+FR (kiểm chống cắt xuyên sàn moóc <= 12 mm) |
| `ca-1` | Pairwise Covering-Array tổ hợp đầu tiên (Mulberry32 seed 8101) |
| `holdout-1` | Holdout ẩn: 22G1 + Modular Spreader + gió bão mưa ướt |
