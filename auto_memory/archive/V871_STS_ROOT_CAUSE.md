# SAFELIFT3D v8.7.1 — PHA A: BÁO CÁO TÁI HIỆN CÓ SỐ LIỆU & PHÂN TÍCH NGUYÊN NHÂN GỐC LỖI DEMO STS DIRECT

- **Ngày đo:** 2026-12-15 · **Nhánh:** `feat/safelift3d-v8-6-beat-synced-cinema-demo` @ `1445d29`
- **Trạng thái mã nguồn:** **0 dòng chỉnh sửa trong `src/`** (`git diff src/` = rỗng, `LOCK_DIFF = 0`). Đã tạo backup an toàn tại `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-234515122026 (test - v8-7-1-sts-root-cause-phase-a).zip`.
- **Cấu hình tái hiện (100% cố định, không dùng `rAF`):**
  - Môi trường: Chromium Headless (`1920×1080`), `window.__SAFELIFT_DETERMINISTIC_STEP_MODE__ = true`, đồng hồ ảo tiến đúng `dt = 1/60 s` mỗi khung, PRNG cố định `seed = 101`.
  - Kịch bản: Container `42G1` (`40ft Dry`, `24 t`) + Ngáng **STS Container Spreader (`stsAttachMode = 'direct'`)** + `trailer_to_trailer` (`SKELETON_40FT_STRAIGHT` Xe A → Xe B).
  - Độ dài đo: Đủ **9,892 khung hình (`164.87 s`)** xuyên suốt **8 Hồi** (ghi đủ vị trí/vận tốc/gia tốc Móc–Ngáng–Container, tỷ số `len/L0` từng sợi cáp `upper_0..3` & `leg_0..3`, danh sách joint sống, và **stack-trace mọi nguồn ghi transform** lên `phy.beams[0].x` & `b0.group.position` ở từng khung).

---

## 1. BẢNG KHUNG VI PHẠM ĐẦU TIÊN & CÁC MỐC NỔ LỚN NHẤT (BASELINE)

| Tiêu chí vi phạm | Hồi | Hành động Cue / SOP đang chạy | Khung (`f`) | Thời gian (`s`) | Giá trị đo được | Ngưỡng | Nguồn ghi transform lên ngáng ở đúng khung đó |
| :--- | :---: | :--- | :---: | :---: | :--- | :---: | :--- |
| **(a1) Tốc độ ngáng `v > 4 m/s` (ĐẦU TIÊN)** | **Hồi 2** | `demoStsDockContainer` / `APPROACH_WITH_FLIPPERS_DOWN` (`sts_dock_approach`) | **`989`** | `16.483 s` | **`90.37 m/s`** (`ΔY = +1,506.2 mm`, `ΔX = 90 mm`, `ΔZ = 60 mm` trong 1 khung!) | `<= 4 m/s` | `DemoStsAndParabolicRunner.js:176` (`b0.x`) **ĐẤU TRỰC TIẾP** `StsUnifiedPhysicsAdapter.js:52` (`enforceStsRoofContainment` giật trả X/Z về `0`) + `clampBeamAboveCargoRoof` |
| **(a2) Gia tốc ngáng `a > 8 m/s²` (ĐẦU TIÊN)** | **Hồi 2** | `demoStsDockContainer` / `APPROACH_WITH_FLIPPERS_DOWN` (`sts_dock_approach`) | **`989`** (đỉnh Hồi 2: `990`) | `16.483 s` (`16.500 s`) | **`5,422.19 m/s²`** (khung `990`: **`5,521.43 m/s²`**) | `<= 8 m/s²` | `DemoStsAndParabolicRunner.js:176` + `StsUnifiedPhysicsAdapter.js:52/53` + `clampBeamAboveCargoRoof` |
| **(b1) Cáp `leg` giãn `> 1.012×L0` (ĐẦU TIÊN)** | **Hồi 1** | `cinemaReveal` / `ESTABLISH_QUAY` (`idle`) | **`2`** | `0.033 s` | **`2.000× L0`** (`leg_0`: `L0 = 0.060 m`, `chord = 0.120 m`) | `<= 1.012×` | Lệch hình học khởi tạo (`L0 = 0.06 m` so với khoảng cách thật giữa chốt dầm & lỗ góc container = `0.12 m`) |
| **(b2) Cáp `leg` nổ cực đại** | **Hồi 2** | `demoStsDockContainer` / `APPROACH_WITH_FLIPPERS_DOWN` (`sts_dock_approach`) | **`989`** | `16.483 s` | **`27.1027× L0`** (`leg_0`: `L0 = 0.060 m`, `chord = 1.626 m`) | `<= 1.012×` | Ngáng nhảy vọt lên `+1.506 m` khi mở gù (`stsLocked=false`), nhưng 4 liên kết `leg_0..3` có `L0 = 0.06 m` không được ngắt |
| **(b3) Cáp `upper` giãn `> 1.012×L0` (NỔ LỚN HỒI 4→6)** | **Hồi 4 → 6** | `demoEccentricCogTilt` (`f=3761, 4603`) → `transportMoveToSafeOpenPad` (`f=6731`) | **`3761` → `4603` → `7175`** | `62.68 s` → `76.72 s` → `119.58 s` | **`20.5449× L0`** (`f=4603`, `ch = 21.324 m / L0 = 1.038 m`) → đỉnh **`24.2481× L0`** (`ch ≈ 25.17 m`, móc cách ngáng **`13.044 m`** ngang!) | `<= 1.012×` | `DemoStsAndParabolicRunner.js:215` gọi `applyStsAttachMode('cable')` giữa trời → `DemoSmoothTransitions.js:114` (`autoPositionHookForLift`) bắn `hook.y = 16.34 m → 27.387 m` → đổi ngược về `direct` tại `f=4603` bỏ rơi ngáng đóng băng tại `y = 5.032 m`! |
| **Đỉnh nổ toàn bài (Mach 1.02!)** | **Hồi 7** | `safeRecoveryLift` / `TARGET_APPROACH_MICRO_SEAT` | **`8118`** | `135.300 s` | **`v = 349.419 m/s`**, **`a = 20,965.14 m/s²`** | `<= 4 m/s`, `<= 8 m/s²` | `FullResetHealHelper.js:120` (`ΔZ = 5,804.3 mm`) + `StsSpreaderSeating.js:114` (`ΔY = 428.5 mm`) + `BeamSolidDepenetration.js:101` dịch chuyển tức thời 1 khung |

