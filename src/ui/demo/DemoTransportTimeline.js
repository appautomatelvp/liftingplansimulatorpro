// @purpose: 3 Kịch bản Showreel Demo Điện ảnh v5.6 trọn vẹn chu trình Gắp–Chuyển–Hạ–Khóa Gù (38–40s, 0° nền phẳng, 0 cắt cáp trên nóc xe)

export const DEMO_TRANSPORT_CHAPTERS_T2T = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Toàn Cảnh 2 Đoàn Xe A–B', en: 'Act 1 · Dual Rig A–B Overview' },
  { id: 'unlock', tSec: 5.0, vi: 'Hồi 2 · Mở Khóa 4/4 Gù Xe A', en: 'Act 2 · Unlock 4/4 Rig A Twistlocks' },
  { id: 'lift', tSec: 10.0, vi: 'Hồi 3 · Nhấc Tách & Thông Số 3D', en: 'Act 3 · Lift-Off & 3D Tech Overlays' },
  { id: 'transfer', tSec: 17.0, vi: 'Hồi 4 · Bay Bám Sang Làn Xe B', en: 'Act 4 · Chase-Track Transfer to Rig B' },
  { id: 'touchdown', tSec: 24.0, vi: 'Hồi 5 · Hạ Đặt Khít 0 mm Lên Xe B', en: 'Act 5 · Precision 0 mm Touchdown on Rig B' },
  { id: 'lock', tSec: 31.0, vi: 'Hồi 6 · Khóa 4/4 Gù An Toàn Xe B', en: 'Act 6 · Lock 4/4 Rig B Twistlocks' },
  { id: 'outro', tSec: 36.0, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Hero Crane-Out Outro' }
]);

export const DEMO_TRAILER_TO_TRAILER_CUES = Object.freeze([
  {
    tSec: 0.0, chapter: 0, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.23, distMult: 1.38, dollyToMult: 1.06, dollyDurSec: 4.8, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · SANG TẢI XE A → XE B — QUÉT TOÀN CẢNH 2 ĐOÀN XE SONG SONG TRÊN BÃI PHẲNG 0.0°',
    en: 'ACT 1 · RIG A → RIG B TRANSFER — DUAL TRACTOR-TRAILER HERO SWEEP ON FLAT 0.0° QUAY',
    action: 'cinemaReveal',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tSec: 5.0, chapter: 1, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.24, distMult: 0.34, focusMode: 'twistlock', focusRigId: 'A',
    vi: '🔓 HỒI 2 · CẬN CẢNH MỞ 4/4 GÙ TWISTLOCK XE A (90° → 0°) & XÁC NHẬN XE B ĐANG MỞ CHỜ',
    en: '🔓 ACT 2 · MACRO UNLOCK 4/4 TWISTLOCKS ON RIG A (90° → 0°) & VERIFY RIG B READY',
    action: 'transportUnlockTwistlocks',
    params: { rigId: 'A', ensureTargetOpenRigId: 'B' }
  },
  {
    tSec: 10.0, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: 1, yawRate: 0.11, pitchTarget: 0.34, distMult: 1.08, focusMode: 'rig',
    vi: '⚡ HỒI 3 · NHỚM CĂNG CÁP S-CURVE + VÉC-TƠ LỰC 3D, CUNG GÓC SLING & THƯỚC CAO ĐỘ',
    en: '⚡ ACT 3 · S-CURVE PRE-TENSION + LIVE 3D FORCE VECTORS, SLING ANGLE & ELEVATION RULER',
    action: 'pretensionSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true, ruler: true, cog: true, durationSec: 2.2 }
  },
  {
    tSec: 12.4, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'follow', pitchTarget: 0.32, distMult: 1.08, focusMode: 'cargo',
    vi: '▶ NHẤC TÁCH CONTAINER KHỎI XE A (+3.2 m) — ĐẦU KÉO & MOÓC A ĐỨNG YÊN Y = 0.00 m',
    en: '▶ CLEAN LIFT-OFF FROM RIG A (+3.2 m) — TRACTOR & TRAILER A STATIONARY AT Y = 0.00 m',
    action: 'trialLiftSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true, durationSec: 4.0 }
  },
  {
    tSec: 17.0, chapter: 3, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.28, distMult: 0.98, focusMode: 'cargo',
    vi: '🎥 HỒI 4 · BAY BÁM CONTAINER SANG LÀN XE B — CHUYỂN ĐỘNG ÊM ÁI, 0 mm VA CHẠM',
    en: '🎥 ACT 4 · CHASE-TRACK TRANSFER ACROSS TO RIG B — ZERO COLLISION, ZERO SWAY',
    action: 'transportTransferToTarget',
    params: { clearFirst: true, durSec: 6.4 }
  },
  {
    tSec: 24.0, chapter: 4, camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle', targetYaw: 0.56, pitchTarget: 0.22, distMult: 0.70, focusMode: 'touchdown', focusRigId: 'B',
    vi: '🎯 HỒI 5 · GÓC THẤP CHÍNH XÁC — HẠ ĐẶT CONTAINER CHẠM KHÍT 0 mm LÊN 4 GÙ XE B',
    en: '🎯 ACT 5 · PRECISION LOW ANGLE — SEATING CONTAINER FLUSH (0 mm) ONTO RIG B BOLSTERS',
    action: 'transportPrecisionSetDown',
    params: { rigId: 'B', durSec: 6.0 }
  },
  {
    tSec: 31.0, chapter: 5, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.76, pitchTarget: 0.24, distMult: 0.34, focusMode: 'twistlock', focusRigId: 'B',
    vi: '🔒 HỒI 6 · CẬN CẢNH KHÓA CHẶT 4/4 GÙ TWISTLOCK TRÊN XE B (0° → 90°) — ĐÃ KHÓA AN TOÀN!',
    en: '🔒 ACT 6 · MACRO LOCKING ALL 4/4 TWISTLOCKS ON RIG B (0° → 90°) — SECURED FOR TRANSIT!',
    action: 'transportRelockTwistlocks',
    params: { rigId: 'B' }
  },
  {
    tSec: 36.0, chapter: 6, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.07, pitchTarget: 0.40, distMult: 1.46, focusMode: 'rig',
    vi: '✨ HOÀN TẤT CHU TRÌNH SANG TẢI XE A → XE B · SAFELIFT3D DIGITAL TWIN',
    en: '✨ RIG A → RIG B TRANSFER COMPLETE · SAFELIFT3D DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, rainMmH: 0 }
  }
]);

