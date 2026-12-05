---
trigger: always_on
description: SafeLift3D v4 — Bảng định luật vật lý bất biến chuẩn SI, ma sát khô/ướt, D/d, biến dạng tương đối và Port Protocol
---
# BẢNG ĐỊNH LUẬT VẬT LÝ BẤT BIẾN & THÔNG SỐ CHUẨN SI — SAFELIFT3D V4

Khóa cứng bởi `test/golden_physics_invariants.test.js` và bộ test hồi quy v3.4.

---

## 1. BẤT BIẾN V3.2–V3.4 BẮT BUỘC BẢO TOÀN (ZERO-REGRESSION)
1. **Thư viện 10 Họ · 35 Mã ISO · 46 `.glb` v8:** Đủ 35 mã hợp lệ; Pallet-Wide `4EG1/LEG1` khóa `ext.W = 2.500 m` và `twistlockSpan.W = 2.438 m`; kích thước phủ bì ISO bị khóa chỉnh tự do trong Tab 1 §1.2.
2. **Flat Rack 20ft (`22P3`) đúng độ dày thớt & cấn hàng bật ngược:** Gập vách bằng bản lề trên `*_Erected.glb` giữ nguyên thớt đáy `~0.362 m` (`collapsedH ≈ 0.400 m`, không phình lên `0.648 m`); khi đang có hàng OOG mà bấm gập vách, vách phải bật ngược lại `0°` (`animateFlatRackWallBlockedBounce`).
3. **Khung Nâng Quá Khổ OHF (`20/40/45ft`):** Tĩnh không OOG `+2.00 m`, tự trọng khớp `RiggingMassBreakdown.js`, gắn khít `0.000 m` dưới Ngáng STS Spreader.
4. **Mặc định khởi động Ẩn Hết & Demo 60 FPS:** Bật/tắt X-Ray không rebuild container; nền dốc 3D (`DynamicSlopeWedge3D`) hiện khối tức thì từ khung hình 1; không khựng PMREM.

---

## 2. BẤT BIẾN CƠ HỌC CỐT LÕI (CORE SI INVARIANTS)
1. **Bảo toàn lực tĩnh:** Ở trạng thái treo cân bằng (`|v| < 0.01 m/s`, `|w| < 0.01 rad/s`), tổng thành phần lực đứng cáp sống (1 móc hoặc 2 móc Dual-Hook):
   $$\left| \sum F_{y,\text{cables}} - (m_{\text{cargo}} + m_{\text{beam}} + m_{\text{ohf}}) \cdot g \right| \le 0.02 \cdot W_{\text{total}}, \quad g = 9.81\text{ m/s}^2$$
2. **Cáp không giãn dây thun (Unilateral Rope):** Giãn dọc trục căng $\le 1.5\%$ (trừ giãn Hooke $EA$); khi chùng (`dist < 0.995 * L0`), $T \equiv 0\text{ N}$ và tổng độ dài cung $\in [0.98\,L_0,\; 1.015\,L_0]$.
3. **Rơi tự do chuẩn trọng trường:** Cắt hết cáp chịu tải trên không → $a_y \approx -9.81\text{ m/s}^2$ (sai số $< 3\%$) và `hookLoadT = 0.00 t`.
4. **Chống xuyên tuyệt đối (0mm Penetration):** Đáy kiện không cắm dưới mặt sàn/dốc quá `5 mm`; cáp đứt Node+Segment CCD không xuyên OBB/Cylinder kiện hàng hay dầm; khớp lồng móc tuân thủ tiếp xúc thép–thép $r_A + r_B$ và khoảng cách tâm 2 nhánh trên Master Link $\ge 2.4\,r_C$.

---

## 3. MA SÁT CẶP VẬT LIỆU (KHÔ vs. MƯA ƯỚT)
| Cặp vật liệu tiếp xúc | Khô ($\mu_{\text{dry}}$) | Mưa ướt ($\mu_{\text{wet}}$, `rain > 5 mm/h`) | Hệ số nảy ($e$) |
| :--- | :---: | :---: | :---: |
| Thép – Thép (sàn tôn hầm tàu / dầm I) | `0.15` | `0.08` | `0.22` |
| Thép – Bê tông cảng | `0.40` | `0.25` | `0.15` |
| Thép – Đà gỗ kê (Timber Dunnage) | `0.45` | `0.25` | `0.08` |
| Thép – Tấm đệm cao su chống trượt | `0.70` | `0.45` | `0.05` |
| Gỗ – Bê tông / Thép | `0.42` | `0.24` | `0.06` |
| Kiện hàng – Đất đầm / Nền mềm | `0.55` | `0.30` | `0.02` |

---

## 4. GIẢM BỀN UỐN CÁP QUA CẠNH SẮC ($D/d$ DERATING)
- Có Miếng lót góc (`cornerProtector = true`) hoặc $D/d \ge 6$: $\eta_{D/d} = 1.00$.
- Không có Miếng lót góc qua cạnh thép sắc:
  - $D/d \in [3, 6)$: $\eta_{D/d} = 0.80$.
  - $D/d \in [1, 3)$: $\eta_{D/d} = 0.65$.
  - $D/d < 1$: $\eta_{D/d} = 0.50$ (với cáp vải bẹ bật cảnh báo đỏ nguy cơ **CẮT ĐỨT SỢI NGAY LẬP TỨC**).

---

## 5. BIẾN DẠNG THEO ĐỘ CỨNG TƯƠNG ĐỐI ($\sigma_y$)
- Ngưỡng chảy tương đối $\sigma_y$ (MPa quy đổi): `forged_steel: 450`, `concrete_quay: 260`, `ship_tanktop: 235`, `sheet_steel (dent_*): 180`, `timber_dunnage: 60`, `wood_crate / brittle_part (fragile_*/break_*): 45`, `soft_soil: 25`.
- Tỷ lệ chia biến dạng: $\alpha_A = \frac{\sigma_{y,B}}{\sigma_{y,A}+\sigma_{y,B}}$, $\alpha_B = 1 - \alpha_A$.
- Khóa chống móp/gãy giả khi đặt nhẹ: chỉ kích hoạt biến dạng khi `v_closing >= 0.45 m/s`.

---

## 6. GIAO THỨC KHỚP NỐI LEGO (PORT PROTOCOL)
- Ghép `Port A ↔ Port B` chỉ hợp lệ khi: `A.gender !== B.gender` (hoặc `SLING_WRAP`), loại khớp tương thích, dung sai chốt–lỗ `male.pinDiaMm + 1.0 <= female.holeDiaMm`, kiểm tra tải `expectedLoadT <= min(A.wllT, B.wllT)`, và khoảng cách tiếp xúc tâm dọc phương lực bằng `(A.bearingRadiusMm + B.bearingRadiusMm) / 1000`.