---

## 2. THỐNG KÊ TỪNG HỒI (BASELINE — 9,892 KHUNG, `dt = 1/60 s`, `seed = 101`)

| Hồi | Số khung | Khung `v > 4` | Khung `a > 8` | Khung `upper > 1.012` | Khung `leg > 1.012` | Đỉnh `v` (`m/s`) | Đỉnh `a` (`m/s²`) | Đỉnh `upper/L0` | Đỉnh `leg/L0` | Số nguồn ghi đồng thời/khung | Trạng thái vật lý thực tế |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | 989 | 0 | 0 | 0 | 987 | `0.000` | `0.00` | `1.000×` | `2.000×` | 2 | Đậu yên, nhưng `leg_0..3` bị `L0=0.06` vs `chord=0.12` |
| **2** | 1,188 | **1** | **11** | 207 | 1,188 | **`90.370`** | **`5,521.43`** | `1.067×` | **`27.103×`** | **4** | `f=989` nhảy vọt `+1.506 m`; `DemoRunner:176` giằng co với `enforceStsRoofContainment:52` & `BeamSolidDepenetration:101` |
| **3** | 1,584 | 0 | **48** | 656 | 1,584 | `1.340` | **`22.65`** | `1.162×` | `2.033×` | 3 | `f=2177` nhảy sang Rapier (`twistlock_locked_lift`); `UnifiedOogAndBeamSync:193` giằng co `enforceStsRoofContainment:52/60` gây rung `48` khung |
| **4** | 1,386 | **2** | **6** | **1,386** | 544 | **`117.078`** | **`7,024.69`** | **`20.545×`** | `2.979×` | **4** | `f=3761` hot-swap `direct→cable` (`hook.y → 16.34 m`, `v=76.7 m/s`); `f=4603` đổi ngược `cable→direct` (`hook.y = 27.39 m`, `spr.y = 5.03 m`, `v=117.1 m/s`, `upper = 21.32 m`!) |
| **5** | 1,585 | 0 | 0 | **1,585** | 1,585 | `0.000` | `0.00` | **`20.545×`** | `2.979×` | 0 | Ngáng bị khóa cứng (`poseLock=true`, `stsLocked=false`), móc treo tận trời cao `y=27.39 m`, 4 dây phóng dài `21.32 m` |
| **6** | 1,386 | 0 | 0 | **1,386** | 1,386 | `0.000` | `0.00` | **`24.248×`** | `2.979×` | 0 | Móc chạy ngang sang bãi trống (`ΔXZ = 13.044 m`) trong khi ngáng đóng băng ở Xe B → **4 dây phóng chéo `25.17 m` ngang trời**! |
| **7** | 1,089 | **1** | **2** | 1,089 | 1,089 | **`349.419`** | **`20,965.14`** | `1.042×` | `2.901×` | **4** | `f=8118` `safeRecoveryLift` teleport ngáng `5.804 m` trong 1 khung |
| **8** | 685 | 0 | **1** | 684 | 685 | `3.244` | **`194.63`** | `1.042×` | `2.901×` | **4** | `f=9891` `StsSpreaderSeating` ↔ `BeamSolidDepenetration` ↔ `enforceStsRoofContainment` giằng `54.1 mm` |
| **TỔNG** | **9,892** | **4** | **68** | **6,993** | **9,048** | **`349.419`** | **`20,965.14`** | **`24.248×`** | **`27.103×`** | **11 nguồn** | **Tái hiện 100% đúng hiện tượng Founder báo cáo!** |

---

## 3. KIỂM KÊ 11 NGUỒN GHI TRANSFORM LÊN NGÁNG STS (BASELINE)

Tổng số lần các module khác nhau trực tiếp ghi đè `phy.beams[0].x` và `b0.group.position` trong 1 lần chạy Demo STS Direct:

| # | Tệp & dòng gọi (`src/...`) | Số lần ghi (`Δ > 0.01 mm`) | Vai trò / Xung đột |
| :-: | :--- | :---: | :--- |
| 1 | `sim/physics/beams/CableEndComplianceAndBeamGeo.js:54` | `306,864` | Solver XPBD cáp (chạy khi bị ép đổi sang `cable` ở Hồi 4) |
| 2 | `sim/physics/beams/CargoContactsAndBridleBalance.js:32 (shoveBody)` | `49,993` | Đẩy tách thân dầm (gây cú giật `Δ = 280 mm/khung` ở `f=3761, 4603`) |
| 3 | `sim/physics/beams/XpbdSubstepIntegrator.js:81` | `24,469` | Tích phân XPBD dầm khi chuyển mode `cable` |
| 4 | `sim/physics/beams/BeamSolidDepenetration.js:101` | `8,885` | Đẩy dầm ra khỏi vỏ hàng (`Δ = 25 mm`), xung đột trực tiếp với `StsSpreaderSeating` |
| 5 | `rigging/UnifiedOogAndBeamSync.js:193, 195` | `7,060` | Đồng bộ Rapier3D → `b0.x`/`b0.group.pos` ở Hồi 3 (`auth=rapier`) |
| 6 | **`rigging/StsUnifiedPhysicsAdapter.js:52, 53, 60, 65` (`enforceStsRoofContainment`)** | **`9,556`** | **NGUỒN GHI ĐÈ THỨ HAI CHỦ CHỐT:** Dòng 52 ép `b.x.x = cargoPos.x; b.x.z = cargoPos.z` **trước khi kiểm tra `if (!twistlocksLocked)`**, nên giằng co với `DemoStsAndParabolicRunner:176` ở Hồi 2 VÀ giằng co `2.0 mm/khung` với `UnifiedOogAndBeamSync` ở Hồi 3! |
| 7 | `clampBeamAboveCargoRoof` (`virtual:lifting-sim:9390, 9396`) | `3,677` | Kẹp đáy dầm trên nóc hàng, đấu với `StsSpreaderSeating` |
| 8 | `sim/physics/beams/BeamRestAndVisuals.js:73` | `1,830` | Copy `b.x → b.group.position` |
| 9 | **`ui/demo/DemoStsAndParabolicRunner.js:176`** | **`652`** | **NGUỒN GHI ĐÈ THỨ HAI CHỦ CHỐT:** Ghi thẳng `b0.x.x/y/z` bỏ qua solver, nhảy vọt `+1.506 m` tại `f=989` |
| 10 | `sim/physics/beams/StsSpreaderSeating.js:114, 234` | `8` | Đặt khít ngáng khi reset/poseLock (`Δ = 54.1–428.5 mm`) |
| 11 | `sim/session/modules/FullResetHealHelper.js:120` | `2` | Teleport `ΔZ = 5,804.3 mm` tại `f=8118` (`safeRecoveryLift`) |

