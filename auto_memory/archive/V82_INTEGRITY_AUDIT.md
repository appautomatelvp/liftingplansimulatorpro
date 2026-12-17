# SAFELIFT3D v8.2 — BÁO CÁO KIỂM TOÁN TRUNG THỰC & DETERMINISM TRÌNH DUYỆT (PHA 5A)

- **Ngày kiểm toán:** `2026-12-15` · **Nhánh:** `feat/safelift3d-v8-1-physics-truth`
- **Backup mốc tiền v8.2:** `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-184215122026 (test - pre_v82_production_truth_bridge).zip` (`498 MB`)
- **Trạng thái `[LOCK-01..06]` hiện tại:** **`LOCK_DIFF_FILES = 0`** (`./scripts/auto_check.ps1` PASS, 0 lỗi nặng)

---

## 1. Kiểm toán chống sửa ngưỡng (`AaaUniversalPhysicsOracle.js` & `v80_chaos_physics_fuzzer.spec.js`)

### 1.1 `src/debug/AaaUniversalPhysicsOracle.js`
- **Lịch sử `git log --oneline` từ khi tạo file đến `HEAD`:**
  - `85a118a` — `feat(v8.0): emergent single-truth physics, gravity-plane cables, multi-part crate destruction, Chaos Fuzzer & CLAUDE_GEMINI pack`
- **Diff từ `b9a27d7` (Pha 1 v8.1) đến `HEAD`:** **RỖNG (`0` dòng thay đổi)**!
- **Kết luận:** **0% thay đổi ngưỡng** (`AAA-U1 <= 12 mm`, `AAA-U2 [0.985..1.015] & midY < chordMidY`, `AAA-U3 <= 0.45 m/frame & vy < 0`, `AAA-U4 aspect >= 3.5`), **0% danh sách miễn trừ mới**.

### 1.2 `e2e/v80_chaos_physics_fuzzer.spec.js`
- **Lịch sử `git log --oneline` từ khi tạo file đến `HEAD`:**
  1. `85a118a` — Khởi tạo 24-Seed + 12-Seed Holdout Fuzzer (v8.0).
  2. `61e48af` (Pha 2 v8.1) — Chỉ đổi `OUT_ROOT` từ `test-results/v80_chaos_sheets` → `artifacts/v81_chaos_sheets` (1 dòng, chống Playwright tự xóa ảnh).
  3. `6012b7c` (Polish v8.1) — Thêm `window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = true` (dọn sạch trong `finally`) + gọi `rt.api.updateSceneAndTelemetry?.()` ngay trước `wd.sampleNow()`.
  4. **Pha 5A.3 (fix rò rỉ Determinism):** Chuyển bật cờ `deterministicStepMode` sang `page.addInitScript` (chặn `rAF` boot), chờ đồng bộ `_isoGlbLoaded === true`, `transportLoaded === true`, `warmReady === true`, khóa `Math.random` theo `Mulberry32(seed)` và reset `phy.simFrame = 0`.
- **Kết luận:** **0 thay đổi ngưỡng, 0 thay đổi `CARGO_POOL`/`BEAMS`/`ACTIONS`, 0 bỏ/đổi Seed FAIL.**

---

## 2. Minh bạch toàn bộ diff `[LOCK-01]` từ Pha 2 (`git diff b9a27d7..HEAD -- src/core/physics-world/`)
Toàn bộ thay đổi `[LOCK-01]` được Founder phê duyệt mở khóa có kiểm soát ở Pha 2 và **đã khóa cứng lại từ Pha 3** (`LOCK_DIFF_FILES = 0` trong Pha 4, Polish và Chặng 1 v8.2):

