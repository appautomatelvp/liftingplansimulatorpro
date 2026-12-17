# KẾ HOẠCH TRIỂN KHAI `[LENH_DONG_DOI_AI_WEB]` CHẶNG 3/3 — ĐẠO DIỄN DEMO 80%–85% BAO QUÁT TOÀN CẢNH ĐẢO HƯỚNG MƯỢT (`40°–48°`) & TỐI ĐA 15%–20% TRUNG CẬN (`>= 4.0m–7.0m`) + CHỐT E2E
STATUS: ACTIVE
BRANCH: `feat/safelift3d-natural-quay-cable-bearing-zero-jitter` (nối tiếp Chặng 2/3 `762379c`)
QUY TẮC: Khóa cứng `[LOCK-01..06]` (`LOCK_DIFF_FILES = 0`), không sửa `.glb`/`.obj` (`106/106 calibrationHash`), `src/core/demo/* < 240L` (0 Three.js/DOM), các file sửa `<= 245L` (`BeatSyncedShotSequencer.js <= 242L`), giữ nguyên 15 luật AAA Oracle/Watchdog & `p95 <= 4.0ms`.

---

## BƯỚC 0 — Backup & Ghi Sổ Quyết Định
- [ ] Chạy `auto_backup.ps1 -FeatureName "v96_chang3_wide80_director_e2e_final"`.
- [ ] Cập nhật `auto_memory/PLAN.md` & tạo `auto_memory/DECISIONS.md` ghi chốt chuẩn quay mới của Founder.

## BƯỚC 1 — Core Thuần SI: Bao Quát 80%–85% & Đảo Hướng 45°–120° (`src/core/demo/`)
- [ ] `src/core/demo/DemoMasterEnvelopeSolver.js` (`< 185L`): khóa `MASTER_WIDE_FOV_RANGE` `[40°, 48°]` (`defaultFov = 44`), `TELEPHOTO_FOV_RANGE` `[32°, 40°]`, `TELEPHOTO_MIN_SURFACE_CLEARANCE_M = 3.6`, `MEDIUM_CLOSE_MIN_DISTANCE_M = 4.2` (`solveTelephotoInsertPose` luôn `>= 4.2m`, không bao giờ `< 3.5m`).
- [ ] `src/core/demo/StudioDirectorArchetypes.js` (`< 230L`): bổ sung `WIDE_OVERVIEW_MOVEMENTS` (`HERO_WIDE_ESTABLISHING`, `WIDE_DIAGONAL_DOLLY`, `WIDE_HIGH_OVERVIEW`), 6 phong cách đều đạt `81.7%–85.0%` góc bao quát toàn cảnh (FOV `40°–48°`), đảo phương vị `50°–114°` mỗi bước cắt phủ 4 góc phần tư, chỉ chèn `1–2` cảnh trung cận đắt giá (`closeShotIndices` cách nhau `>= 4` cảnh bao quát, chọn qua `pickSignatureInsertAnchor` lọc theo DNA).

## BƯỚC 2 — Bộ Giải Cự Ly Trung Cận `>= 4.2m`, 3 Chuyển Động Bao Quát & Sequencer (`src/ui/demo/`)
- [ ] `src/ui/demo/studio/StudioSightlineAndOcclusionSolver.js` (`< 205L`): nâng sàn `computeMotivatedShotDistance` lên `>= 4.2m` (`25%–35%` khung hình), ưu tiên góc lệch `45°–120°` trong `solveBestSightline`.
- [ ] `src/ui/demo/studio/StudioCameraRigMovements.js` (`< 215L`): thêm `WIDE_DIAGONAL_DOLLY` & `WIDE_HIGH_OVERVIEW` (`40°–48°`), kẹp cứng `MIN_CLOSEUP_CAMERA_DIST_M = 4.05m` cả trong `evaluateStudioMovementPose` lẫn hậu-damping hình cầu tại `applyPoseToCamera`.
- [ ] `src/ui/demo/studio/BeatSyncedShotSequencer.js` (`<= 242L`) & `src/ui/demo/choreography/DemoBeatCinemaDirector.js` (`< 130L`): xử lý đồng nhất cả 3 kiểu bao quát (`isWide = isWideOverviewMovement`), giải `widePose` theo đúng `activeAzimuthRad` mới sau Raycast, đo `minCloseUpDistanceM`, `wideShotCountRatio`, `closeUpShotCount`, `minWideGapBetweenCloseUps`.

## BƯỚC 3 — Cập Nhật Unit Test & E2E (`v86`, `v87`, `v93`)
- [ ] `test/v87_beat_grid_and_master_envelope.test.js`, `test/v93_studio_demo_dna_and_6archetypes.test.js`, `test/v86_beat_cinema_demo_and_anticull.test.js`: khóa bất biến `wideRatio` `0.80..0.86`, `closeUpShotCount` `1..2`, `minWideGapBetweenCloseUps >= 3`, `minCloseUpDistanceM >= 3.8`, `45°..120°` đảo hướng.
- [ ] `e2e/v93_studio_demo_cinematography_audit.spec.js` & `e2e/v86_demo_fps_and_framing_audit.spec.js`: đo trực tiếp `minCamDistM >= 3.8m`, `wideRatio >= 0.80`, `closeUpShotCount <= 2`, kiểm chứng cảnh Trung Cận sống & góc Wide NDC `<= 0.92`, `FPS >= 50` @ 1080p.

## BƯỚC 4 — Nghiệm Thu Toàn Diện & Khép Vòng Đồng Đội
- [ ] Chạy PASS 100%: Vitest mục tiêu, E2E tuần tự (`e2e/v93`, `e2e/v86`, `e2e/v95`, `e2e/v91` @ 1080p), soi ảnh PNG thực tế, `npm run test:physics`, `npm run test:aaa`, `auto_done.ps1` & `npm run sync:gemini`.