---

## 4. KẾT QUẢ 4 PHÉP THỬ ABLATION CÓ KIỂM SOÁT (CÙNG `seed = 101`, `dt = 1/60 s`, 0 SỬA `src/`)

Mỗi lượt chạy chỉ tắt **đúng 1 yếu tố** trong trình duyệt kiểm thử qua route intercept / runtime stub:

| Lượt đo | Yếu tố bị tắt | `v > 4` (khung) | `a > 8` (khung) | Khung nổ đầu `v > 4` | Đỉnh `v` (`m/s`) | Đỉnh `a` (`m/s²`) | Đỉnh `upper/L0` | Đỉnh `leg/L0` | Max `ΔXZ` Hook↔Ngáng (`m`) | Kết luận nhân quả |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Baseline** | Không tắt gì (code v8.7 hiện tại) | `4` | `68` | **`f=989`** (`90.37 m/s`) | `349.419` | `20,965.14` | `24.248×` | `27.103×` | `13.044` | Tái hiện đầy đủ mọi lỗi |
| **Ablation (i)** | Tắt cập nhật XPBD xen kẽ (`draw_update.js` demo stagger + `xpbdIters=14`) | `4` *(0 đổi)* | `68` *(0 đổi)* | `f=989` (`90.37 m/s`) | `349.419` | `20,965.14` | `24.248×` | `27.103×` | `13.044` | **LOẠI TRỪ:** XPBD stagger không phải nguyên nhân gây bay ngáng/phóng dây ở STS Direct (`0%` thay đổi số liệu) |
| **Ablation (ii)** | Tắt Pre-Roll (`lead = 0` ở `PortSopChoreographyCompiler` & `DemoDirector`) | `4` *(0 đổi)* | `68` *(0 đổi)* | `f=989` (`90.37 m/s`) | `349.419` | `20,965.14` | `24.248×` | `27.103×` | `13.044` | **LOẠI TRỪ:** Pre-Roll không gây ra lỗi (`DemoDirector.js:204` đang truyền `traitRunner.step(dt, NaN)` nên `preRollTriggerSec` thậm chí không được dùng để kích hoạt pha!) |
| **Ablation (iii)** | Tắt `stepFleetSuspensions` khi nâng | `4` *(0 đổi)* | `68` *(0 đổi)* | `f=989` (`90.37 m/s`) | `349.419` | `20,965.14` | `24.248×` | `27.103×` | `13.044` | **LOẠI TRỪ:** Nhún phuộc rơ-moóc không phải nguyên nhân (`0%` thay đổi) |
| **Ablation (iv-a)** | Chỉ tắt nguồn ghi thứ hai `enforceStsRoofContainment` | `4` | `75` | `f=989` (`87.37 m/s`) | `349.419` | `20,965.14` | `24.248×` | `27.163×` | `13.044` | Xóa sạch giằng co X/Z `90 mm` tại `f=989`, nhưng **`DemoRunner:176` vẫn tự nhảy `+1.452 m`**, và `StsSpreaderSeating` lộ ra `867` lần ghi |
| **Ablation (iv-b)** | Tắt nhóm ghi thứ hai lên ngáng (`DemoStsAndParabolicRunner:176` + `enforceStsRoofContainment` + hot-swap `applyStsAttachMode('cable')`) | **`2`** *(-50%)* | **`62`** | **XÓA SẠCH `f=989`!** Chuyển sang `f=3761` (`33.5 m/s`) | `359.183` *(ở `f=8118` reset)* | `21,550.96` *(ở `f=8118`)* | `24.378×` *(vẫn do `autoPositionHookForLift`)* | **`19.112×`** *(-30%)* | `13.088` | **KHẲNG ĐỊNH ĐÚNG NGUYÊN NHÂN GỐC:** Triệt tiêu hoàn toàn vụ nổ Hồi 2 (`f=989`, `90.37 m/s` → `0`) và vụ đổi mode `f=4603` (`117.1 m/s` → `0`); đồng thời phơi bày nốt thủ phạm thứ 2 ở `f=3761` (`demoEccentricCogTilt` vẫn gọi `startHoistSCurve('trialLift')` → `autoPositionHookForLift` bắn `hook.y` lên `27.39 m`) và `f=8118` (`safeRecoveryLift` gọi `resetToInitialPreLiftState` teleport 5.8 m)! |

---

## 5. TỔNG HỢP 6 NGUYÊN NHÂN GỐC (TẠI SAO CHỈ STS DIRECT BỊ, CÁP/XÍCH THƯỜNG KHÔNG BỊ)

1. **Kịch bản mù trạng thái + 2 dòng thời gian đánh nhau:** `DemoDirector.js:204` chạy `DemoTransportTimeline.js` theo mốc thời gian cứng (`tNorm`), trong khi `traitRunner.step(dt, NaN)` không điều phối pha. Vì mở gù rơ-moóc `TrailerTwistlockVisuals.js:202` tự chạy animation bằng `rAF` riêng thay vì fixed-step, đến khung `2177` (Hồi 3) khóa gù chưa hoàn tất `UNLOCKED` → kích hoạt giả `twistlock_locked_lift` bàn giao sang Rapier3D (`auth: legacy → rapier`).
2. **Teleport ngáng `+1.506 m` trong 1 khung ở Hồi 2 (`DemoStsAndParabolicRunner.js:176`) + Đấu ghi đè với `StsUnifiedPhysicsAdapter.js:52`:**
   - Hồi 1 ngáng đang ngồi sát nóc (`y = 4.545 m`), sang Hồi 2 `startStsSpreaderDock` đặt thẳng `heightAboveRoofM = +1.506 m` ngay tại `u = 0` → nhảy `90.37 m/s`, `5,422 m/s²`.
   - `enforceStsRoofContainment` (`StsUnifiedPhysicsAdapter.js:52`) ép `b.x.x = cargoPos.x; b.x.z = cargoPos.z` **trước** nhánh `if (!twistlocksLocked)`, nên triệt tiêu toàn bộ bước micro-jog X/Z của Hồi 2 và giằng co với `UnifiedOogAndBeamSync` ở Hồi 3 (`48` khung rung `a > 8 m/s²`).
