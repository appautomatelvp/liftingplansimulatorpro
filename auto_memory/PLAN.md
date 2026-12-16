# SafeLift3D v9.0 — Pure UI/UX & Visual Design Overhaul (Tactical Industrial Sim)

- **STATUS:** `DONE (AWAITING FOUNDER APPROVAL BEFORE MERGING main)` — Nhánh `feat/safelift3d-v9-0-tactical-ui` (từ `v8.9`), **`[LOCK-01..06]` KHÓA CỨNG (`V90_VS_V89_LOCK_DIFF = 0`)**, **0 thêm tính năng mới, 0 chạm `src/core/` & `src/rigging/`**:
  - [x] **Pha 1 — Design System "Maritime Command & Steel" (`src/styles/tactical_ui_v9.css` `226L < 230L` + hook 1 dòng `boot.js`):** Áp bảng màu Dark Command (`#0B111A`, `rgba(15,23,36,0.82)`, `blur(12px)`, Safety Amber `#F59E0B`, Radar Cyan `#38BDF8`, Safe `#10B981`, Danger `#EF4444`) & Light Blueprint (`#EEF2F6`, `rgba(255,255,255,0.92)`, `#D97706`, `#0284C7`), chuẩn hóa typography (`11px` uppercase `#94A3B8`, `12.5px` label, `tabular-nums` monospace), chuẩn bo góc (`12/10/7/999px`), giữ 60 FPS & WCAG AA `>= 4.5:1`. **Đã kiểm chứng thực tế `v85` E2E PASS + 2 ảnh `pha1_*.png`.**
  - [x] **Pha 2 — Tinh gọn 6 Tab, Pop-up & Thanh Điều Khiển (`src/styles/tactical_panels_v9.css` `148L < 220L` + `src/ui/TabVisualPolishV9.js` `151L < 180L`):** Sub-Card có khoảng thở trong 6 Tab, gom nhóm tinh chỉnh sâu (Tab 1/4/6) vào `<details>` đóng gọn mặc định, slider mượt, vá nền input số Tab 1, Popover kính mờ đồng nhất (`max-width: 340px`, `140ms`), Top Bar/Dock tactile LED 6px, Telemetry Card vạch trạng thái trên HUD 3×2. **Đã kiểm chứng thực tế `v85` + `safelift3d_v4_aaa` + `safelift3d_32_iso_library` E2E PASS.**
  - [x] **Pha 3 — Đồng bộ Trang Công Khai, Hiện rõ Ánh sáng Giờ VN & Nghiệm Thu `1920×1080`:** Đồng bộ token `#0B111A / #F59E0B / #38BDF8` sang `src/seo/landing.css`, `src/academy/academy.css`, `src/academy/academy_sts_lab.css`; hiện rõ nút `🌤️ Giờ VN & Đồ Họa` trong `ContextualControlConsolidator.js` và nút 1 chạm `🌤️ Màu & Ánh Sáng Giờ Việt Nam (Thực tế)` trong `VisualContrastPopover.js`; PASS toàn bộ `116/116` Vitest (`645/645`), `16/16` Playwright E2E, `test:aaa` (`0 violations`), Build + Dist Hygiene + bộ ảnh `artifacts/v90_ui_polish_audit/01..05`. **DỪNG chờ Founder duyệt trước khi merge `main`.**

---

## (Lưu trữ mốc trước) SafeLift3D v8.8 — Full-Viewport Industrial UX, Painted-On 3D Stencil, Instant STS Showcase & Human-First Story