export const DEMO_TRANSPORT_CHAPTERS_T2G = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Toàn Cảnh Xe A & Bãi Hạ', en: 'Act 1 · Rig A & Drop Pad Overview' },
  { id: 'unlock', tSec: 5.0, vi: 'Hồi 2 · Mở 4/4 Gù Xe A', en: 'Act 2 · Unlock 4/4 Rig A Twistlocks' },
  { id: 'lift', tSec: 10.0, vi: 'Hồi 3 · Nhấc Tách & Véc-tơ Lực', en: 'Act 3 · Lift-Off & Tech Vectors' },
  { id: 'transfer', tSec: 17.0, vi: 'Hồi 4 · Bay Bám Sang Bãi Bê Tông', en: 'Act 4 · Chase-Track to Concrete Pad' },
  { id: 'touchdown', tSec: 24.0, vi: 'Hồi 5 · Hạ Đặt Khít Sàn Y = 0.00 m', en: 'Act 5 · Flush Touchdown Y = 0.00 m' },
  { id: 'verify', tSec: 31.0, vi: 'Hồi 6 · Kiểm Tra Bãi An Toàn', en: 'Act 6 · Ground Pad Verification' },
  { id: 'outro', tSec: 34.5, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Hero Crane-Out Outro' }
]);

export const DEMO_TRAILER_TO_GROUND_CUES = Object.freeze([
  {
    tSec: 0.0, chapter: 0, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.23, distMult: 1.36, dollyToMult: 1.04, dollyDurSec: 4.8, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · DỠ HÀNG XE A → MẶT ĐẤT — TOÀN CẢNH ĐOÀN XE & Ô BÃI HẠ PHẲNG 0.0°',
    en: 'ACT 1 · RIG A → GROUND DISCHARGE — FLEET & DROP PAD ON FLAT 0.0° QUAY',
    action: 'cinemaReveal',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tSec: 5.0, chapter: 1, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.24, distMult: 0.34, focusMode: 'twistlock', focusRigId: 'A',
    vi: '🔓 HỒI 2 · CẬN CẢNH MỞ 4/4 GÙ TWISTLOCK XE A (90° → 0°) TRƯỚC KHI NHẤC HÀNG',
    en: '🔓 ACT 2 · MACRO UNLOCKING 4/4 TWISTLOCKS ON RIG A (90° → 0°) BEFORE LIFT',
    action: 'transportUnlockTwistlocks',
    params: { rigId: 'A' }
  },
  {
    tSec: 10.0, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: 1, yawRate: 0.11, pitchTarget: 0.34, distMult: 1.06, focusMode: 'rig',
    vi: '⚡ HỒI 3 · NHỚM CÁP S-CURVE + VÉC-TƠ LỰC 3D, CUNG GÓC SLING & THƯỚC CAO ĐỘ',
    en: '⚡ ACT 3 · S-CURVE PRE-TENSION + LIVE 3D FORCE VECTORS, ANGLE GIZMO & RULER',
    action: 'pretensionSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true, ruler: true, durationSec: 2.2 }
  },
  {
    tSec: 12.4, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'follow', pitchTarget: 0.32, distMult: 1.06, focusMode: 'cargo',
    vi: '▶ NHẤC TÁCH CONTAINER KHỎI RƠ-MOÓC — ĐẦU KÉO & MOÓC ĐỨNG YÊN Y = 0.00 m',
    en: '▶ CLEAN LIFT-OFF FROM CHASSIS — TRACTOR & TRAILER STATIONARY AT Y = 0.00 m',
    action: 'trialLiftSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true, durationSec: 4.0 }
  },
  {
    tSec: 17.0, chapter: 3, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.28, distMult: 0.96, focusMode: 'cargo',
    vi: '🎥 HỒI 4 · BAY BÁM CONTAINER SANG Ô BÃI HẠ BÊ TÔNG — 0 mm VA CHẠM',
    en: '🎥 ACT 4 · CHASE-TRACK TRANSFER OVER CONCRETE SET-DOWN PAD',
    action: 'transportTransferToTarget',
    params: { clearFirst: true, durSec: 6.4 }
  },
  {
    tSec: 24.0, chapter: 4, camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle', targetYaw: 0.56, pitchTarget: 0.22, distMult: 0.68, focusMode: 'touchdown',
    vi: '🎯 HỒI 5 · GÓC THẤP CHÍNH XÁC — HẠ ĐẶT CONTAINER CHẠM KHÍT SÀN BÊ TÔNG Y = 0.00 m',
    en: '🎯 ACT 5 · PRECISION LOW ANGLE — SEATING FLUSH ON CONCRETE PAD Y = 0.00 m',
    action: 'transportPrecisionSetDown',
    params: { targetSupportY: 0, durSec: 6.0 }
  },
  {
    tSec: 31.0, chapter: 5, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: -1, yawRate: 0.09, pitchTarget: 0.30, distMult: 1.02, focusMode: 'cargo',
    vi: '✅ HỒI 6 · HOÀN TẤT HẠ ĐẶT AN TOÀN — 0 mm LÚN SÀN, SẴN SÀNG THÁO MÓC',
    en: '✅ ACT 6 · SAFE GROUND SET-DOWN VERIFIED — 0 mm FLOOR PENETRATION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, ruler: true }
  },
  {
    tSec: 34.5, chapter: 6, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.07, pitchTarget: 0.42, distMult: 1.44, focusMode: 'rig',
    vi: '✨ HOÀN TẤT DỠ HÀNG XE → BÃI · SAFELIFT3D DIGITAL TWIN',
    en: '✨ TRAILER-TO-GROUND COMPLETE · SAFELIFT3D DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, rainMmH: 0 }
  }
]);