3. **Thủ phạm gây "ngáng bay loạn & dây phóng 21–25 m ngang trời" ở Hồi 4–6 (`demoEccentricCogTilt` — `f=3761` & `f=4603`):**
   - `DemoStsAndParabolicRunner.js:210-217` (`syncStsForEccentricCogTilt`) **tự ý đổi `stsAttachMode` từ `'direct'` sang `'cable'` giữa không trung**, đồng thời `DemoTransportActions.js:168` gọi `startHoistSCurve('trialLift')` → `window.autoPositionHookForLift()` (dòng 114 `DemoSmoothTransitions.js`) bắn `hookPos.y` lên **`16.341 m` → `27.387 m`**.
   - Khi Hồi 4 kết thúc (`f=4603`), nó đổi ngược `'cable' → 'direct'` nhưng **không hủy `hoistJob`, không hạ `hookPos.y`**, và để lại `poseLock = true, stsTwistlocksLocked = false`.
   - Sang Hồi 5 & Hồi 6 (`transportMoveToSafeOpenPad`), `hook` chạy ngang sang bãi trống (`ΔXZ = 13.044 m`) trong khi ngáng đứng chết tại Xe B → **4 dây cáp trên bị kéo văng dài `21.32–25.17 m` (`20.5× → 24.25× L0`)**.
   - **Cáp/xích thường hoàn toàn không có nhánh `syncStsForEccentricCogTilt` / `demoStsDockContainer` / `enforceStsRoofContainment` nên không dính 3 vụ nổ này.**
4. **Hồi 3 nhả ngáng nhưng không gỡ khớp cố định & Hồi 7 teleport `349.4 m/s`:**
   - Hồi 3 `demoStsReleaseSpreader` (`f=3514`) đặt `stsTwistlocksLocked = false` nhưng khi đang ở `auth=rapier`, `joint_sts_twistlock` không được tháo trước khi nâng.
   - Hồi 7 `safeRecoveryLift` (`f=8118`) gọi thẳng `resetToInitialPreLiftState()` teleport ngáng `5.804 m` trong `1/60 s` (`349.4 m/s`, `20,965 m/s²`).
5. **Xung đột `StsSpreaderSeating` (`+54.1 mm`) ↔ `BeamSolidDepenetration` (`+25 mm`) ↔ `clampBeamAboveCargoRoof` (`+48.2 mm`):** 3 hàm dùng 3 mốc cao độ đáy ngáng khác nhau nên mỗi lần `poseLock` hoặc khóa gù lại giật `54.1 mm` (`a = 194.63 m/s²`).
6. **4 sợi `leg_0..3` ảo của STS Direct bị cài `L0 = 0.060 m` trong khi khoảng cách thật giữa hai điểm neo là `0.120 m` (`2.00× L0` ngay từ khung `2`)**, và vẫn giữ `L0 = 0.060 m` khi ngáng mở gù nhấc trống lên `+1.5 m` → báo kéo giãn `27.10× L0`.

---

## 6. ĐỀ XUẤT KẾ HOẠCH PHA B & PHA C (CHỜ FOUNDER DUYỆT TRƯỚC KHI SỬA CODE)

### Pha B — Sửa kịch bản STS theo Máy trạng thái có điều kiện (Guard-Driven State Machine) & Một quyền ghi Transform duy nhất
1. **Tạo Máy trạng thái STS có điều kiện (`src/core/demo/StsDemoStateMachine.js`, thuần SI `< 220L`)** + bộ chạy cầu nối (`src/ui/demo/choreography/StsDemoStateRunner.js`, `< 220L`):
   - Trình tự cứng có Guard kiểm chứng trước khi sang trạng thái kế:
     `APPROACH (từ độ cao hiện tại không nhảy cóc, flippers 0°) → LAND (sai số chốt <= 3 mm, tiếp xúc nóc) → LOCK (0° → 90°, xác nhận 4/4) → UNLOCK_SOURCE_TRAILER (xác nhận 4/4 UNLOCKED bằng fixed-step!) → CHECK_LIFT (+0.40 m, giữ phanh) → LIFT thẳng đứng → TRAVERSE ngang (giới hạn gia tốc <= 2.2 m/s² & jerk) → LOWER thẳng đứng → SEAT trên Moóc B/bãi (<= 3 mm) → LOCK_TARGET_TRAILER (4/4) → UNLOCK_SPREADER (90° → 0°, xác nhận 4/4) → RAISE ngáng trống (+2.0 m) → STOW flippers (180°)`.
   - Không đạt Guard thì **giữ nguyên trạng thái và thử lại ở nhịp kế** (tuyệt đối không teleport, không cưỡng ép pose). Pre-Roll chỉ được phép khởi chạy di chuyển sớm hơn, **cấm** kích hoạt lock/unlock sớm.
2. **Diệt tận gốc 4 lỗi kịch bản cũ cho STS & 1 nguồn ghi Transform duy nhất:**
   - **Một quyền ghi transform duy nhất cho ngáng STS:** Bỏ hoàn toàn việc ghi trực tiếp `b0.x` trong `DemoStsAndParabolicRunner.js:176`; chỉ điều khiển `hookTarget` (có giới hạn vận tốc/gia tốc/jerk) để bộ solver duy nhất (`enforceStsSpreaderAsHeadblock` + `enforceStsDirectTwistlockCouple`) tính `b0.x`; sửa `StsUnifiedPhysicsAdapter.js:52` không ép `b.x.x/z = cargoPos.x/z` khi `stsTwistlocksLocked === false` và không đánh nhau `2 mm/khung` với `UnifiedOogAndBeamSync` khi `auth === 'rapier'`.
   - **Xóa lỗi Hồi 4:** CẤM `syncStsForEccentricCogTilt` đổi `stsAttachMode` từ `'direct' → 'cable'` và cấm gọi `autoPositionHookForLift` nhảy cóc `hookPos.y`; khi lệch tâm CoG trên STS Direct, giữ nguyên `'direct'` để ngáng nghiêng tự nhiên trên dây treo headblock.
   - **Sửa lỗi Hồi 6 cho STS:** Dùng sự cố đúng họ STS (kẹt 1 chốt gù / lệch tải tời — phục hồi mượt bằng quy trình hạ–mở–nâng, **không** cắt cáp `cutDynamicCable` và **không** teleport `resetToInitialPreLiftState` ở Hồi 7!).
   - **Sửa lỗi Hồi 3 quỹ đạo & Hồi 7/8:** Thay parabol tự do trên STS Direct bằng quỹ đạo cầu bờ thật (`LIFT đứng → TRAVERSE ngang → LOWER đứng`); Hồi 7/8 bắt buộc `UNLOCK` 4/4 trước khi `RAISE`; chuẩn hóa `L0` của liên kết STS Direct (`leg` không báo giãn giả khi mở gù, `upper` bám đúng khoảng hở headblock).
   - **Đồng bộ mở/khóa gù moóc theo fixed-step:** Đảm bảo `TrailerTwistlockVisuals` tiến góc chốt theo bước vật lý `dt = 1/60 s` (không phụ thuộc riêng `rAF`), diệt lỗi `twistlock_locked_lift` giả tại Hồi 3.

