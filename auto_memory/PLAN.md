# KẾ HOẠCH TRIỂN KHAI (PLAN)
> **Mục đích:** Bàn giao kế hoạch từng bước giữa phiên lập kế hoạch và phiên thực thi.
> **Trạng thái:** `DONE` (Đã hoàn tất trọn gói 4/4 bước & kiểm thử thực tế xanh 100%).
> **Nhánh làm việc:** `feat/horizon-clouds` (đã tạo backup an toàn `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-161201122026 (test - sts-ram-bromma-precision).zip`).

---

## TÓM TẮT VẤN ĐỀ & NGUYÊN NHÂN GỐC (ĐÃ ĐỌC CODE ĐỐI CHIẾU THỰC TẾ)
1. **Hở khe ở chế độ `Gắp trực tiếp` (`Direct Twistlock`) & trễ đồng bộ khi Kéo/Hạ:**
   - Trong `specialty_meshes.js`, đáy hộp Twistlock hiện nằm ở `y = -0.24 m`, trong khi bước hiệu chỉnh `box3.min.y + 0.34` tính cả tay Flipper rủ xuống dưới khiến gầm End-Beam bị nâng cao hơn mặt nóc container `~8–10 cm`; đồng thời `adjustStsNonPenetratingPose` cộng thêm `+ 0.004 m` và `enforceStsDirectTwistlockCouple` kẹp tốc độ `cargoPos.y` tách rời `beam.x.y` tạo khe hở khi nâng/hạ.
2. **Giật cáp & trôi dạt ngang ở chế độ `Đấu cáp 4 nhánh` (`cable`):**
   - Khi đổi `L0` và bấm Kéo/Hạ ở chế độ `cable`, thiếu hàm đồng bộ cao độ căng chuẩn `tautBeamY = cargoRoofY + L0 + twistlockOffset` & giảm chấn ngang mượt nên khi dây chuyển từ chùng sang căng dễ bị giật xung ngang.
   - Trong `StsUnifiedPhysicsAdapter.js`, 4 `RopeJoint` phía trên chưa có lực giữ tâm trục tời `(trolleyX, trolleyZ)` cho hệ 8 cáp chống lắc (anti-sway reeving), khiến sau khi cắt 1 cáp dưới ngáng STS có thể trôi dạt ngang xa khỏi container.
3. **Headblock bay tách lơ lửng trên trời 5–8 m cách Spreader:**
   - Tại `StsSpreaderRealism.js:107-112`, `syncStsHeadblockHoistRopes` đang đặt `vis.block.position.y = Math.max(beamPos.y + 0.92, hookPos.y)` — tức là đẩy **cả cụm Headblock** bay lên cao theo `hookPos.y` thay vì đặt Headblock **ngồi trực tiếp trên đỉnh khung trung tâm của Spreader** và kéo 8 sợi cáp tời thẳng đứng từ 4 cụm puly Headblock lên Trolley trên cao (chuẩn RAM Spreaders / Bromma).
4. **End-Beam lòi cạnh vượt khổ ISO Container (`> 2.438 m`):**
   - Trong `specialty_meshes.js:2230-2232`, `end.position.x = ±(halfOuterX - 0.22)` với bề rộng `0.55 m` gây lòi đầu X thêm `+11 cm`; trong `StsBrommaVisualBuilder.js:151-168`, thanh sọc cảnh báo đặt ở `halfOuterX + 0.015` và Flipper đặt ở `halfZ + 0.09 + 0.06` làm tổng bề rộng vượt `2.62 m` (lòi khỏi container ISO `2.438 m`); và bước `box3.min.y` phía sau ghi đè lại kết quả chuẩn hóa ISO.

---

## RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
- Giữ nguyên **Physics Quarantine** (`/src/core/physics-world/` thuần SI: `m, kg, s, N`; không import DOM, React, Three.js).
- **KHÔNG sửa** bất kỳ file `[LOCKED]` nào (`[LOCK-01..06]`, bao gồm `RapierBackend.js`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`).
- **KHÔNG sửa** `src/sim/physics/beams_seed.js` và `src/sim/physics/hoist_contacts.js`.
- Chỉ dùng hook mỏng `<= 8` dòng ở `specialty_meshes.js` (và tối đa `<= 4` dòng ở `step_engine.js` nếu cần).
- Mọi file mới/sửa phải `< 250` dòng, có comment `// @purpose: ...`, mỗi bước 1 commit sạch.

---

## KẾ HOẠCH 4 BƯỚC CHI TIẾT

### Bước 1: Vật lý `Gắp trực tiếp` dính khít `0.000 m` & `Đấu cáp 4 nhánh` Kéo/Hạ êm không trôi ngáng
- [x] **File sửa:**
  - `src/rigging/StsUnifiedPhysicsAdapter.js` (giữ `< 245` dòng)
  - `src/rigging/UnifiedPhysicsRuntime.js` (giữ `< 230` dòng)
  - `src/sim/physics/step_engine.js` (hook mỏng `<= 4` dòng — cập nhật gọi hàm đồng bộ STS thay thế/bổ sung ngay vị trí dòng 230–233)
- [x] **Chi tiết kỹ thuật:**
  1. Thống nhất hằng số chuẩn `STS_TWISTLOCK_OFFSET = 0.34` (`twistlockBottomY = beamPos.y - 0.34`).
  2. **Chế độ `Gắp trực tiếp` (`direct`):**
     - Bỏ khoảng hở cộng dư `+ 0.004 m` trong `adjustStsNonPenetratingPose` và `FixedJoint` Twistlock (`dy = bHy + H * 0.5`), đảm bảo đáy 4 cụm Twistlock áp khít `0.000 m` lên mặt nóc container (`twistlockBottomY === cargoRoofY`).
     - Thêm `syncStsDirectAndCableHoist({ state, phy, frameDt })` trong `StsUnifiedPhysicsAdapter.js`: khi ở `direct` (chưa đứt cáp), khóa đồng bộ tuyệt đối `beam.x.set(cargoPos.x, cargoRoofY + 0.34, cargoPos.z)` và `beam.q.copy(cargoQuat)` (di chuyển êm ru 1 khối `0.0°` nghiêng, không có khe hở trễ khi Kéo/Hạ `0 → 5 → 0 m`).
  3. **Chế độ `Đấu cáp 4 nhánh` (`cable`):**
     - Tính chính xác `tautBeamY = cargoRoofY + verticalLegDrop(L0) + STS_TWISTLOCK_OFFSET` (hàm export thuần `computeStsCableTautBeamY`) để khi người dùng chỉnh `L0` và bấm Kéo/Hạ, quá trình chuyển từ chùng sang căng diễn ra êm mượt, dập triệt để xung vận tốc ngang (`|vx|, |vz| < 0.5 m/s`, không bắn cáp sang hai bên).
     - Trong `registerStsLinksAndTwistlocks`: neo chặt 4 điểm Trolley phía trên cố định theo trục ngang `(trolleyX + cx, trolleyZ + cz)` và bổ sung bộ giảm chấn định tâm ngang nhẹ (mô phỏng hệ 8 cáp tời chống lắc STS) trên `spreader_beam` sao cho vẫn nghiêng thật khi cắt 1 cáp dưới nhưng **không bao giờ trôi dạt ngang quá `1.5 m`** khỏi trục cẩu.
- [x] **Tiêu chí đạt:** Không còn khe hở ở chế độ `Gắp trực tiếp`, Kéo/Hạ `cable` theo `L0` không giật cáp, cắt 1 cáp dưới không trôi ngáng.

### Bước 2: Tái thiết kế 3D cụm Headblock gắn liền trực tiếp lên đỉnh khung trung tâm Spreader
- [x] **File sửa:**
  - `src/rigging/StsBrommaVisualBuilder.js` (giữ `< 245` dòng)
  - `src/rigging/StsSpreaderRealism.js` (giữ `< 230` dòng)
- [x] **Chi tiết kỹ thuật:**
  1. **Headblock gắn trực tiếp lên đỉnh Spreader (giống RAM Spreaders / Bromma thực tế):**
     - Trong `buildBrommaHeadblockVisual(THREE)`: dựng cụm Headblock công nghiệp đầy đủ gồm: khung thép chữ nhật nặng (`#2D333B` + viền vàng `#E5A910`), **4 cụm puly đôi cỡ lớn** (mỗi góc 2 bánh puly rãnh thép lớn kèm hộp che chắn an toàn), **lan can bảo vệ màu vàng** quanh sàn thao tác đỉnh Headblock, và **4 chốt khóa/chân đế thép** kết nối trực tiếp xuống đỉnh khung trung tâm Spreader.
     - Trả kèm cấu trúc `headblockMountOffsetY` (~`0.42 m`, đáy Headblock tiếp xúc đỉnh Spreader ở `y ≈ +0.34 m`, khoảng hở `<= 0.05 m`) và danh sách 8 tọa độ đầu ra cáp trên đỉnh 4 cụm puly (`BROMMA_SHEAVE_TOP_LOCALS`).
  2. **8 sợi cáp tời đứng nối từ Headblock lên Trolley trên cao:**
     - Trong `syncStsHeadblockHoistRopes(vis, beamPos, beamQuat, hookPos, hbLocals)`:
       - Đặt `vis.block` **gắn chặt vào đỉnh khung trung tâm Spreader** (`beamPos + beamQuat * (0, headblockMountOffsetY, 0)`, xoay đồng bộ theo `beamQuat`) — chấm dứt 100% lỗi Headblock bay tách 5–8 m trên trời!
       - Kéo 8 sợi cáp tời chạy **thẳng đứng song song** từ 8 điểm đỉnh puly của Headblock (`vis.block`) lên tới cao độ Trolley phía trên (`trolleyY = Math.max(headblockTopY + 3.5, hookPos.y, beamPos.y + 8.0)`), giữ nguyên 4 cặp puly góc tách biệt rõ ràng, không chụm bó.
- [x] **Tiêu chí đạt:** Khoảng cách dọc từ đỉnh Spreader tới đáy Headblock `<= 0.15 m` (gắn liền 1 cụm), 8 cáp tời chạy thẳng đứng từ 4 cụm puly Headblock lên Trolley.

### Bước 3: Chuẩn hóa kích thước phủ bì ISO Container (Không lòi cạnh) & Hoàn thiện thẩm mỹ RAM Spreaders / Bromma
- [x] **File sửa:**
  - `src/rigging/StsSpreaderRealism.js` (giữ `< 230` dòng)
  - `src/rigging/StsBrommaVisualBuilder.js` (giữ `< 245` dòng)
  - `src/sim/cargo/specialty_meshes.js` (chỉ hook mỏng `<= 8` dòng: căn End-Beam procedural `halfOuterX - 0.275`, đặt đáy Twistlock flush `-0.34`, bỏ dòng `box3.min.y` ghi đè sau khi đã hiệu chỉnh ISO)
- [x] **Chi tiết kỹ thuật:**
  1. **Khóa bao hình ISO chuẩn 100% (không lòi cạnh):**
     - Trong `computeIsoContainerSpreaderSpec` & `calibrateStsCadToIsoEnvelope`: ép chặt `outerWidth = 2.438 m` (không vượt `2.438 m` đối với container ISO 20ft `6.058 m` / 40ft `12.192 m` / 45ft `13.716 m`), tính `measureYellowChassisBox` loại trừ flipper/aux, căn đáy mặt gầm End-Beam đúng `y = -0.340 m` để 4 hộp Twistlock ngồi phẳng lên 4 gù container.
     - Trong `specialty_meshes.js` (hook mỏng `<= 8` dòng): sửa vị trí End-Beam procedural về `sx * (halfOuterX - 0.275)` (để phủ bì X bằng đúng `outerL`, không dư `+11 cm`), căn `addIsoTwistlockFeet` có mặt đáy hộp Twistlock chạm đúng `-0.340 m`, và không dịch lệch lại `cad.position.y` sau `calibrateStsCadToIsoEnvelope`.
  2. **Hoàn thiện màu sắc & cơ khí chuẩn RAM Spreaders / Bromma:**
     - Khung chính + thanh ống lồng sơn vàng công nghiệp nhám (`#E5A910`), chi tiết cơ khí/puly/khung ống trượt xám thép (`#2D333B`).
     - Vạch sọc chéo đen-vàng sắc nét áp sát mặt đầu End-Beam (nằm gọn trong `±halfOuterX` và `<= 2.438 m`, không lòi cạnh).
     - 4 hộp Twistlock thép tối ngồi phẳng tại đúng 4 góc `±halfX, ±halfZ` ở cao độ đáy `-0.340 m`.
     - 4 cánh Flipper gọn gàng màu đỏ (`#DC2626`) có vạch sọc trắng đỏ + bản lề gắn gọn vào 4 góc End-Beam (tách rõ nhóm `isFlipperGuide`, không làm phình khổ phủ bì của End-Beam vượt quá `2.45 m`).
- [x] **Tiêu chí đạt:** Bề rộng phủ bì End-Beam `<= 2.45 m` (khớp ISO `2.438 m`), 4 góc Twistlock trùng khít 4 góc container 20ft/40ft, ngoại hình sắc nét chuẩn RAM Spreaders / Bromma.

### Bước 4: Golden Tests `test/sts_ram_bromma_precision.test.js` & Kiểm chứng Toàn diện
- [x] **File mới:** `test/sts_ram_bromma_precision.test.js` (`< 220` dòng, có `// @purpose: ...`)
- [x] **3 bài kiểm thử bắt buộc pass 100%:**
  1. **`Gắp trực tiếp` dính khít `0.000 m`:** Nâng từ `0 m → 5 m → 0 m`, kiểm tra tại mọi khung hình `|twistlockBottomY - cargoRoofY| <= 0.005 m` và góc nghiêng `<= 0.3°` (không hở khe, không xuyên nóc).
  2. **Kích thước phủ bì ISO chuẩn & Headblock gắn liền:** Dựng thực tế 3D Group STS Spreader + Headblock (`buildBrommaHeadblockVisual` + `applyBrommaStsChassisFinish` + `calibrateStsCadToIsoEnvelope` + `syncStsHeadblockHoistRopes`), kiểm tra bề rộng End-Beam `<= 2.45 m` (khớp `2.438 m`, không lòi cạnh) và khoảng cách dọc từ đỉnh Spreader tới đáy Headblock `<= 0.15 m` (gắn liền trực tiếp, 8 cáp chạy thẳng lên Trolley).
  3. **`Đấu cáp 4 nhánh` Kéo/Hạ êm theo `L0` & không trôi ngáng:** Kiểm tra nâng/hạ với `L0 = 2.0 m` và `L0 = 4.0 m` đúng `tautBeamY`, vận tốc ngang `|vx|, |vz| < 0.5 m/s`, và sau khi cắt 1 cáp dưới trong Rapier3D, độ trôi ngang `hypot(dx, dz)` của STS Spreader `< 1.5 m` khỏi tâm cẩu.
- [x] **Nghiệm thu cuối (chạy tuần tự, không chạy song song Vitest + Playwright để tránh nghẽn CPU):**
  1. `npx vitest run` (toàn bộ `88/88` file test xanh 100%)
  2. `npm run architecture:gate`
  3. `npm run build` & `npm run check:dist`
  4. `npx playwright test e2e/unified-physics.spec.js` (0 lỗi console)
  5. Cập nhật `auto_memory/PLAN.md` (`DONE`), `auto_memory/CONTEXT.md` (`<= 80` dòng), `STATE.md`, chạy `./scripts/auto_log.ps1` và `./scripts/auto_check.ps1`.
