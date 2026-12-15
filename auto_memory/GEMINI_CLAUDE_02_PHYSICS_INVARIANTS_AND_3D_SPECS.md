# 02 — ĐỊNH LUẬT VẬT LÝ BẤT BIẾN (SI) & KIẾN TRÚC THẾ GIỚI 3D

## 1. Hệ tọa độ & Bất biến cơ học cốt lõi (Chuẩn SI: `m, kg, s, N, rad`)
- **Hệ trục 3D thống nhất:** `+X` = chiều dọc (dài kiện/xe, đuôi cửa container quay về `+X` hoặc đuôi moóc), `+Y` = thẳng đứng hướng lên (`Y = 0.000 m` là mặt sàn bê tông cảng), `+Z` = chiều ngang. `1 đơn vị Three.js = 1.000 m`.
- **Bảo toàn lực tĩnh:** Ở trạng thái treo cân bằng (`|v| < 0.01 m/s`, `|w| < 0.01 rad/s`), tổng thành phần lực đứng cáp sống (1 hoặc 2 móc):
  $$\left| \sum F_{y,\text{cables}} - (m_{\text{cargo}} + m_{\text{beam}} + m_{\text{ohf}}) \cdot g \right| \le 0.02 \cdot W_{\text{total}}, \quad g = 9.81\text{ m/s}^2$$
- **Cáp 1 chiều không giãn dây thun (Unilateral Inextensible Rope):**
  - Khi căng: giãn dọc trục $\le 1.5\%$ (`MAX_INEXTENSIBLE_CHORD_RATIO = 1.012`), vượt quá giới hạn bền MBL thật mới kích nổ đứt.
  - Khi chùng (`chord < 0.995 * L0`): lực căng $T \equiv 0\text{ N}$, tổng chiều dài cung polyline $\in [0.985\,L_0,\; 1.015\,L_0]$, **võng xuống dưới trong mặt phẳng thẳng đứng trọng lực** (`midY < chordMidY`, phình ngang `lateralBulge <= 0.05 * L0`).
- **Rơi tự do chuẩn trọng trường:** Cắt hết cáp chịu tải trên không → $a_y \approx -9.81\text{ m/s}^2$ (sai số `< 3%`) và `hookLoadT = 0.00 t`.
- **Chống xuyên sàn & xuyên khối:** Đáy kiện hàng/bánh xe không cắm dưới mặt sàn `Y = 0` quá `-8 mm`; cáp đứt dùng swept-sphere CCD chống xuyên OBB; khớp nối thép–thép giữ khoảng cách tiếp xúc tâm $r_A + r_B$, khoảng cách tâm 2 nhánh trên Master Link $\ge 2.4\,r_C$.

## 2. Bảng thông số vật lý môi trường & kết cấu

### 2.1 Ma sát cặp vật liệu (Khô vs. Mưa ướt `rain > 5 mm/h`)
| Cặp vật liệu tiếp xúc | Khô ($\mu_{\text{dry}}$) | Mưa ướt ($\mu_{\text{wet}}$) | Hệ số nảy ($e$) |
| :--- | :---: | :---: | :---: |
| Thép – Thép (sàn tôn / dầm I) | `0.15` | `0.08` | `0.22` |
| Thép – Bê tông cảng | `0.40` | `0.25` | `0.15` |
| Thép – Đà gỗ kê (Timber Dunnage) | `0.45` | `0.25` | `0.08` |
| Thép – Tấm đệm cao su chống trượt | `0.70` | `0.45` | `0.05` |
| Gỗ – Bê tông / Thép | `0.42` | `0.24` | `0.06` |
| Kiện hàng – Đất đầm / Nền mềm | `0.55` | `0.30` | `0.02` |

### 2.2 Giảm bền uốn cáp qua cạnh sắc ($D/d$ Derating)
- Có miếng lót góc (`cornerProtector = true`) hoặc $D/d \ge 6$: $\eta_{D/d} = 1.00$.
- Không có miếng lót góc qua cạnh thép sắc: $D/d \in [3, 6) \Rightarrow 0.80$; $D/d \in [1, 3) \Rightarrow 0.65$; $D/d < 1 \Rightarrow 0.50$ (cáp vải bẹ bật cảnh báo đỏ nguy cơ cắt đứt sợi tức thì).