### Pha C — Cổng kiểm định `DEMO-P1..P5` & Pairwise + Mutation Test (KHÔNG sửa ngưỡng Oracle/Fuzzer cũ)
- Tạo module luật Demo mới (`src/debug/AaaDemoPhysicsRules.js`, `< 220L`) kiểm từng khung hình cố định `1/60 s` (không lấy mẫu thưa):
  - `DEMO-P1`: Sai số bám ngang/đứng giữa ngáng và mốc thiết kế móc.
  - `DEMO-P2`: Khi đã khóa (`stsTwistlocksLocked`), độ lệch vị trí/góc tương đối giữa Container và Ngáng `<= 5 mm`.
  - `DEMO-P3`: Giới hạn động học (`v <= 4 m/s`, `a <= 3 m/s²` khi vận hành bình thường; chỉ cho phép xung gia tốc ở đúng khung sự cố chủ đích).
  - `DEMO-P4`: Mọi sợi cáp căng `len <= 1.012 * L0`, cáp chùng `T = 0 N`.
  - `DEMO-P5`: Trình tự an toàn (cấm nâng ngáng trống khi gù còn khóa trên moóc bị ghìm; cấm khóa gù khi ngáng chưa ngồi khít `<= 3 mm`).
- Viết bộ E2E Pairwise (`6 loại ngáng × họ hàng × bối cảnh × sự cố Hồi 6`, đủ `STS_Direct` / `STS_Cable` / `OHF` × đủ họ container × trailer/ground/tipper) + **Mutation Test đỏ → xanh cho từng luật `DEMO-P1..P5`**.

---
> **TRẠNG THÁI PHA A:** HOÀN TẤT 100% — DỪNG CHỜ FOUNDER DUYỆT ĐỂ CHUYỂN SANG PHA B.


---

# PHA A.2 — BỔ SUNG BẰNG CHỨNG ĐỘC LẬP, TRUY VẾT CÔNG THỨC DATUM & KIỂM CHỨNG `rAF` THỜI GIAN THỰC

- **Trạng thái mã nguồn:** Vẫn **0 dòng sửa trong `src/`** (`git diff src/` = rỗng, `LOCK_DIFF = 0`).
- **Phát hiện bước ngoặt từ Pha A.2:** Nhờ tách Ablation đơn biến và chạy kiểm chứng `rAF` thời gian thực, Pha A.2 đã **bác bỏ giả thuyết cũ** (cho rằng `27.387 m` do `autoPositionHookForLift`/`hoistJob`) và **bắt sống thủ phạm số 1 thực sự ngoài đời thực (rAF)**: **`BeamSolidDepenetration.js:193-210` + `CableEndComplianceAndBeamGeo.js:125`** bắn thẳng `hookPos.y` thêm **`+22.192 m` trong đúng 1 khung hình** ngay khi mở `poseLock` ở Hồi 3 (`4.765 m → 26.967 m` ở `rAF` thật; `5.194 m → 27.387 m` ở khung `4604`).

---

## A.2.1 — TÁCH ABLATION ĐƠN BIẾN (MỖI LƯỢT TẮT ĐÚNG 1 THỨ, `seed = 101`, `dt = 1/60 s`)

| Lượt đo | Yếu tố bị tắt duy nhất | Khung nổ đầu (`v > 4` / `a > 8`) | Số khung `v > 4` / `a > 8` | Đỉnh `v` (`m/s`) | Đỉnh `a` (`m/s²`) | Đỉnh `upper/L0` | Đỉnh `leg/L0` | Phân loại nhân quả |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Baseline** | Không tắt gì | `f=989` (`90.37 m/s`, `5,422 m/s²`) | `4` / `68` | `349.42` | `20,965.1` | `24.248×` | `27.103×` | — |
| **(a) `a2_a_b0x`** | Chỉ tắt ghi trực tiếp `b0.x` tại `DemoStsAndParabolicRunner.js:176` | `v>4`: **xóa `f=989`** → còn `f=3761` (`76.70 m/s`); `a>8`: `f=989` giảm từ `5,422` → `194.6 m/s²` | `3` / `56` | `349.42` | `20,965.1` | `24.248×` | **`2.979×`** *(giảm từ `27.10×`!)* | **NGUYÊN NHÂN ĐỘC LẬP** của vụ nổ Hồi 2 (`f=989`, `90.37 m/s`, `leg = 27.10×`) |
| **(b) `a2_b_swap`** | Chỉ tắt hot-swap `applyStsAttachMode('cable')` trong `syncStsForEccentricCogTilt` | `f=989` (`90.37 m/s`); Hồi 4 **mất `16.34 m` & `117.1 m/s`**, nhưng **`f=3761` vẫn vọt `hook.y = 28.28 m`** (`upper = 20.69× → 24.36×`!) | `3` / `59` | `357.65` | `21,458.9` | **`24.361×`** *(vẫn nổ!)* | `27.103×` | **NGUYÊN NHÂN ĐỘC LẬP** của cú giật `76.7` & `117.1 m/s` (`f=3761, 4603`) và mốc `16.341 m`; nhưng **KHÔNG phải nguyên nhân duy nhất** của vụ phóng `hook.y = 27–28 m` (do `BeamSolidDepenetration:209` vẫn kích hoạt khi thoát Rapier về `legacy`!) |
| **(c) `a2_c_hoist4`** | Chỉ tắt `startHoistSCurve('trialLift')` / `autoPositionHookForLift` ở Hồi 4 (`DemoTransportActions.js:168`) | `f=989` (`90.37 m/s`), `f=3761` (`16.34 m`), `f=4603` (`27.39 m`) | `4` / `63` | `349.42` | `20,965.1` | `24.248×` | `27.103×` | **KHÔNG KÍCH HOẠT / PHỤ THUỘC:** Tại `f=3761`, `groundClearance > 0.8 m` nên điều kiện dòng 168 vốn là `false` (`datumLogs = []`), không hề gọi `autoPositionHookForLift`! |
| **(d) `a2_d_cancel_hoist`** | Chỉ hủy `hoistJob` + `autoHoistActive=false` khi đổi chế độ | `f=989`, `f=3761` (`16.34 m`), `f=4603` (`27.39 m`) | `4` / `63` | `349.42` | `20,965.1` | `24.248×` | `27.103×` | **KHÔNG PHẢI NGUYÊN NHÂN ĐỘC LẬP** của `27.39 m` (`hoistJob` không chạy tại `f=4603`; tuy nhiên vẫn bắt buộc hủy khi đổi mode để tránh rò rỉ job từ các pha khác) |
| **(e) `a2_e_no_reset`** | Chỉ chặn `resetToInitialPreLiftState()` trong `safeRecoveryLift` | `f=989`, `f=3761`, `f=4603`, **`f=8118` vẫn nổ `348.45 m/s` (`20,907 m/s²`)!** | `5` / `68` | **`348.45`** | **`20,907.1`** | `24.248×` | `27.103×` | **BỘ ĐÔI NGUYÊN NHÂN ĐỘC LẬP CÙNG `FullResetHealHelper`:** Chặn riêng `resetToInitialPreLiftState()` không xóa được `f=8118` vì ngay phía trên nó 3 dòng (`DemoSceneActions.js:139`), `healAllBrokenCablesAndResetFlags()` tại **`FullResetHealHelper.js:109, 120`** cũng tự gán cứng `phy.cargoPos.x = 0; phy.cargoPos.z = 0; b.x.x = 0; b.x.z = 0` (teleport `ΔZ = 5.804 m` trong 1 khung)! |

