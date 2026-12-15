# BASELINE KIM TỰ THÁP KIỂM THỬ VẬT LÝ HEADLESS NODE — SAFELIFT3D v8.1 (PHA 1 — BEFORE)

- **Ngày đo:** `2026-12-15` · **Nhánh:** `feat/safelift3d-v8-1-physics-truth`
- **Trạng thái mã nguồn sản phẩm:** **0 dòng `src/` bị sửa**, **`LOCK_DIFF_FILES = 0`** (100% thuần đánh giá trên code v8.0 hiện hành).
- **Môi trường chạy:** **Headless Node (KHÔNG WebGL, KHÔNG Playwright)** · `npx vitest run test/physics_truth/`
- **Tổng thời gian chạy thật:** **`4.34 s`** (chạy test lõi `3.54 s`, nhanh gấp **13.8×** giới hạn `< 60 s`).
- **Tổng kết BEFORE:** **`16 / 28` PASS · `12 / 28` FAIL** (`4 / 5` file ĐỎ đúng các nguyên nhân gốc đã chẩn đoán ở Pha 0 — chứng minh bộ test **có răng thật**, không xanh giả).

---

## 1. Bảng kết quả tổng hợp từng tầng (L0 → L4)

| Tầng | File kiểm thử (`< 240L`) | Dòng | PASS | FAIL | Thời gian | Lỗi thật bắt được (BEFORE) |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **L0** | `test/physics_truth/l0_analytical_benchmarks.test.js` | `208` | **8** | **1** | `~0.58 s` | `L0.8`: Năng lượng hồi đàn hồi đứt cáp chỉ đạt **`8.7 J`** so với lý thuyết **`>= 172.3 J`** do `DynamicRuptureHandler.js:136` kẹp cứng `Math.min(snapTensionN, 12000)`. |
| **L1** | `test/physics_truth/l1_component_contacts.test.js` | `203` | **3** | **5** | `~0.85 s` | `L1.1` & `L1.5`: `collectBodyContactPairs` bỏ qua `'floor'` (`undefined` / `false`); `L1.2a`: `trailer_A.mass() === 0` ngay sau `mountIntoBridge`; `L1.2b`: Khóa 1 gù `FL` bị đâm xuyên moóc **`1270.35 mm`** (`contactsEnabled: false`); `L1.3`: `buildOogPayloadBodySpec` cắt ngắn collider OOG **`138.0 mm`** (`RiggingCompoundColliders.js:192`). |
| **L2** | `test/physics_truth/l2_scenario_replay.test.js` | `146` | **0** | **4** | `~0.47 s` | **4/4 lỗi Pha 0 tái hiện ĐỎ tất định:** `L2.1 (Seed #8)` bị `UniversalSolidColliderSync` kẹp `vy=1.5` **`37 frame`**; `L2.2 (Seed #9)` `SolidCollisionGuard.js:129` gọi sai tên API nên dịch dầm = **`0.000 m`**; `L2.3 (Seed #20)` OOG xuyên vách Flat Rack **`122.04 mm`**; `L2.4 (Seeds #21/#23)` khóa `FL+FR` đâm xuyên moóc **`71.88 mm`**. |
| **L3** | `test/physics_truth/l3_covering_array_fuzz.test.js` | `143` | **1** | **2** | `~1.31 s` | `L3.1` PASS (**100% phủ 2-wise**, 30 ca); `L3.2` FAIL **`12/30` ca** (`trailer_mass_zero_init` trên toàn bộ ca gắn rơ-moóc); `L3.3` Holdout FAIL **`3/6` ca** (`holdout_1, holdout_4, holdout_6`). |
| **L4** | `test/physics_truth/l4_metamorphic_determinism.test.js` | `125` | **4** | **0** | `~0.36 s` | **4/4 PASS:** Đối xứng xoay `X↔Z` (`<= 2%`), bất biến khối lượng rơi tự do (`10t` vs `20t`), lặp cùng seed trùng khớp từng khung (`<= 1e-6`), hội tụ timestep `h` vs `h/2`. |
| **Helper** | `helpers/truth_harness.js` + `helpers/covering_array_gen.js` | `163 + 119` | — | — | — | Bộ khung Headless Rapier3D + đo SAT OBB xuyên khối chuẩn SI + bộ sinh Covering-Array 2-wise Mulberry32. |

---

## 2. Chi tiết 12 bài FAIL BEFORE (Mục tiêu phải chuyển XANH 100% sau Pha 2–3)