export const DEMO_TRANSPORT_CHAPTERS_G2T = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Hàng Dưới Bãi & Xe A Chờ Đón', en: 'Act 1 · Ground Cargo & Rig A Waiting' },
  { id: 'verify', tSec: 5.0, vi: 'Hồi 2 · Kiểm Tra 4/4 Gù Xe A Đang Mở', en: 'Act 2 · Verify Rig A 4/4 Open' },
  { id: 'lift', tSec: 9.0, vi: 'Hồi 3 · Nhấc Khỏi Bãi & Véc-tơ Lực', en: 'Act 3 · Ground Lift-Off & Tech Vectors' },
  { id: 'transfer', tSec: 16.0, vi: 'Hồi 4 · Bay Bám Căn Tâm 4 Gù Xe A', en: 'Act 4 · Chase-Track Over Rig A Bolsters' },
  { id: 'touchdown', tSec: 23.0, vi: 'Hồi 5 · Hạ Đặt Khít 0 mm Lên Xe A', en: 'Act 5 · Precision 0 mm Seat on Rig A' },
  { id: 'lock', tSec: 30.0, vi: 'Hồi 6 · Khóa 4/4 Gù An Toàn Xe A', en: 'Act 6 · Lock 4/4 Rig A Twistlocks' },
  { id: 'outro', tSec: 34.5, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Hero Crane-Out Outro' }
]);