### 2.3 Ngưỡng chảy tương đối ($\sigma_y$, MPa) & Biến dạng
- `forged_steel: 450`, `concrete_quay: 260`, `ship_tanktop: 235`, `sheet_steel: 180`, `timber_dunnage: 60`, `wood_crate / brittle_part: 45`, `soft_soil: 25`.
- Chia tỷ lệ biến dạng $\alpha_A = \frac{\sigma_{y,B}}{\sigma_{y,A}+\sigma_{y,B}}$, chỉ kích hoạt khi `v_closing >= 0.45 m/s` (chống móp giả khi hạ nhẹ).
- **Mô hình động năng 3 mức (`ImpactEnergyDamageModel.js`):** Nhẹ (`drop ~0.55 m`: 0 bung cửa/vỡ hàng), Trung bình (`~1.4 m`: bung 1 cánh cửa + tràn ít carton), Nặng (`~4.0 m 24t`, $E_k \ge 280\text{ kJ}$: bung cả 2 cánh + tràn mạnh / vỡ thùng gỗ).

### 2.4 Giao thức khớp nối Lego (Port Protocol)
- Ghép `Port A ↔ Port B` chỉ hợp lệ khi `A.gender !== B.gender` (hoặc `SLING_WRAP`), loại khớp tương thích, dung sai chốt–lỗ `male.pinDiaMm + 1.0 <= female.holeDiaMm`, tải `expectedLoadT <= min(A.wllT, B.wllT)`, khoảng cách tâm tiếp xúc dọc phương lực = `(A.bearingRadiusMm + B.bearingRadiusMm) / 1000`.

---

## 3. Tổng quan hệ sinh thái vật thể 3D trong SafeLift3D
*(Chi tiết từng mã số nằm trong `auto_memory/GEMINI_CLAUDE_05_FULL_3D_ASSET_CATALOG_REFERENCE.md`)*

1. **Container ISO (10 Họ · 35 Mã ISO · 46 `.glb` v8):**
   - Đủ 10/20/40/45ft Dry, High Cube, Pallet-Wide (`4EG1/LEG1`: `ext.W = 2.500 m`, `twistlockSpan.W = 2.438 m`), Reefer (chừa khoang máy lạnh `0.80 m`), Open-Top (`U1`, 5 tấm vách đặc chống xuyên), Hard-Top (`U6`), Double-Door (`G2`), Open-Side (`G3`), Flat Rack (`22P3/42P3/45P3/L5P3` gập vách bản lề giữ nguyên thớt đáy `~0.362 m`, bật ngược `0°` khi cấn OOG), Platform (`29P0/42P0`), ISO Tank (`22T6/22T8/42T6`), Bulk (`22B0`).
   - Toàn bộ vỏ container ép `THREE.DoubleSide` + `shadowSide = DoubleSide` (0 vách trong suốt nhìn xuyên 1 chiều).
2. **Hệ 6 Dòng Thiết bị QC/STS (Port 1:1 từ `STS.html`, 0% thương hiệu hãng):**
   - `twin_sts` (`SL-TL65`, 12.2t), `single_sts` (`SL-SL41`, 9.5t), `tandem_sts` (`SL-TD100`, 26.0t + THB 12.5t), `ohf` (`SL-OHF50`, tĩnh không OOG `+2.00 m`, gắn khít `0 mm` dưới STS), `hook_beam` (`SL-CHB65`, 4.5t, Ramshorn DIN 15402B xoay `360°`), `headblock` (`SL-HB65`, 5.5t, 8 cáp U-reeved).
   - Hoạt động đồng bộ cả `/app/` (6 loại dầm: `sts_spreader` Direct/Cable, `modular_spreader`, `lifting_beam`, `h_beam`/`frame`, `basket_spreader`, `bridle_sling`) và Tab 3 `/academy/`.
3. **Đội xe Đầu kéo – Rơ-moóc (18 Đầu kéo × 32 Rơ-moóc · `142` cặp tương thích nghiêm ngặt):**
   - Khớp nối **Strict Typed-Socket Coupling** (`Fifth-Wheel ↔ Kingpin`, `Drawbar`, `Gooseneck`): tách phụ kiện Ro-Ro/SPMT PPU khỏi đầu kéo; khóa 7 moóc hàng dự án chỉ chở OOG (cấm ghép công ISO lên moóc bửng/cọc gỗ/cầu dẫn); đo trực tiếp vị trí bolster & khóa gù ISO 1161 `0 mm` (cửa container luôn quay về đuôi moóc); hệ treo nhún độc lập 3-DOF cho từng Xe A/B (`f_n = 1.45 Hz`, `ζ = 0.28`); Tipper `CONTAINER_TIPPER_40FT` nâng hạ ti ben 4 đốt `0° ↔ 45°`.