| File `[LOCK-01]` | Dòng `+/-` | Lý do kỹ thuật từng hunk |
| :--- | :---: | :--- |
| `src/core/physics-world/RapierBackend.js` | `+26 / -14` | (1) Gọn khai báo `Map` để giữ file `<= 248L`; (2) Thêm `getContactManifolds(bodyA, bodyB)` đọc trực tiếp `world.contactPair` (điểm chạm, pháp tuyến, `depthM`, `impulseNs`, `normalForceN`); (3) Hỗ trợ `collisionGroups` & `solverGroups` trong `addCollider`. |
| `src/core/physics-world/RiggingCompoundColliders.js` | `+4 / -6` | Sửa dòng `192` trong `buildOogPayloadBodySpec`: không cắt ngắn `pL` nhỏ hơn `oog.L` thực hiển thị (đồng bộ 1:1 tránh xuyên vách Flat Rack `189 mm`). |
| `src/core/physics-world/RiggingMultibodyBridge.js` | `+16 / -12` | (1) Thêm `refreshMassProperties()` (`step(0)`) gọi ngay sau `registerDynamicEntity` để `trailer/tractor` có `mass() > 0` tức thì; (2) Nâng cấp `collectBodyContactPairs` đọc `getContactManifolds` thật (bao gồm cả `'floor'`); (3) Sửa lỗi chữ ký 2 tham số ở `createSecondaryHookBody`. |
| **Tổng `[LOCK-01]`** | **3 files (`+40 / -28`)** | **Thuần SI (`0 DOM`, `0 Three.js`). `[LOCK-02..06]` = 0 dòng thay đổi từ đầu dự án.** |

---

## 3. Xác minh Determinism Trình duyệt (2 lượt 24-Seed liên tiếp trên Chromium Intel Arc 1920×1080)

### 3.1 Lần đo đầu trên commit `6012b7c` (phơi bày 3 lỗ rò Determinism → `10/24` seed lệch!)
- **Lỗ rò 1 (`AaaSceneRealityWatchdog.js:206`):** `wrappedAaaRender` vẫn chạy `sampleNow()` theo từng khung `rAF` trong lúc Playwright chụp `page.screenshot()` → số mẫu và `frameIndex` thay đổi ngẫu nhiên theo độ trễ GPU.
- **Lỗ rò 2 (`MainAnimationLoop.js` + boot `rAF`):** `runAnimateFrame` chỉ dừng `stepPhysicsEngine()`, nhưng vẫn chạy `updateSceneAndTelemetry()`, `updateWeatherFx(dt)`, `simClock.getDelta()` trên `rAF` (và boot trước `page.evaluate` đã chạy sẵn số khung `simFrame` ngẫu nhiên).
- **Lỗ rò 3 (`.glb` cold-cache vs warm-cache):** `IsoContainerCargoBuilder.js` chưa gắn cờ `_isoGlbLoaded = true` ở cả nhánh cache & async, và `v80_chaos_physics_fuzzer.spec.js` chỉ dùng `waitForTimeout(320)` + chưa khóa `Math.random()` theo seed → `#2`, `#15`, `#18` lật ngược `PASS ↔ FAIL` giữa Lượt 1 và Lượt 2!

### 3.2 Sau khi vá sạch 3 lỗ rò → Đối chiếu Lượt 1 (`29.05s`) vs Lượt 2 (`28.95s`)
**Kết quả:** **`TOTAL_DIFF_SEEDS = 0/24` (TRÙNG KHỚP 100% TỪNG SEED ĐẾN `0.1 mm`!)**