export const DEMO_GROUND_TO_TRAILER_CUES = Object.freeze([
  {
    tSec: 0.0, chapter: 0, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.23, distMult: 1.36, dollyToMult: 1.04, dollyDurSec: 4.8, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · XẾP HÀNG MẶT ĐẤT → XE A — KIỆN HÀNG DƯỚI BÃI & ĐOÀN XE CHỜ TIẾP NHẬN',
    en: 'ACT 1 · GROUND → RIG A LOADING — GROUND CARGO & RECEIVING CHASSIS READY',
    action: 'cinemaReveal',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tSec: 5.0, chapter: 1, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.24, distMult: 0.34, focusMode: 'twistlock', focusRigId: 'A',
    vi: '🔓 HỒI 2 · CẬN CẢNH XÁC NHẬN 4/4 GÙ TWISTLOCK XE A ĐANG MỞ (0°) SẴN SÀNG ĐÓN HÀNG',
    en: '🔓 ACT 2 · MACRO CHECK: ALL 4/4 TWISTLOCKS ON RIG A OPEN (0°) READY FOR LOADING',
    action: 'transportUnlockTwistlocks',
    params: { rigId: 'A' }
  },
  {
    tSec: 9.0, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: 1, yawRate: 0.11, pitchTarget: 0.34, distMult: 1.06, focusMode: 'rig',
    vi: '⚡ HỒI 3 · NHỚM CÁP S-CURVE & NHẤC CONTAINER RỜI MẶT ĐẤT + THÔNG SỐ LỰC 3D',
    en: '⚡ ACT 3 · S-CURVE PRE-TENSION & GROUND LIFT-OFF + 3D FORCE VECTORS',
    action: 'pretensionSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true, ruler: true, durationSec: 2.0 }
  },
  {
    tSec: 11.2, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'follow', pitchTarget: 0.32, distMult: 1.06, focusMode: 'cargo',
    vi: '▶ NÂNG VƯỢT CAO ĐỘ MẶT MOÓC XE A (+3.4 m) — CÂN BẰNG TUYỆT ĐỐI 0.0°',
    en: '▶ HOISTING CLEAR OF RIG A DECK (+3.4 m) — PERFECT 0.0° BALANCE',
    action: 'trialLiftSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true, durationSec: 4.2 }
  },
  {
    tSec: 16.0, chapter: 3, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.28, distMult: 0.96, focusMode: 'cargo',
    vi: '🎥 HỒI 4 · BAY BÁM CONTAINER CĂN THẲNG TÂM 4 GÙ RƠ-MOÓC XE A (SAI SỐ <= 3 mm)',
    en: '🎥 ACT 4 · CHASE-TRACK ALIGNING OVER RIG A BOLSTER CENTER (<= 3 mm)',
    action: 'transportTransferToTarget',
    params: { clearFirst: true, durSec: 6.4 }
  },
  {
    tSec: 23.0, chapter: 4, camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle', targetYaw: 0.56, pitchTarget: 0.22, distMult: 0.68, focusMode: 'touchdown', focusRigId: 'A',
    vi: '🎯 HỒI 5 · GÓC THẤP CHÍNH XÁC — HẠ ĐẶT CONTAINER KHỚP 0 mm LÊN 4 GÙ XE A',
    en: '🎯 ACT 5 · PRECISION LOW ANGLE — SEATING CONTAINER FLUSH (0 mm) ONTO RIG A',
    action: 'transportPrecisionSetDown',
    params: { rigId: 'A', durSec: 6.2 }
  },
  {
    tSec: 30.0, chapter: 5, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.76, pitchTarget: 0.24, distMult: 0.34, focusMode: 'twistlock', focusRigId: 'A',
    vi: '🔒 HỒI 6 · CẬN CẢNH KHÓA CHẶT 4/4 GÙ TWISTLOCK XE A (0° → 90°) — SẴN SÀNG XUẤT BÃI!',
    en: '🔒 ACT 6 · MACRO LOCKING 4/4 TWISTLOCKS ON RIG A (0° → 90°) — READY TO DISPATCH!',
    action: 'transportRelockTwistlocks',
    params: { rigId: 'A' }
  },
  {
    tSec: 34.5, chapter: 6, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.07, pitchTarget: 0.42, distMult: 1.44, focusMode: 'rig',
    vi: '✨ HOÀN TẤT XẾP HÀNG BÃI → XE A · SAFELIFT3D DIGITAL TWIN',
    en: '✨ GROUND-TO-TRAILER COMPLETE · SAFELIFT3D DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, rainMmH: 0 }
  }
]);