---

## A.2.2 — TRUY VẾT CHÍNH XÁC TỪNG SỐ HẠNG CỦA `16.341 m` (KHUNG `3761`) VÀ `27.387 m` (KHUNG `4604`) / `26.967 m` (HỒI 3 `rAF`)

Cả hai giá trị `16.341 m` và `27.387 m` đều được bắt nguyên văn stack trace bằng setter spy gắn lên `phy.hookPos.y` và `phy.hookTarget.y` (trong khi `autoPositionHookForLift` ghi nhận **`0` lần gọi** suốt toàn bộ lượt đo!):

### 1. Nguồn gốc `16.341 m` tại khung `3761` (Sai Datum khi bị ép đổi sang `sts_cable` giữa trời):
- **Bước 1 (`StsAttachAndSizeActions.js:103-109`):** `recalibrateControlYOnModeSwitch({ toMode: 'sts_cable', currentCargoBottomY: 2.785, cargoH: 2.591, cableDropH: 2.12 })` tính:
  - `cargoRoofY = 2.785 + 2.591 = 5.376 m`
  - `spreaderCenterY = 5.376 + 2.12 + 0.34 = 7.836 m` → `hookY = 7.935 m` (`5.937 → 7.935 m`, `Δ = +1.998 m`).
- **Bước 2 (chỉ sau đó 2 dòng — `StsAttachAndSizeActions.js:111` → `StsSpreaderSeating.js:88-110`):** Gọi đè `seatStsSpreaderToCargo()` dùng công thức **cáp trên kiểu H-Beam** thay vì headblock STS:
  - `spec = getRigSpec()` cho container `40ft` (`spanX = 11.985 m`, `spanZ = 2.259 m`) → `upperL = 9.892 m`, `lowerL = 2.120 m`, `ohf = 0 m`.
  - `beamY = 6.995 m` (nóc hàng `4.08 + 2.591/2 = 5.376` + `lowerL` / đệm).
  - `horizU = hypot(11.985 / 2, 2.259 / 2) = 6.098 m`.
  - `upperDrop = sqrt(9.892² - 6.098²) = 7.789 m`.
  - `HOOK_MASTER_OFFSET_Y = -0.56 m`.
  - `hookPos.y = beamY + 0.14 + upperDrop - (-0.56) ≈ 7.85 + 0.14 + 7.79 + 0.56 = 16.341 m` (`Δ = +8.406 m` trong 1 khung, **ghi đè ngay lập tức** giá trị `7.935 m` của `UnifiedLiftDatumSolver`!).
- **Kết luận về Datum:** **ĐÚNG LÀ SAI DATUM KÉP THEO BỘ TREO** — (i) `StsAttachAndSizeActions.js` tính datum 1 kiểu (`7.935 m`) rồi 2 dòng sau `StsSpreaderSeating.js` tính đè kiểu thứ 2 (`16.341 m`), và (ii) bản thân `autoPositionHookForLift` (`prelift_reset.js:876`) cũng sai datum khi đặt cứng `horizU = hypot(0.55, 0.35) = 0.652 m` cho mọi `container_spreader` kể cả khi `stsAttachMode === 'cable'` (`upperL = 9.892 m` → sai lệch `upperDropActual = 9.87 m` vs `7.79 m`).