4. **Hệ Tem/Biển Hàng hải ISO 6346 / CSC / ISO 17712 / IMDG (70 mẫu 3D · 41 slot · 16 vùng Anatomy Inspector):**
   - Gắn động đúng từng họ container (biển CSC/ACEP sinh động theo thông số thật, chì cối ISO 17712 gắn đúng tay gạt `Rod #3`, khay nhôm IMDG trên ISO Tank cách thang `>= 120 mm`, 0 mm bay/đè thanh khóa).
5. **Kiến trúc Vật lý Nổi Sinh v8.0 (Emergent Single-Truth Physics):**
   - **`UniversalSolidColliderSync.js`:** Đưa toàn bộ Container, OOG, H-Beam 3 thanh, STS/Dầm, Rơ-moóc A/B & Đà kê vào **1 thế giới Rapier3D duy nhất** qua `registerDynamicEntity` & `collectBodyContactPairs`.
   - **`ConcaveGlbSubMeshSplitter.js`:** Tách tự động các `.glb` gộp lõm (đầu kéo `cab+chassis`, moóc `gooseneck+deck+rear`, 8 gù góc `Corner_Castings_Mesh`, thùng Open-Top 5 tấm) theo hệ trục gốc để diệt báo xuyên giả AABB và bảo vệ khe hở gầm moóc ↔ lốp đầu kéo.
   - **`PhysicsAuthorityGuard.js`:** Khóa quyền ghi đơn nguồn `physicsAuthority = 'rapier'` khi vào `dynamic_event` / 6-DOF Sandbox, ngăn bộ giải legacy ghi đè vị trí.
   - **`DestructibleCrateAssembler.js` + `WoodenCrateShatterPhysics.js`:** Thùng gỗ lắp ghép 6 cụm thật từ Frame 0 (`bottom_skid_pallet`, `left/right_hull_half`, `top_lid_panels`, `steel_straps`, `inner_machinery_core`), chỉ tách bung theo xung lực tiếp xúc thật (`v_impact >= 2.2 m/s` hoặc lực đè `>= 35 kN`) văng 16–24 thanh ván dài (`aspect >= 4.0`).

---

## 4. Hệ thống Trọng tài Kiểm định Tự động (15 Luật — Đóng băng ngưỡng)
1. **11 Luật Watchdog (`AaaWatchdogRules.js` + `AaaDestructionQaProbe.js`, chạy trong `npm run test:aaa`):**
   - `AAA_01` Zero-Gap Coupling (`STS <= 5 mm`, `Padeye <= 6 mm`, `Twistlock <= 5 mm`, `Kingpin <= 25 mm`).
   - `AAA_02` Zero Floor/Mesh Clipping (`minY >= -8 mm`, xuyên hình học `<= 5 mm`).
   - `AAA_03` Inextensible & Unilateral Cable Law (`<= 1.012*L0`, `CABLE_RUBBER_BAND > 1.02`, chùng `T === 0`).
   - `AAA_04..06` Newtonian/No-Pop, Multi-Body Causality, Zero-Teleport.
   - 5 Luật Game QA: `NO_AIRBORNE_DOOR_BURST`, `NO_DOOR_FLOOR_CLIP`, `STRICT_MATERIAL_DEBRIS`, `NO_FLOATING_DEBRIS_OR_SPILL`, `DOUBLE_SIDED_CONTAINER_SHELL`.
2. **4 Luật Phổ Quát (`AaaUniversalPhysicsOracle.js`, chạy cả trong `test:aaa` và `v80_chaos_physics_fuzzer.spec.js`):**
   - **`AAA-U1`:** Cấm xuyên khối rắn N×N `> 12 mm` (OBB SAT trên mọi sub-mesh rắn đang hiển thị, chỉ loại trừ vùng khớp cơ khí hợp lệ).
   - **`AAA-U2`:** Cáp chùng đúng mặt phẳng trọng lực (`lateralBulge <= 5% L0`, `midY < chordMidY`, cung `[0.985..1.015]*L0`, `T === 0`).
   - **`AAA-U3`:** Trọng lực nổi sinh & chống Teleport (`jumpPerFrame <= 0.45 m/frame`, không lơ lửng vô cớ).
   - **`AAA-U4`:** Phá hủy cấu trúc thật (vỏ hộp nguyên vùng va chạm phải tách/ẩn, mảnh vỡ ván dài `aspect >= 3.5`, `minY >= -8 mm`).
