<!-- physics-gate: status=PASS commit=12c5e07+dirty generated=2026-12-17T11:24:36.691Z -->
# BÁO CÁO KIỂM ĐỊNH VẬT LÝ TỰ ĐỘNG — SAFELIFT3D (`npm run test:physics`)

- **Commit:** `12c5e07+dirty` · **Trạng thái cổng:** **✅ PASS**
- **Ngày xuất:** 2026-12-17T11:24:36.691Z · **Tổng thời gian:** `57.76 s`
- **Máy đo:** `Intel(R) Core(TM) Ultra 5 225H` (14 luồng) · **Power plan:** `Balanced` · **Nguồn điện:** `AC (cắm sạc)` · Node `v24.14.0`
- **Baseline calib:** `4.86 ms` (khóa `Intel(R) Core(TM) Ultra 5 225H | Balanced`, ghi 2026-12-16T05:36:55.419Z) · **calib (trung vị N lượt):** `1.61` (giới hạn `<= 1.3`) · **CV p95:** `7.8%` (giới hạn `<= 25%`) · **N:** `5` (+ warm-up bỏ: p95 = 3.606 ms)
- **Bộ đếm:** `0` lần INCONCLUSIVE liên tiếp trên commit này (giới hạn 3)

## 1. Cổng chức năng
- **Physics Contracts:** `106/106` hợp lệ
- **Headless Truth Pyramid (L0–L4):** `46/46` PASS · `0` FAIL
- **Pairwise L3.2 chạy vật lý thật:** `55/55` ca Rapier3D thật (nằm trong L0–L4 ở trên, phủ `100%` 2-wise trên toàn bộ 11 nhóm hàng ISO + Project Cargo từ `106` contracts; số ca chưa mô phỏng: `0`).

## 2. Ngân sách hiệu năng cảnh nặng (180 frames @ 1/60 s, substeps = 8, ngưỡng `<= 4 ms/frame` — KHÔNG ĐỔI)
- **Cảnh:** `31` bodies, `8` joints — 2 trailers + 2 tractors + H-Beam + 6 XPBD cables + 20 shattered crate planks + 2 stacked containers
- **Kết luận:** **PASS** · trung vị p95 = `3.304 ms` — trung vị p95 3.304 ms <= 4 ms; môi trường ồn nhưng vẫn đạt → PASS (đạt dù bị bất lợi)

| Lượt | p50 (ms) | p95 (ms) | max (ms) | calib | CPU app khác (%) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | 2.177 | 3.635 | 5.426 | 1.545 | 45 |
| 2 | 2.366 | 3.338 | 5.257 | 1.513 | 51.8 |
| 3 | 2.244 | 2.994 | 3.618 | 1.61 | 44.2 |
| 4 | 2.221 | 3.062 | 3.44 | 1.619 | 45.2 |
| 5 | 2.324 | 3.304 | 3.663 | 1.653 | 39 |

- **Chromium 1920×1080:** không thuộc `test:physics`. Đo riêng bằng `npm run test:perf:browser` trước khi merge (chế độ theo dõi, không chặn; baseline hiện tại `avg 52.2 FPS / p5 29.9 FPS`) → kết quả tại `auto_memory/perf_browser_report.md`.

## 3. Bảng Luật Giải Tích L0 (9 Benchmark Thuần SI)
| Bài kiểm chứng giải tích | Kết quả | Thời gian |
| :--- | :---: | :---: |
| L0.1 Free fall under gravity: a_y = -9.81 m/s^2 within +-1% | ✅ PASS | 325 ms |
| L0.2 Simple small-angle pendulum: T = 2*pi*sqrt(L/g) within <= 2% | ✅ PASS | 244 ms |
| L0.3 Inclined plane friction (Table 2.1 steel::concrete dry=0.40 sticks vs wet=0.25 slides at 18 deg) | ✅ PASS | 112 ms |
| L0.4 1D Elastic (e=0.85) & Inelastic (e=0.0) collisions conserve momentum (<=1%) & restitution (+-5%) | ✅ PASS | 38 ms |
| L0.5 Mechanical energy conservation over 10s free pendulum (< 1% drift) | ✅ PASS | 185 ms |
| L0.6 Static 4-leg suspended cable equilibrium: |sum(Fy) - W| <= 2% & per-leg T = W/(4*cos theta) <= 3% | ✅ PASS | 124 ms |
| L0.7 Slack catenary law: T === 0, arc in [0.985..1.015]*L0, hangs strictly below chord (midY < chordMidY) | ✅ PASS | 92 ms |
| L0.8 Cable rupture elastic recoil matches true snap tension (no 12kN cap) & cargo free-falls at -9.81 m/s^2 | ✅ PASS | 116 ms |
| L0.9 Chain rupture splits into 2 continuous halves with zero vanish, zero teleport, zero floor sink | ✅ PASS | 125 ms |

## 4. Lệnh tái hiện 1 chạm (`npm run replay <id>`)
| Case ID | Mô tả kịch bản |
| :--- | :--- |
| `seed-8` | 22G1 khóa 4 gù + nhấc thử (kiểm chống nổ Baumgarte & UFO) |
| `seed-20` | 42P3 Flat Rack + 11.60m OOG đứt 2 cáp (kiểm xuyên vách <= 12 mm) |
| `seed-21` | 22T6 khóa 2 gù FL+FR (kiểm chống cắt xuyên sàn moóc <= 12 mm) |
| `ca-1` | Pairwise Covering-Array tổ hợp đầu tiên (Mulberry32 seed 8101) |
| `holdout-1` | Holdout ẩn: 22G1 + Modular Spreader + gió bão mưa ướt |
