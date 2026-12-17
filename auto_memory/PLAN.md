# PLAN — SafeLift3D v9.9.1 (Sửa 6 Lỗi Mặt Nước/Đường Chân Trời, Cọc Bích ULCV, Rung Cáp Demo, Tua Ánh Sáng, Gù Giữa Twin/Tandem STS & Trọng Trường Moóc Khóa Gù)

STATUS: COMPLETED
BRANCH: feat/safelift3d-natural-quay-cable-bearing-zero-jitter

## Tổng quan 5 Chặng (Checkpointed Execution)
- [x] **Chặng 1:** Nâng cấp mặt nước cầu cảng + xóa cắt thẳng đường chân trời (`fogT -> 1.0`, `colorspace_fragment`, sync sương mù/bầu trời động mỗi khung hình) & lắp 19 cọc bích thép đúc đôi ULCV cách nhau `20.0 m` dọc mép cầu cảng (`PortQuayWaterfrontRig.js`, `MaritimeWaterAndBollardHelper.js`, `GroundHorizonFade.js`, `TechGridFloor.js`, `WorldEnvironmentBuilder.js`, `MainAnimationLoop.js`).
- [x] **Chặng 2:** Diệt 100% rung/vung vẩy cáp khi đứng yên hoặc đảo góc quay Demo (`draw_update.js`, `SlingPerfHelper.js`, `DemoRiggingCoherenceSync.js`) & mượt hóa 60 FPS tua ánh sáng Hồi 1 (`DemoDirector.js`, `DemoTimeLapseSky.js`).
- [x] **Chặng 3:** Khóa đồng bộ cặp `stsTwinLift` ↔ `stsIsoMode` cho chế độ Twin-Lift & Tandem STS để cụm gù giữa (`Twin_Drop_Box`) sập khít `0.000 m` vào lỗ Corner Casting 20ft và dập lỗ gù chuẩn trên vỏ container (`StsTwinCargoSyncHelper.js`, `IsoContainerCatalog.js`, `StsSpreaderMeshBuilder.js`, `shell_rebuild.js`, `StsSuiteControlsUi.js`, `SmartRiggingDockController.js`).
- [x] **Chặng 4:** Sửa đúng hướng đòn bẩy fifth-wheel & trọng tâm trục sau moóc 3 trục (`TransportPhysicsProfile.js`, `TransportMultibodyPhysics.js`, `TwistlockJointConstraintBuilder.js`, `InextensibleCableGuard.js`, `StsUnifiedPhysicsAdapter.js`) để khi kéo khóa gù đầu kéo–moóc, đuôi nặng 3 trục trĩu xuống tự nhiên theo trọng lực.
- [x] **Chặng 5 (Kiểm chứng & Khóa sổ):** Bổ sung `test/v991_waterfront_bollards_twin_sts_demo_and_trailer_pitch.test.js`, E2E `e2e/v991_founder_6defects_visual_proof.spec.js` (PASS & soi đủ 4 ảnh 1920x1080), chạy đủ 6 Cổng kiểm định (`136/136` files, `723/723` tests, `106/106` contracts, `46/46` L0–L4, `55/55` Pairwise, `p95 = 3.304ms`, build + `check:dist` + E2E xanh), commit sạch (0 `[LOCK-01..06]`) & đồng bộ bộ nhớ.