- **STATUS:** `MERGED TO main · TAG stable-v8.8-fullwidth-ux-stencil-story · LIVE safelift3d.com` — Nhánh `feat/safelift3d-v8-8-fullwidth-ux-stencil-story`, **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF = 0`)**:
  - [x] **Pha 1 — Full-Viewport Industrial UX & Tinh gọn nội dung:** Fluid edge-to-edge `.wrap` (`max-width: none; padding-inline: clamp(16px, 2.2vw, 36px)`), Full-Bleed Command Hero trên `index.html` & `vi/index.html`, lưới thích ứng tràn màn hình, tinh gọn toàn bộ trang công khai, mở rộng Phòng Lab 3D STS (`calc(100vh - 110px)`, `min-height: 680px`, viewport `>= 78%`).
  - [x] **Pha 2 — Hiển thị trực quan 6 dòng Ngáng STS 3D ngay từ đầu:** Chụp 6 ảnh studio 3/4 `public/images/sts-thumbs/*.png` qua `scripts/capture-sts-thumbs.mjs` (`70L`); tách `src/academy/academy_sts_overview_cards.js` (`81L`) hiển thị ngay lưới 6 ngáng STS 3D trên màn hình đầu `/academy/` & `/vi/cam-nang/` (bấm thẻ mở thẳng Lab 3D đúng dòng STS + visual strip 6 ảnh chuyển tức thì, dọn sạch VRAM).
  - [x] **Pha 3 — Giới thiệu tác giả tự nhiên, khiêm tốn & đồng bộ SEO/GEO:** Gỡ sạch `E-E-A-T` khỏi UI và gỡ sạch `CMIT` khỏi mọi file (chỉ dùng khu vực cảng nước sâu Cái Mép, Việt Nam); đặt section tràn ngang ngay trên Footer ở Trang chủ, thẻ gọn ở Cẩm nang, credit 1 dòng ở Công cụ & Thư viện mẫu; đồng bộ `src/seo/geo_structured_data.js` và `public/llms.txt` (0% PII).
  - [x] **Pha 4 — Painted-On 3D Stencil & Corner Signature:** Nâng cấp `src/graphics/BrandDecalHelper.js` (`218L`) sang chữ sơn phun nền trong suốt 100% (`SAFELIFT3D.COM · LE VIET PHUONG` / mini `SAFELIFT3D.COM`), `transparent: true`, `depthWrite: false`, `polygonOffset: true`, `userData.isDecal = true; userData.ignorePhysicsCollision = true`, 0% PII; bổ sung dòng ký tên góc dưới-phải tinh tế (`SafeLift3D.com · Le Viet Phuong`) trên `/app/` & Tab 3 `/academy/`.
  - [x] **Pha 5 — Cập nhật Test, Kiểm chứng toàn diện & Ảnh nghiệm thu `1920×1080`:** `./scripts/auto_verify.ps1` **6/6 PASS (`116/116` Vitest, `44/44` L0–L4, `p95=2.899ms`, Build & Dist Hygiene)**, `npm run test:aaa` **4/4 PASS (`0` vi phạm / 15 luật)**, `e2e` v61 + SEO **8/8 PASS**, `LOCK_DIFF = 0`, xuất 5 ảnh `1920×1080` vào `artifacts/v88_brand_ux_audit/`.

---

## (Lưu trữ mốc trước) SafeLift3D v8.6 — Zero-Lag Beat-Synced Adaptive Cinema Demo

- **STATUS:** `DONE (AWAITING FOUNDER REVIEW OF artifacts/v86_demo_audit/ BEFORE MERGING main)` — Nhánh `feat/safelift3d-v8-6-beat-synced-cinema-demo` (từ `main` / tag `stable-v8.5-smart-ui`), **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:
  - [x] **Bước 0:** Gộp `v8.5` (Smart UI & WCAG AA) về `main` + tag `stable-v8.5-smart-ui`, nén backup `564 MB` & mở nhánh `feat/safelift3d-v8-6-beat-synced-cinema-demo`.
  - [x] **Phần 1:** `src/ui/demo/choreography/DemoPrewarmAndAntiCull.js` (`193L`) — pre-compile shader 1 lần, `frustumCulled=false` + `computeBoundingSphere()` toàn bộ cụm động STS/Xe/Cáp, khóa nét `DPR ∈ [1.0..1.25]`, `bloom >= 0.92`, `near = 0.25 / far >= 650`, shadow cap `<= 2048` trong Demo, O(1) BoundingSphere `0` `Box3.setFromObject` 60 Hz; kết hợp tối ưu zero-alloc `CableDynamicsXPBD._projectSelfCollision` & cập nhật xen kẽ `>=6` sợi xích trong Demo → đạt **`60.3 FPS` (Truck+STS)** & **`60.4 FPS` (Yard+H-Beam+Pipe)** (`maxFrameMs = 16.8 ms`).
  - [x] **Phần 2:** `src/ui/demo/choreography/DemoSmartOverlayScheduler.js` (`128L`) — tự đóng mọi popover v8.5, Show-Then-Hide 1 lớp TTL cứng `2.5–4.0 s`, sạch 100% lúc hạ 7 pha, phục hồi đúng ngữ cảnh `v8.5` khi `Esc`.
  - [x] **Phần 3:** `src/ui/demo/choreography/DemoBeatCinemaDirector.js` (`173L`) — thích ứng mọi tổ hợp random, cắt cảnh khớp phách Bass Beat (`minHoldSec >= 2.8 s`), Frustum-Fit `1.28×` toàn bộ tổ hợp (0 cắt cụt).
  - [x] **Phần 4:** `test/v86_beat_cinema_demo_and_anticull.test.js` (`3/3 PASS`), `e2e/v86_demo_fps_and_framing_audit.spec.js` (**PASS `60.3 / 60.4 FPS`**, 6 ảnh tại `artifacts/v86_demo_audit/`), `npm run test:physics` (`44/44`, `p95=2.956ms`), `npm run test:aaa` (`4/4`, `0` vi phạm), `v84`+`v85` E2E (`2/2 PASS`), `./scripts/auto_verify.ps1` (`6/6 PASS`, `112/112` Vitest).

---

## (Lưu trữ mốc trước) SafeLift3D v8.5 & v8.4

- **STATUS:** `MERGED TO main · TAGS stable-v8.5-smart-ui & stable-v8.4-twistlock-zero-offset` — **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:
  - [x] **v8.5:** Quy hoạch 3 vùng UI ngữ cảnh (`ContextualControlConsolidator.js`, `ui_design_tokens_v85.css`, `UI_CONTROL_INVENTORY_V85.md`), giảm `39–48%` số nút, `0px` chênh chiều cao, `0` lỗi tương phản WCAG AA (`>= 4.5:1`) trên cả Dark Studio & Light CAD.
  - [x] **v8.4:** SSOT `src/core/TwistlockAlignmentSolver.js` (`0.00 mm` ngang/dọc), ẩn 100% gù tĩnh trên 17 `.glb` rơ-moóc, 6/6 ảnh cận cảnh `artifacts/v84_twistlock_audit/`.

---

## (Lưu trữ mốc trước) SafeLift3D v8.3 — Realistic Chassis Landing & Spreader Interaction

- **STATUS:** `MERGED TO main (21060ad) · TAG stable-v8.3-chassis-landing · LIVE safelift3d.com` — **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:
  - [x] **Phần 1:** Lõi SI thuần `src/core/demo/ChassisLandingProfile.js` (`208L`, 0 DOM/Three.js) phân tách hạ bãi đất (4 pha) vs hạ rơ-moóc xương (7 pha + trễ quán tính 2-DOF `0.10–0.14 s` Headblock↔Container + Over-Travel Slack-Off + Landing Pin + Backlash + Separation Rebound).
  - [x] **Phần 2:** Nâng cấp `src/core/TrailerSuspensionPhysics.js` (`184L`) & `TrailerSuspensionVisualRig.js` (`161L`) hỗ trợ tải kép 2 giai đoạn `cargoMassKg + spreaderSeatedMassKg` (bánh khóa cứng `Y = 0`); dựng `src/rigging/StsLandingPinAndSlackController.js` (`179L`) + gắn hook `<= 4L` vào `StsSpreaderSeating.js` (`249L`) & `StsHeadblockAndTwistlock.js` (`240L`) chạy cho cả thao tác tay `/app/` lẫn Demo.
  - [x] **Phần 3:** Thêm góc máy `CHASSIS_BOLSTER_SIGHTLINE` (`DemoShotGrammar.js` `142L`, `<= 0.22 rad/s`, tôn trọng Mouse Override), 2 âm thanh Web Audio CC0 `steel_bolster_graze` & `landing_pin_seat` (`DemoMechanicalAudioCues.js` `198L`), cầu nối `ChassisLandingDemoBridge.js` (`227L`) + hook `<= 4L` vào `DemoStsAndParabolicRunner.js` (`238L`), `DemoSmoothTransitions.js` (`249L`) & `TraitDrivenDemoRunner.js` (`240L`).
  - [x] **Phần 4:** Kiểm chứng định lượng `test/physics_truth/l2_chassis_landing_interaction.test.js` (`178L`): `npm run test:physics` **44/44 PASS (`p95 = 3.219 ms <= 4.0 ms`)**, `npm run test:aaa` **4/4 PASS (0 vi phạm / 15 luật @ `1920×1080`)**, `./scripts/auto_verify.ps1` **6/6 PASS (110/110 Vitest + Build + Dist Hygiene)**, `LOCK_DIFF_FILES = 0`.

---

## (Lưu trữ mốc trước) SafeLift3D v8.2 — Production-Truth Bridge (Chặng 1–3: Pha 5A → 5G)

- **STATUS:** `MERGED TO main (86e7f00) · TAG stable-v8.2-production-truth · LIVE safelift3d.com` — **`[LOCK-01..06]` KHÓA CỨNG (`LOCK_DIFF_FILES = 0`)**:
  - [x] **Pha 5A:** Kiểm toán chống sửa ngưỡng (`V82_INTEGRITY_AUDIT.md`) + Determinism trình duyệt **`0/24` seed lệch** (`FINAL_V82` vs `FINAL_V82_R2`).
  - [x] **Pha 5B:** SSOT `src/core/ProductionColliderBuilder.js`, `l1_production_bridge.test.js` (`6/6 PASS`), Đo kép `V82_DUAL_PROBE_DIAGNOSTIC.md` (**`14/14` U1 = `0.0 mm`**), `0` contract 1-box thô trên `106/106` asset.
  - [x] **Pha 5C–5D:** Sửa gốc lệch Collider↔Mesh & `#8/#19/#101/#107`, sửa Oracle U3 Loại B được duyệt (`+6/-3L`) + Mutation Test `l4_oracle_u3_mutation.test.js` (`3/3 PASS`).
  - [x] **Pha 5F:** Benchmark cảnh nặng (`31` bodies, `p50 = 1.97 ms | p95 = 3.35 ms <= 4.0 ms`) + Chromium Intel Arc `workers=1` `1920×1080` (`52.2 FPS`).
  - [x] **Pha 5G:** Ablation 4 lớp vá (`V82_ABLATION_REPORT.md`): xóa `-87L` lớp vá chết/xung đột (`PhysicsAuthorityGuard.js`, `clampVehicleNodeAboveFloor`, gỡ hook `SolidCollisionGuard` khỏi Rapier).
  - [x] **Pha 5E:** Niêm phong & chạy **1 lần duy nhất** Sealed Holdout `201..224` (`sha256: ec4aa9aa...`, commit `9f34e1e`, code đóng băng `316fd53`, 0 sửa code sau khi chạy): Regression **`21/24 PASS`** · Pairwise **`30/55 ca chạy vật lý thật (25 ca hàng dự án mở rộng chưa có mô hình headless)`**, 30/30 ca đã chạy PASS · Sealed Holdout **`18/24 PASS`** (`AAA-U2 = 0`, `AAA-U4 = 0`).

---

## (Lưu trữ mốc trước) SafeLift3D v8.1 — Physics Truth & Self-Verifying Pipeline (Pha 0 → Pha 4)

- **STATUS:** `DONE (AWAITING FOUNDER FINAL SIGN-OFF BEFORE MERGING main)` — Nhánh `feat/safelift3d-v8-1-physics-truth`, **`[LOCK-01..06]` ĐÃ KHÓA CỨNG LẠI (`LOCK_DIFF_FILES = 0`)**:
  - **Pha 0:** Chẩn đoán gốc + tái hiện Rapier3D WASM (`auto_memory/PHYSICS_ROOT_CAUSE_V81.md`).
  - **Pha 1:** Kim tự tháp Headless Node `test/physics_truth/` L0–L4 (`BEFORE 16/28 → AFTER 30/30 PASS`, `auto_memory/PHYSICS_TRUTH_BASELINE_V81.md`).
  - **Pha 2:** Mở khóa có kiểm soát `[LOCK-01]` (Contact Manifolds thật, `collisionGroups/solverGroups`, `refreshMassProperties`, OOG 1:1), nướng `106/106` Physics Contracts SI (`scripts/bake_physics_colliders.mjs` + `physics:contract-gate`), khớp Twistlock P4 (`TwistlockJointConstraintBuilder.js`).
  - **Pha 3:** Gỡ kẹp recoil `12 kN`, 4 đế gù `+38 mm`, xóa 42 dòng vá giả ở `UniversalSolidColliderSync.js`, bỏ kẹp `state.H*0.5` & sửa API `SolidCollisionGuard.js`, đạt `28/28` Physics Truth & **khóa cứng lại `[LOCK-01]`**.
  - **Pha 4:** Cổng `npm run test:physics` (`p95 = 3.36 ms <= 4.0 ms`, `auto_memory/physics_report.md`, tích hợp vào `auto_verify.ps1`), `npm run replay <id>`, `npm run new:physics-feature <ten>`, `artifacts/v81_chaos_sheets/contact_sheet.html` (`108` PNG bền vững sau `test:aaa`), `npm run test:aaa` **4/4 PASS (0 vi phạm / 15 luật)**.

---

## (Lưu trữ mốc trước) SafeLift3D v8.0 — Emergent Single-Truth Physics

- **STATUS:** `DONE (AWAITING FOUNDER VISUAL SIGN-OFF BEFORE MERGING main)` — Đã triển khai trọn vẹn **Phương án 1** (không nới lỏng bất kỳ ngưỡng số học nào của Oracle/Fuzzer, `LOCK_DIFF_FILES = 0`): `./scripts/auto_verify.ps1` **5/5 PASS (101/101 Vitest + Build + Dist Hygiene)**, `npm run test:aaa` **4/4 PASS (0 vi phạm / 15 luật)**; 24-Seed Chaos Fuzzer giảm **-100%** `AAA-U2` (`2742 → 0`), **-92.9%** mẫu `AAA-U1` (`1874 → 133`), `AAA-U4 = 0`, `HOLDOUT 101..112`: `7/12 PASS (U2=0, U4=0)`. Dừng trước khi merge `main` chờ Founder kiểm tra mắt thường `test-results/v80_chaos_sheets/contact_sheet.html`.
- **Nhánh thực thi:** `feat/safelift3d-v8-0-emergent-physics-and-chaos-qa` (đã chốt sạch v7.5–v7.7 tại commit `20f94a2` và sao lưu `_BACKUPS_LOCAL/LIFTING PLAN SIMULATOR PRO-145015122026 (test - v8-0-emergent-physics-and-chaos-qa).zip`).
- **5 Luật Sắt Bất Khả Xâm Phạm:**
  1. **Khóa cứng `[LOCK-01..06]` (0 chạm tuyệt đối):** `src/core/physics-world/*`, `src/core/standards/*`, `firestore.rules`, `src/sim/manifest.js`, `src/utils/*`, `src/seo/mini_tools_engine.js`, `test/seo_mini_tools.test.js`. Dùng lại API sẵn có `registerDynamicEntity` & `collectBodyContactPairs` của `RiggingMultibodyBridge.js` từ tầng `src/rigging/`.
  2. **Physics Quarantine (`src/core/`):** Thuần SI (`m, kg, s, N, rad`), **0 DOM, 0 Three.js**.
  3. **Ngân sách dòng nghiêm ngặt (`< 240` dòng/file mới):** CẤM nhồi code vào các file sát trần (`AaaWatchdogRules.js`, `AaaSubMeshAndJointAuditor.js`, `TransportMultibodyPhysics.js`, `DemoSmoothTransitions.js`, `TrailerTwistlockVisuals.js`, `StsSpreaderSeating.js`, `BeamSolidDepenetration.js`, `DemoDirector.js`, `DynamicRuptureHandler.js`, `TwoWayCableCoupler.js`, `UnifiedPhysicsRuntime.js` `243L`, `StsUnifiedPhysicsAdapter.js`) và file cũ (`hoist_contacts.js`, `step_engine.js`, `flatrack_payload.js`, `draw_update.js`). Chỉ gắn hook delegate `<= 5` dòng.
  4. **Anti-Cheat (Đóng băng ngưỡng sau Pha 1):** Sau khi chạy xong Baseline Pha 1, `src/debug/AaaUniversalPhysicsOracle.js` và `e2e/v80_chaos_physics_fuzzer.spec.js` bị **ĐÓNG BĂNG NGƯỠNG** — CẤM nới ngưỡng, CẤM bỏ/đổi Seed FAIL.
  5. **Bắt buộc chứng minh BEFORE → AFTER & Xuất Contact Sheet (`1920×1080`):** Ghi trung thực lỗi BEFORE ở Pha 1 vào `auto_memory/CHAOS_PHYSICS_AUDIT_V80.md`; cuối Pha 4 xuất `test-results/v80_chaos_sheets/contact_sheet.html` + 12 Holdout Seeds (`101..112`) và **DỪNG trước khi merge `main`** chờ Founder soi mắt thường.

---

## Các bước thực thi MVP (7 Bước — `<= 3` file code/bước)

- [x] **Bước 1 (Pha 1A — Bộ Luật Phổ Quát Universal Physics Oracle, CHƯA sửa code app):**
  - Tạo **`src/debug/AaaUniversalPhysicsOracle.js` (`< 230L`, chỉ chạy khi `?aaa_probe=1`, 0% overhead thường):** Quét trực tiếp mọi thực thể 3D rắn đang `visible` theo **4 Luật Phổ Quát không phụ thuộc tên vật thể**:
    - `AAA-U1` (N×N Solid Interpenetration `> 12 mm`, loại trừ vùng khớp nối cơ khí hợp lệ: ma ní–tai cẩu, gù–lỗ ISO, Kingpin–Fifth-Wheel).
    - `AAA-U2` (Gravity-True Cable & Anti-Balloon: dây chùng `dist < 0.995*L0` phải bảo toàn cung `[0.985..1.015]*L0`, `tensionT === 0`, `lateralBulge <= 0.05*L0`, `midY < chordMidY`).
    - `AAA-U3` (Emergent Gravity & Anti-Teleport: vật động tự do phải rơi `vy < 0` đến khi chạm đỡ thật, không dịch chuyển `> 0.45 m/frame` hay tăng cơ năng vô cớ khi đứng yên).
    - `AAA-U4` (True Structural Destruction: vỏ hộp nguyên khối vùng va chạm phải tách/ẩn, mảnh ván văng có tỷ lệ `maxDim/minDim >= 3.5`, sinh trong `Box3` thùng gốc, `minY >= -0.008 m`).
  - Gắn hook delegate `<= 4` dòng vào **`src/debug/AaaSceneRealityWatchdog.js`** (`233L` → `<= 237L`).

- [x] **Bước 2 (Pha 1B — 24-Seed Chaos Fuzzer, Contact Sheet & Đo BASELINE BEFORE trung thực):**
  - Tạo **`e2e/v80_chaos_physics_fuzzer.spec.js` (`< 230L`)**: dùng `StochasticScenarioEngine` (Mulberry32 PRNG) sinh **24 tổ hợp ngẫu nhiên (`seed = 1..24`)** phủ chéo Container ISO (20/40/45ft, Tank, Flat Rack/Platform + OOG), Hàng Dự Án (`wooden_crate`, `pipe`, `transformer`, `car`), 6 bộ treo (`sts_spreader` Direct/Cable, `h_beam`, `modular_spreader`, `lifting_beam`, `basket_spreader`, `bridle_sling`), 4 bối cảnh (Bãi trống + đà kê, `trailer_to_ground`, `trailer_to_trailer`, `CONTAINER_TIPPER_40FT`) và hành động Chaos ngẫu nhiên (cắt 1–2 nhánh, thả rơi `3.5 m`, hạ nhanh dầm/STS đập nóc hàng, kéo quên mở `1/4`–`2/4` gù moóc, gió cấp 8 + CoG lệch). Hỗ trợ `CHAOS_SEED_START` & `CHAOS_SEED_COUNT` cho tập Holdout; chạy 4 worker Intel Arc `@ 1920×1080`, chụp 3 mốc (`Pre → Peak → Settled+2s`).
  - Tạo **`scripts/v80_contact_sheet_builder.mjs` (`< 160L`)**: gom shard JSON từ 4 worker xuất **`auto_memory/CHAOS_PHYSICS_AUDIT_V80.md`** và **`test-results/v80_chaos_sheets/contact_sheet.html`** (lưới 3 ảnh/Seed, viền Đỏ FAIL / Xanh PASS).
  - **Chạy Baseline trên code hiện tại** và ghi nhận nguyên văn bảng lỗi **BEFORE** vào `auto_memory/CHAOS_PHYSICS_AUDIT_V80.md`. **ĐÓNG BĂNG NGƯỠNG** Oracle & Fuzzer từ mốc này.

- [x] **Bước 3 (Pha 2A — Hợp Nhất 1 Thế Giới Va Chạm Rapier3D Thật, 0 chạm `[LOCK-01]`):**
  - Tạo **`src/rigging/UniversalSolidColliderSync.js` (`< 235L`)** gọi `registerDynamicEntity` & `collectBodyContactPairs` sẵn có trên `RiggingMultibodyBridge`:
    - Dựng Compound Collider 1:1 cho **H-Beam** (3 thanh chữ H), **Flat Rack U-frame** (sàn + 2 vách dựng) + **OOG RigidBody độc lập** (ma sát Coulomb + Breakable Joint), **STS / OHF / Modular / Lifting / Basket** (thân dầm + 4 chân gù), và **Trailer/Tractor A/B** trong cùng 1 Rapier3D World.
  - Gắn hook delegate `<= 5` dòng vào **`src/rigging/UnifiedPhysicsRuntime.js`** (`243L` → `<= 248L`).

- [x] **Bước 4 (Pha 2B — Khóa Quyền Ghi Đơn Nguồn `physicsAuthority = 'rapier'` & Demo Zero-Teleport):**
  - Bổ sung khóa `physicsAuthority = 'rapier'` (qua module điều phối gọn `src/rigging/PhysicsAuthorityGuard.js` `< 150L` + hook `<= 4` dòng tại `hoist_contacts.js`, `step_engine.js`, `flatrack_payload.js`) để khi xảy ra `dynamic_event` / Sandbox 6-DOF, bộ giải cũ tuyệt đối không ghi đè `position/quaternion` lên Cargo, Beam hay OOG Payload.
  - Đảm bảo Demo & Failure Lab (`PhysicsDrivenDemoAdapter.js`, `FailureLabController.js`) chỉ lái `hookTarget` + đóng/mở gù (0 dịch chuyển cưỡng bức `cargo.position` xuyên vật cản).

- [x] **Bước 5 (Pha 3A — Diệt Tận Gốc Cáp Phình Ngang Quả Bóng Bay):**
  - Nâng cấp **`src/rigging/SlackCatenaryArc.js`** (`<= 235L`) và **`src/rigging/CableArcLengthGuard.js`** (`<= 180L`): ràng buộc mọi dây chùng nằm trong mặt phẳng thẳng đứng trọng lực `(0, -1, 0)` qua `P_A, P_B` (chỉ lệch ngang khi cấn vỏ kiện hàng thật), `lateralBulge <= 0.05 * L0`, `midY < chordMidY`, cung $\in [0.985 \cdot L_0, 1.012 \cdot L_0]$, `tensionT === 0`, phần dây dư trải mượt trên bề mặt đỡ (`P_i.y >= supportY + cableRadius`).

- [x] **Bước 6 (Pha 3B — Thùng Gỗ Lắp Ghép Đa Mảnh & Phá Hủy Theo Xung Lực Tiếp Xúc Thật):**
  - Tạo **`src/rigging/destruction/DestructibleCrateAssembler.js` (`< 230L`)**: lắp ghép thùng gỗ (`wooden_crate` & thùng gỗ OOG) khít `0 mm` ngay từ Frame 0 gồm `bottom_skid_pallet`, `left_hull_half`, `right_hull_half`, `top_lid_panels`, `steel_straps`, `inner_machinery_core` (mô-tơ/bơm PBR nằm sẵn bên trong) + Reset khép khít `0 mm`.
  - Nâng cấp **`WoodenCrateShatterPhysics.js` (`< 225L`)** + **`CrateShatterGeometryHelper.js` (`< 180L`)**: kích hoạt 100% từ xung lực thật qua `collectBodyContactPairs` (`v_impact >= 2.2 m/s` hoặc lực đè `>= 35 kN` từ sàn, STS/H-Beam rơi đè, cạnh moóc) tại đúng `(contactPoint, contactNormal)` → tách bật 2 nửa vỏ `left_hull_half`/`right_hull_half`, văng **16–24 thanh ván dài gãy nhọn** (`0.65–1.45 m × 0.14 m × 0.025 m`, `aspect >= 4.0`), đai thép bung cong + mây bụi mùn cưa tan trong `1.4 s`.
  - Đồng bộ **`ContainerDoorBurstPhysics.js` (`< 235L`)**, **`BreakableJointFracture.js` (`< 210L`)** & **`StructuredDestructionCoordinator.js` (`< 195L`)** nhận đúng hướng/độ lớn xung lực tiếp xúc thật từ `collectBodyContactPairs`.

- [x] **Bước 7 (Pha 4 — Kiểm Chứng Toàn Diện BEFORE vs AFTER + 12 Holdout Seeds + Contact Sheet):**
  - Chạy lại **24-Seed Chaos Fuzzer (`seed = 1..24`)** (`12/24 PASS`, `AAA-U1` giảm **-92.9%** mẫu, `AAA-U2` giảm **-100%** về `0`, `AAA-U4 = 0`) & **12 Holdout Seeds (`101..112`)** (`7/12 PASS`, `AAA-U2 = 0`, `AAA-U4 = 0`).
  - Chạy **`npm run test:aaa`** (`4/4 PASS`, `0` vi phạm `1920×1080` trên 15 luật) và **`./scripts/auto_verify.ps1`** (**5/5 PASS**, đủ `101/101` Vitest, `LOCK_DIFF_FILES = 0`).
  - Xuất lại `auto_memory/CHAOS_PHYSICS_AUDIT_V80.md` & `test-results/v80_chaos_sheets/contact_sheet.html`, cập nhật `CONTEXT.md`, `STATE.md`, `SYSTEM_3D_SPECS_AND_LINKING_SPEC.md`, chạy `auto_log.ps1`, `auto_map.ps1`, `auto_handoff.ps1` rồi **DỪNG trước khi merge `main`** trình Founder soi mắt thường.

---

## Bổ sung sau (v8.1+)
- Bộ phát lại sự cố (Chaos Seed Replay Toolbar) ngay trên `/app/` để Founder nhập số Seed bất kỳ xem lại chuyển động chậm `0.25×` từng khung hình va chạm.