### 2. Nguồn gốc `27.387 m` tại khung `4604` (VÀ `26.967 m` ngay Hồi 3 ở `rAF` thật — THỦ PHẠM SỐ 1!):
Stack trace tại `simFrame = 4604` bắt chính xác 4 cú cộng dồn liên tiếp trong **cùng 1 bước chạy `BeamSolidDepenetration.js:195-210`**:
1. Đầu khung `4603`, `StsSpreaderSeating.js:86` vừa đưa `hookPos.y` về đúng datum STS Direct: `beamY + 0.22 = 4.974 + 0.22 = 5.194 m`.
2. Sang khung `4604`, `poseLock === false` nên `stepXpbdSubstepContactsAndDamping` gọi `BeamSolidDepenetration.js:189-216`:
   - `CableEndComplianceAndBeamGeo.js:125` (`calibrateBeamCollisionProxy`) đo toàn bộ `Box3` con trong `b.group` của ngáng STS **bao gồm cả bó dây tời đứng headblock cao ~8.9 m**, khiến **`b.visualRadius ≈ 8.93 m`** (thay vì `0.34 m` bán kính dầm!).
   - `BeamSolidDepenetration.js:193` chỉ miễn trừ `skipHookPush = (beamType === 'lifting_beam' && liftingBeamTopMode === 'direct_hook')` — **bỏ quên `container_spreader` (STS Direct/OHF)** dù `hookPos` nằm ngay trong lòng headblock (`beamY + 0.22 m`)!
   - Vòng lặp `beamSegments(b)` quét **4 cạnh khung hình chữ nhật** (`2` dầm dọc tại `z = ±1.13 m`, `2` đầu dầm tại `x = ±5.99 m`) mà **KHÔNG cập nhật lại `hk.c`** sau mỗi lần cộng `phy.hookPos.y += (need - gap)`:
     - Cạnh dọc #1 (`z = +1.13 m`, `gap ≈ 1.26 m`, `need = 0.26 + 8.93 = 9.19 m`): `5.194 + 7.927 = 13.121 m`
     - Đầu dầm #1 (`x = +5.99 m`, `gap ≈ 6.02 m`, `need = 9.19 m`): `13.121 + 3.169 = 16.290 m`
     - Cạnh dọc #2 (`z = -1.13 m`): `16.290 + 7.927 = 24.218 m`
     - Đầu dầm #2 (`x = -5.99 m`): `24.218 + 3.169 = 27.387 m` (**khớp tuyệt đối tới `0.001 m`!**)
   - Tại **Hồi 3 `rAF` thời gian thực** (`rafFrame = 1901`, `hookPos.y` trước đó `= 4.765 m`), chính 4 bước này cộng đúng `4.765 + 22.192 = 26.957 m` (`26.967 m`) ngay khung đầu tiên của `check_lift`!

---

## A.2.3 — KIỂM CHỨNG CÁP `leg_0..3` (`L0 = 0.06 m` vs `chord = 0.12 m`)

1. **Có được VẼ lên màn hình 3D không?** **KHÔNG** khi ở chế độ `STS Direct`.
   - Mã nguồn `src/sim/telemetry.js:136-137`: `if ((stsMode || lbDirectTop) && c.role === 'upper') return;` và `if ((stsDirect || lbDirectBot) && c.role === 'leg') return;`.
   - Đo thực tế `sling3DPool` trong `a2_2_datum_trace`:
     - Khung `10` (Hồi 1, `direct`, khóa): **`visibleSlingCount = 0`** (`visSlings = []`).
     - Khung `990` (Hồi 2, `direct`, mở gù): **`visibleSlingCount = 0`** (`visSlings = []`).
     - Khung `3765` (Hồi 4, bị ép sang `cable`): **`visibleSlingCount = 4`** (`leg_0..3`, `L0 = 2.12 m` bất ngờ hiện lên giữa trời!).
     - Khung `4605` (Hồi 4, quay lại `direct`): **`visibleSlingCount = 0`**.
2. **Có được Oracle / AAA Watchdog đếm không?** **KHÔNG.**
   - `AaaSceneRealityWatchdog.js:31-32`: `if (isStsRigidDirect) return { cables: out, ... };` (trả mảng rỗng).
   - `AaaUniversalPhysicsOracle.js:162, 165`: `if (!isStsDirect && Array.isArray(phy?.cables))` và `if (isSts && c.role === 'upper') continue;`.
3. **Vai trò thật của `leg_0..3` trong STS Direct:** Là **ràng buộc ảo nội bộ (virtual twistlock corner links)** trong `phy.cables` để (i) giữ liên kết 4 góc giữa ngáng–container trong solver legacy (`StsHeadblockAndTwistlock.js:159-175, 229-234`) và (ii) ghi tải phân bổ 4 góc (`legTensions[0..3]`) qua `populateStsDirectTensions()` cho bảng HUD/BOM. Do `StsAttachAndSizeActions.js:50` đặt `lowerSlingLength = 0.06` trong khi khoảng neo hình học là `0.12 m`, đọc trực tiếp `phy.cables` luôn thấy `ratio = 2.000×` (dù không vẽ ra màn hình). **Quyết định Pha B:** đánh dấu tường minh là ràng buộc nội bộ (`virtualConstraint: true` / `kind: 'twistlock_pin'`), không sửa `L0` để che giấu.

---

## A.2.4 — KIỂM CHỨNG THỜI GIAN THỰC (`rAF` THẬT, KHÔNG ĐÓNG BĂNG FIXED-STEP, `seed = 101`)

Chạy trực tiếp trên Chromium `1920×1080` bằng `requestAnimationFrame` thật suốt `44.44 s` (`2,584` khung hình rAF, qua Hồi 1 → Hồi 2 → Hồi 3):
- **`sawTwistlockLockedLift`: `false`**, **`sawRapierHandover`: `false`**!
  - Lúc `t = 24.47 s` (`rafFrame = 1427`), `transportUnlockTwistlocks` kích hoạt; chốt gù Moóc A quay mượt theo `rAF` từ `1.57 rad → 0.00 rad` và đạt **`UNLOCKED` tại `t = 25.32 s` (`rafFrame = 1478`)** — sớm hơn Hồi 3 tới **`7.06 giây`**!
  - **Kết luận cho Hồi 3 `twistlock_locked_lift`:** **KHÔNG tái hiện ở `rAF` thật.** Nguyên nhân 100% là vì `TrailerTwistlockVisuals.js:202` tự tạo vòng lặp `rAF` riêng (`ensureAnimLoop`) đọc `performance.now()` thay vì nhận bước `dt = 1/60 s` từ sim loop (nên khi đóng băng `rAF` ở chế độ đo fixed-step thì animation mở gù bị treo ở `UNLOCKING`). Ở Pha B vẫn cần bổ sung hàm bước cố định `step(dt)` cho `TrailerTwistlockVisuals` để kiểm thử fixed-step trùng khớp 100% với `rAF` thật.
- **Tái hiện cực nghiêm trọng ở `rAF` thật:** Ngay tại **`rafFrame = 1901` (`t = 32.38 s`, Hồi 3 `check_lift`, `auth = legacy`, `rigA = UNLOCKED`)**, `hookY` lập tức vọt từ `4.765 m` lên **`26.967 m`** (chính do `BeamSolidDepenetration.js:209` nêu tại A.2.2)!

---

## A.2.5 — VÌ SAO ORACLE / AAA WATCHDOG KHÔNG BẮT ĐƯỢC CÚ NHẢY `+1.506 m/khung` (NGƯỠNG `AAA-U3 = 0.45 m/frame`)