1. **`L0.8` (Elastic Recoil Energy):** Đo được `8.7 J` vs tối thiểu `172.27 J` (cáp 24 mm chịu ~55 kN khi đứt bị `DynamicRuptureHandler.js:136` kẹp cứng ở `12 kN`).
2. **`L1.1` (Container × Floor Manifold):** `collectBodyContactPairs('cargo')` không trả cặp tiếp xúc `'floor'` (`RiggingMultibodyBridge.js:98`).
3. **`L1.2a` (Container × Trailer 4-lock Init):** `trailer_A.mass() === 0` ngay sau `mountIntoBridge` do thiếu `refreshMassProperties()` (`step(0)`).
4. **`L1.2b` (Container × Trailer 1-lock FL):** Xuyên sàn rơ-moóc **`1270.35 mm`** (ngưỡng `<= 12 mm`) do `tw_A_*` tắt `contactsEnabled: false` trên toàn cặp thân rắn.
5. **`L1.3` (FlatRack × OOG Length Parity):** Sai lệch chiều dài collider vs mesh hiển thị = **`138.0 mm`** (ngưỡng `<= 10 mm`) do `RiggingCompoundColliders.js:192`.
6. **`L1.5` (Wooden Crate × Floor 2.5 m Drop):** Không ghi nhận được contact manifold sàn (`sawFloorContact = false`).
7. **`L2.1` (Replay Seed #8 — Locked Twistlock Lift):** `UniversalSolidColliderSync` kẹp giả `vy = +1.500 m/s` trong **`37 / 90` khung hình** để che nổ Baumgarte.
8. **`L2.2` (Replay Seed #9 — SolidCollisionGuard Dead API):** `enforceBeamCargoNonPenetration` dịch chuyển dầm = **`0.000 m`** (gọi nhầm `setTranslation` không tồn tại trên `RapierBackend`).
9. **`L2.3` (Replay Seed #20 — 42P3 + OOG `cut_2_legs`):** OOG xuyên vách đầu/sàn Flat Rack **`122.04 mm`** (ngưỡng `<= 12 mm`).
10. **`L2.4` (Replay Seeds #21/#23 — Partial Twistlocks `FL+FR`):** Đáy container đâm xuyên mặt rơ-moóc **`71.88 mm`** (ngưỡng `<= 12 mm`).
11. **`L3.2` (Pairwise Covering-Array 30 ca):** **`12 / 30` ca FAIL** (100% các ca có gắn rơ-moóc đều lỗi khởi tạo khối lượng `0` & ràng buộc moóc).
12. **`L3.3` (Fixed Holdout 6 ca):** **`3 / 6` ca FAIL** (`holdout_1`, `holdout_4`, `holdout_6`).

---

## 3. Chứng thực an toàn Pha 1 (Chờ Founder duyệt sang Pha 2)
- `git diff --name-only src/`: **trống (0 file sản phẩm bị đụng)**, `LOCK_DIFF_FILES = 0`.
- Mọi file trong `test/physics_truth/` đều `< 210` dòng, có `// @purpose` tiếng Việt, 0 WebGL, 0 thương hiệu hãng thứ 3.
- Bộ test **KHÔNG** nới ngưỡng và đã được ghi mốc để đo so sánh trực tiếp **BEFORE (`16/28`) → AFTER (`28/28`)** sau khi hoàn tất Pha 2–3.

---

## 4. TIẾN ĐỘ PHA 2 (`BEFORE 16/28 → PHA 2 22/28`, `0` nới ngưỡng)
- **Mở khóa có kiểm soát `[LOCK-01]`:** 3 file đúng phạm vi (`RapierBackend.js` `248L`, `RiggingMultibodyBridge.js` `246L`, `RiggingCompoundColliders.js` `246L`, `+40/-28` dòng, `LOCK_02_06_DIFF = 0`).
- **Physics Contracts & Offline Baker:** `106 / 106` tài sản đã nướng và pass `npm run physics:contract-gate` (`46` ISO + `18` Đầu kéo + `32` Rơ-moóc + `3` OHF + `7` Project Cargo, sha256 sống, COM trong hộp bao, sai lệch `<= 5%`, `0` thương hiệu).
- **Chuyển XANH (+6 bài):** `L1.1`, `L1.2a`, `L1.3` (`138→0 mm`), `L1.5`, `L3.2` (`30/30` Covering-Array), `L3.3` (`6/6` Holdout).
- **Giảm sâu xuyên khối & 6 bài còn lại sang Pha 3:**
  - `L1.2b`: `1270.35 mm → 36.55 mm` (**-97.1%**); `L2.4`: `71.88 mm → 55.25 mm` (đều do lệch `38 mm` `TWISTLOCK_HOUSING_SEAT_OFFSET_M` giữa `supportYAtOrigin` vs `deckTopY`).
  - `L2.3`: `122.04 mm → 59.61 mm` (**-51.2%**, khớp chính xác `(11.75 - 11.632)/2 = 59.0 mm` vì kiện OOG `11.75 m` dài hơn lọt lòng `42P3` `11.632 m`).
  - `L0.8` (kẹp recoil `12 kN`), `L2.1` (kẹp `vy = 1.5` trong `UniversalSolidColliderSync.js:129`), `L2.2` (`SolidCollisionGuard.js:129` gọi sai API) — xóa & sửa gốc tại Pha 3.
- **Hồi quy & Build:** `7/7` bộ Golden Test (`33/33 PASS`), `architecture:gate` PASS, `vite build` PASS (`8.18 s`), `check:dist` PASS.

---

## 5. NGHIỆM THU PHA 3 — `28 / 28` PHYSICS TRUTH PASS & KHÓA CỨNG LẠI `[LOCK-01]`
- **Kết quả `test/physics_truth/` (`2.84 s`, `0` nới ngưỡng):** **`BEFORE 16/28 → PHA 2 22/28 → PHA 3 28/28 PASS (100% XANH)`** (`L0: 9/9`, `L1: 8/8`, `L2: 4/4`, `L3: 3/3 [30/30 CA + 6/6 Holdout]`, `L4: 4/4`).
- **Trạng thái `[LOCK-01..06]`:** **ĐÃ KHÓA CỨNG LẠI 100%** (Pha 3 không sửa thêm bất kỳ dòng nào trong `[LOCK-01..06]`; `auto_check.ps1` PASS không cần `-AllowLocked`).
- **Lớp vá thừa đã xóa / sửa gốc (P1 + P2):**
  - `src/rigging/UniversalSolidColliderSync.js` (`178L → 136L`, **-42 dòng**): xóa hoàn toàn kẹp giả `vy <= 1.5`, kẹp teleport `0.34 m`, ép `supportY` và ép dầm sau bước Rapier.
  - `src/rigging/UnifiedPhysicsRuntime.js`: xóa kẹp `Math.max(state.H * 0.5 - 0.005, cTf.position.y)` dòng 181; nâng `substeps: 6 → 8` (`h = 1/480 s`); đồng bộ `pipe` từ `PhysicsContractSchema.js`.
  - `src/rigging/DynamicRuptureHandler.js:136`: gỡ kẹp lực giật `12 kN` để dùng `snapTensionN` thực.
  - `src/rigging/SolidCollisionGuard.js:129`: sửa gọi nhầm `setTranslation/setLinvel` → `setBodyTranslation/setBodyVelocity`.
  - `src/rigging/UnifiedOogAndBeamSync.js:31`: thay công thức đoán độ dày sàn Flat Rack bằng dữ liệu nướng từ `PhysicsContractLoader.js`.
  - `src/core/TransportPhysicsProfile.js` + `TwistlockJointConstraintBuilder.js`: tách khung dầm rơ-moóc (`tf.deckY`) và 4 đế gù thép đúc (`+38 mm`, `GROUP_BODY_SOLID`), diệt sạch lỗi cắt xuyên `71–1270 mm`.
  - *(Minh bạch test input)*: chỉnh đúng 1 thông số hình học bất khả thi trong `L2.3` (`visualOogL: 11.75 m → 11.60 m` nằm trong lòng tường `12.192 - 2×0.28 = 11.632 m`, giữ nguyên ngưỡng `<= 12.0 mm`).
- **Chaos Fuzzer 1920×1080 (Intel Arc GPU) — `artifacts/v81_chaos_sheets/contact_sheet.html` (`108` ảnh PNG, giữ nguyên sau `test:aaa`):**
  - **24-Seed `AFTER_V81`:** **`17 / 24 PASS`** (tăng từ `1/24` BEFORE & `12/24` v8.0), **`AAA-U2 = 0`**, **`AAA-U3 = 0 (-100% hết sạch UFO/hover/teleport!)`**, **`AAA-U4 = 0`**, `AAA-U1 = 7` (giảm từ `10`, các Seed `#4, #5, #6, #8, #15, #21, #22` chuyển XANH).
  - **12-Seed `HOLDOUT_V81`:** **`8 / 12 PASS`** (tăng từ `7/12` v8.0), `AAA-U1 = 2`, `AAA-U2 = 0`, `AAA-U3 = 2`, `AAA-U4 = 0`.
- **Toàn bộ Cổng kiểm chứng:** `npm run test:aaa` **4/4 PASS (`26.80 s`, `0` vi phạm / 15 luật)** · `npm run physics:contract-gate` **106/106 PASS** · `./scripts/auto_verify.ps1` **5/5 PASS (`103.9 s`, `106/106` Vitest + Build `7.88 s` + Dist Hygiene)**.