| Seed | Hàng | Lượt 1 (`DET_RUN_1`) | Lượt 2 (`DET_RUN_2`) | Khớp |
| :---: | :--- | :--- | :--- | :---: |
| `#01` | `42G1` | `FAIL` · U1=6 U2=0 U3=0 U4=0 · `maxPen=245.3mm` | `FAIL` · U1=6 U2=0 U3=0 U4=0 · `maxPen=245.3mm` | ✅ 100% |
| `#02` | `transformer` | `PASS` · U1=0 U2=0 U3=0 U4=0 · `maxPen=0.0mm` | `PASS` · U1=0 U2=0 U3=0 U4=0 · `maxPen=0.0mm` | ✅ 100% |
| `#03` | `22G1` | `FAIL` · U1=70 U2=0 U3=31 U4=0 · `maxPen=108.3mm` | `FAIL` · U1=70 U2=0 U3=31 U4=0 · `maxPen=108.3mm` | ✅ 100% |
| `#04` | `42U1` | `PASS` · U1=0 U2=0 U3=0 U4=0 · `maxPen=0.0mm` | `PASS` · U1=0 U2=0 U3=0 U4=0 · `maxPen=0.0mm` | ✅ 100% |
| `#05` | `42P0` | `FAIL` · U1=4 U2=0 U3=1 U4=0 · `maxPen=297.5mm` | `FAIL` · U1=4 U2=0 U3=1 U4=0 · `maxPen=297.5mm` | ✅ 100% |
| `#06` | `22G1` | `PASS` · 0 | `PASS` · 0 | ✅ 100% |
| `#07` | `45G1` | `PASS` · 0 | `PASS` · 0 | ✅ 100% |
| `#08` | `22T6` | `FAIL` · U1=3 U2=0 U3=3 U4=0 · `maxPen=176.1mm` | `FAIL` · U1=3 U2=0 U3=3 U4=0 · `maxPen=176.1mm` | ✅ 100% |
| `#09` | `pipe` | `FAIL` · U1=0 U2=0 U3=7 U4=0 · `maxPen=0.0mm` | `FAIL` · U1=0 U2=0 U3=7 U4=0 · `maxPen=0.0mm` | ✅ 100% |
| `#10` | `car` | `FAIL` · U1=0 U2=0 U3=2 U4=0 · `maxPen=0.0mm` | `FAIL` · U1=0 U2=0 U3=2 U4=0 · `maxPen=0.0mm` | ✅ 100% |
| `#11` | `42P3` | `PASS` · 0 | `PASS` · 0 | ✅ 100% |
| `#12` | `42G1` | `FAIL` · U1=7 U2=0 U3=0 U4=0 · `maxPen=231.4mm` | `FAIL` · U1=7 U2=0 U3=0 U4=0 · `maxPen=231.4mm` | ✅ 100% |
| `#13` | `pipe` | `FAIL` · U1=0 U2=0 U3=3 U4=0 · `maxPen=0.0mm` | `FAIL` · U1=0 U2=0 U3=3 U4=0 · `maxPen=0.0mm` | ✅ 100% |
| `#14` | `pipe` | `PASS` · 0 | `PASS` · 0 | ✅ 100% |
| `#15` | `42U1` | `PASS` · 0 | `PASS` · 0 | ✅ 100% |
| `#16..#24` | `22T6/42U1/42P3/22G1/42G1` | `PASS` · 0 (9/9 seeds) | `PASS` · 0 (9/9 seeds) | ✅ 100% |

---

## 4. Cập nhật Chặng 3 (Pha 5D.2–5D.3 + Xác minh Determinism `FINAL_V82` vs `FINAL_V82_R2`)
- **Phê duyệt sửa Oracle AAA-U3 Loại B (`src/debug/AaaUniversalPhysicsOracle.js`, `+6 / -3` dòng):**
  - Chỉ bổ sung kiểm tra trạng thái ràng buộc sống (read-only: `liveCargoCables > 0` và `measuredLiftLoadT > 0.1 || liveCargoCables >= 2`) kèm khóa `abnormalUpward = (snap.cargoVelY ?? 0) > 6.0` để vẫn bắt 100% vụ phóng Baumgarte.
  - **0% thay đổi ngưỡng số học** (`12 mm`, `5% L0`, `0.45 m/frame`, `aspect >= 3.5`), **0% miễn trừ theo tên vật thể**.
  - **Mutation Test bắt buộc (`test/physics_truth/l4_oracle_u3_mutation.test.js`, `60L`):** **3/3 PASS** (Mutant 1: 0 cáp sống treo lơ lửng `vy=0` → **BẮT ĐỎ**; Mutant 2: 2 cáp sống phóng Baumgarte `vy=+8.5 m/s` → **BẮT ĐỎ**; Treo tĩnh/con lắc hợp lệ → **PASS**).
- **Đối chiếu Determinism cuối cùng trên code đã đóng băng (`316fd53`):**
  - Lượt 1 `FINAL_V82` (`28.46 s`) vs Lượt 2 `FINAL_V82_R2` (`28.68 s`): **`21/24 PASS` · `TOTAL_DIFF_SEEDS = 0/24`** (trùng khớp 100% từng seed & từng mẫu đo đến `0.1 mm`).
- **Trạng thái `[LOCK-01..06]`:** **`LOCK_DIFF_FILES = 0`** suốt toàn bộ Chặng 1, Chặng 2 và Chặng 3 v8.2.