Có **4 nguyên nhân kỹ thuật rõ ràng** (không nới hay sửa ngưỡng Oracle):
1. **`AAA-U3` chỉ theo dõi `Cargo`, KHÔNG theo dõi thân ngáng (`spreader`):** `src/debug/AaaUniversalPhysicsOracle.js:199-208` chỉ đo `stepDist` giữa `snap.cargoPos` và `stateMem.prevCargoPos`. Tại khung `989`, container nằm yên trên Moóc A (`ΔcargoPos = 0.000 m`), chỉ có ngáng STS (`b0.x`) nhảy `+1.506 m` → `AAA-U3` hoàn toàn không nhìn thấy thân ngáng.
2. **Lấy mẫu thưa 5 khung/lần (`% 5 === 0`):** `AaaSceneRealityWatchdog.js:208` chỉ chụp 1 mẫu mỗi 5 khung và `AAA-U3:204` chia trung bình `stepDist / df` (`df = 5`), làm pha loãng xung tức thời đi 5 lần.
3. **Kịch bản `e2e/aaa_visual_physics_watchdog.spec.js` (Test 1) KHÔNG chạy Demo STS Direct liên tục:**
   - Test chỉ bấm nhảy chương (`pills.nth(actIdx).click()`) và **trước mỗi cú bấm đều gọi `markExpectedJump(3)`** (dòng 38, 60, 66) làm bỏ qua kiểm tra `AAA-U3` trong 3 mẫu (`!snap.expectedJump`).
   - Nhánh `TruckAB` (dòng 63) chỉ bấm `[0, 2, 3, 5]` (**bỏ qua hẳn Hồi 2 `actIdx = 1`**) và chạy bằng cấu hình dầm mặc định khi mở app (không ép `container_spreader` + `direct`).
4. **Điểm mù cáp STS trong Watchdog & Oracle:** Cả `AaaSceneRealityWatchdog.js:32` lẫn `AaaUniversalPhysicsOracle.js:162, 165` đều bỏ qua toàn bộ cáp `upper` và cáp `STS Direct` nên vụ `hookY = 26.97–27.39 m` kéo dây `upper` dài `21–25 m` lọt lưới hoàn toàn.

---

## A.2.6 — XÁC NHẬN `traitRunner.step(dt, NaN)` & LỆCH THỜI LƯỢNG `164.87 s` vs `144.005 s`

1. **Ai thực sự điều phối pha Demo?** Là **`DemoTransportTimeline.js`** (nhánh xe–moóc) / **`DemoTimelineScript.js`** (nhánh bãi trống) dựa trên các mốc thời gian cứng **`tNorm ∈ [0, 1]`** (`DemoDirector.js:194-202` → `fireCue(nextC)` → `sceneActions.execute(...)`).
2. **`traitRunner.step(dt, NaN)` tại `DemoDirector.js:204`:** Trong `TraitDrivenDemoRunner.js:157`, bộ kích hoạt pha theo SOP kiểm tra `if (compiled?.phases?.length && Number.isFinite(timeSec))`. Do nhận `NaN`, **nhánh tự chuyển pha theo `preRollTriggerSec` đang hoàn toàn bất hoạt (dead path)**. `TraitDrivenDemoRunner` hiện chỉ chạy actuator sau khi nhận `syncFromDirectorCue(cue)` từ timeline cũ, cập nhật phụ đề và gợi ý góc quay.
3. **Pre-Roll / Beat-Grid v8.7 có đang điều khiển pha nào không?**
   - **Pre-Roll (`PortSopChoreographyCompiler.js:preRollTriggerSec`):** **KHÔNG điều khiển pha nào** (0/8 Hồi).
   - **Beat-Grid (`DemoBeatCinemaDirector.js`):** Chỉ điều khiển **Camera** (nhịp chuyển góc quay theo bar/beat) và 1 cue duy nhất gắn `beatSynced: true` là `cutDynamicCable` ở Hồi 6 (`DemoDirector.js:196-198`).
4. **Vì sao Demo STS dài `164.87 s` trong khi bản nhạc MP3 dài `144.005 s`?**
   - `DemoAudioBeatEngine.js:50` đặt cứng `fallbackDurationSec = 165.0` và `DemoTimelineScript.js:9` đặt `DEFAULT_DEMO_DURATION_SEC = 165.0` (chưa cập nhật theo `MEASURED_TRACK_SPEC.durationSec = 144.005 s` của v8.7!).
   - Ở chế độ headless fixed-step (chặn `audioEl.play()`, không đợi sự kiện `loadedmetadata`), `audioEl.duration` là `NaN` nên `audio.getDuration()` trả về **`165.0 s`**; đến `t = 164.87 s` (`>= 165.0 - 0.15` tại `DemoDirector.js:216`) Demo kết thúc. Trên trình duyệt thật sau khi tải metadata MP3 (`144.005 s`), `DemoDirector.js:190` mới co lại về `144.005 s` (thể hiện rõ ở `a2_4_realtime_raf`: lúc bắt đầu `t=0` cue `transportParabolicTransferCycle` có `tSec = 36.3 s` theo `165 s`, nhưng khi MP3 tải xong ở `rAF`, nó co lại và kích hoạt tại `t = 32.38 s` = `0.22 × 144.005 s`!).

---
> **TRẠNG THÁI PHA A.2:** HOÀN TẤT 100% ĐỦ 6 HẠNG MỤC (`A.2.1` → `A.2.6`), **0 DÒNG SỬA `src/`**, `LOCK_DIFF = 0`.
> **BỔ SUNG VÀO PHA B (ngoài các mục Founder đã nêu):** BẮT BUỘC vá tận gốc bộ đôi **`CableEndComplianceAndBeamGeo.js:125`** (loại trừ bó dây tời headblock khỏi `b.visualRadius` của ngáng STS → `~0.35 m` thay vì `8.93 m`) + **`BeamSolidDepenetration.js:193`** (đưa `container_spreader` direct/OHF vào `skipHookPush` như `lifting_beam + direct_hook` và không cộng dồn `hookPos.y` nhiều lần trong 1 bước), và đồng bộ `DEFAULT_DEMO_DURATION_SEC = fallbackDurationSec = 144.005` theo `MEASURED_TRACK_SPEC`.
> **DỪNG CHỜ FOUNDER DUYỆT PHA A.2 ĐỂ BẮT ĐẦU PHA B.**
