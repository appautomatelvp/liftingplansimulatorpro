// @purpose: Kịch bản Showreel Demo v5.5 Zero-Rebuild (0° nền phẳng tuyệt đối — Bỏ nền dốc; 2 nhánh thông minh: Bãi trống & Tương thích Xe Đầu kéo/Rơ-moóc)

export const DEMO_CHAPTERS = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Cinema Reveal', en: 'Act 1 · Cinema Reveal' },
  { id: 'cad', tSec: 19.0, vi: 'Hồi 2 · CAD & Chi Tiết', en: 'Act 2 · CAD & Detail' },
  { id: 'site', tSec: 38.0, vi: 'Hồi 3 · Bãi Phẳng & Nhấc Thử', en: 'Act 3 · Flat Yard & Trial Lift' },
  { id: 'storm', tSec: 57.0, vi: 'Hồi 4 · Gió Mưa & Đong Đưa', en: 'Act 4 · Wind/Rain & Sway' },
  { id: 'rupture', tSec: 77.2, vi: 'Hồi 5 · Cắt 1 Nhánh Cáp 6-DOF', en: 'Act 5 · Controlled 1-Sling Rupture' },
  { id: 'climax', tSec: 98.5, vi: 'Hồi 6 · Hồi Phục 100%', en: 'Act 6 · 100% Safe Recovery' },
  { id: 'outro', tSec: 136.0, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Crane-Out Outro' }
]);

/** Mode A — Open Flat Yard (slopeDeg === 0 throughout, controlled single-sling cut + 3.0s inspect + 100% heal). */
export const DEMO_CUES = Object.freeze([
  {
    tSec: 0.0, chapter: 0, camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.28, distMult: 1.85, dollyToMult: 1.04, dollyDurSec: 18.8, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · CINEMA REVEAL — TIME-LAPSE ÁNH SÁNG CẢNG TỪ BÌNH MINH ĐẾN HOÀNG HÔN',
    en: 'ACT 1 · CINEMA REVEAL — DAWN-TO-DUSK PORT LIGHTING TIME-LAPSE',
    action: 'cinemaReveal',
    params: { clearFirst: true, preset: 'dark_studio', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tSec: 19.0, chapter: 1, camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.30, distMult: 1.14, focusMode: 'rig',
    vi: 'HỒI 2 · NÉT VẼ KHUNG KỸ THUẬT CAD EDGES — ĐỘ CHÍNH XÁC HÌNH HỌC 3D',
    en: 'ACT 2 · TECHNICAL CAD FEATURE EDGES — 3D GEOMETRIC PRECISION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, preset: 'dark_studio', cad: true }
  },
  {
    tSec: 23.0, chapter: 1, camMode: 'fly', orbitDir: -1, yawRate: 0.11, pitchTarget: 0.28, distMult: 1.14, focusMode: 'rig',
    vi: 'SOI XUYÊN X-RAY & CHIẾU TRỌNG TÂM CoG TRONG KHÔNG GIAN 3D',
    en: 'X-RAY STRUCTURAL VIEW & 3D CENTRE OF GRAVITY (CoG) PROJECTION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, xray: true, cog: true }
  },
  {
    tSec: 26.0, chapter: 1, camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.32, distMult: 1.16, focusMode: 'rig',
    vi: 'CUNG GÓC SLING β/α & TRƯỜNG VÉC-TƠ LỰC CĂNG CÁP THỜI GIAN THỰC',
    en: 'LIVE SLING ANGLE GIZMO (β/α) & 3D TENSION FORCE VECTOR FIELD',
    action: 'setVisualOverlays',
    params: { clearFirst: true, angleGizmo: true, vectors: true }
  },
  {
    tSec: 28.5, chapter: 1, camMode: 'angle', targetYaw: 0.0, pitchTarget: 0.24, distMult: 1.18, focusMode: 'rig',
    vi: 'CHUYỂN 1 CHẠM: BẢN VẼ 2D ORTHOGRAPHIC · LIGHT CAD SHEET',
    en: 'ONE-TAP BLUEPRINT: 2D ORTHOGRAPHIC PROJECTION · LIGHT CAD SHEET',
    action: 'setProjectionAndTheme',
    params: { clearFirst: true, mode2D: true, preset: 'print_plan' }
  },
  {
    tSec: 33.0, chapter: 1, camMode: 'fly', orbitDir: 1, yawRate: 0.11, pitchTarget: 0.30, distMult: 1.16, focusMode: 'rig',
    vi: 'TRỞ VỀ 3D PHỐI CẢNH · PHÒNG ĐÈN DARK STUDIO CAE',
    en: 'BACK TO 3D PERSPECTIVE · DARK STUDIO CAE LIGHTING',
    action: 'setProjectionAndTheme',
    params: { clearFirst: true, mode2D: false, preset: 'dark_studio' }
  },
  {
    tSec: 38.0, chapter: 2, camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.30, distMult: 1.16, focusMode: 'rig',
    vi: 'HỒI 3 · BẦU TRỜI CẢNG 09:00 SÁNG — MẶT BÃI BÊ TÔNG PHẲNG 0.0°',
    en: 'ACT 3 · 09:00 PORT MORNING — FLAT 0.0° CONCRETE QUAY',
    action: 'setSkyAndSite',
    params: { clearFirst: true, skyTime: '09:00' }
  },
  {
    tSec: 42.0, chapter: 2, camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.28, distMult: 1.16, focusMode: 'rig',
    vi: 'HOÀNG HÔN 17:00 · THƯỚC CAO ĐỘ 3D & KIỂM TRA TĨNH KHÔNG NÂNG HẠ',
    en: '17:00 GOLDEN SUNSET · 3D ELEVATION RULER & LIFT CLEARANCE CHECK',
    action: 'setSkyAndSite',
    params: { clearFirst: true, preset: 'sunset', ruler: true }
  },
  {
    tSec: 48.0, chapter: 2, camMode: 'follow', pitchTarget: 0.28, distMult: 1.06, focusMode: 'rig',
    vi: '⚡ NHỚM CĂNG CÁP S-CURVE — TỜI CĂNG DẦN ĐỀU KHÔNG GIẬT CỤC',
    en: '⚡ SMOOTH S-CURVE PRE-TENSION — GRADUAL SLACK TAKE-UP',
    action: 'pretensionSmooth',
    params: {}
  },
  {
    tSec: 51.0, chapter: 2, camMode: 'follow', pitchTarget: 0.26, distMult: 1.10, focusMode: 'rig',
    vi: '▶ NHẤC THỬ TẢI ĐỘNG S-CURVE — NÂNG KIỆN ÊM ÁI LÊN KHÔNG TRUNG',
    en: '▶ SMOOTH S-CURVE TRIAL LIFT — GRACEFUL SUSPENSION CLEARANCE',
    action: 'trialLiftSmooth',
    params: {}
  },
  {
    tSec: 57.0, chapter: 3, camMode: 'fly', orbitDir: -1, yawRate: 0.08, pitchTarget: 0.30, distMult: 1.08, focusMode: 'rig',
    vi: 'HỒI 4 · CA ĐÊM CẢNG BIỂN 22:00 · ĐÈN PHA CAO ÁP KHU VỰC LÀM HÀNG',
    en: 'ACT 4 · 22:00 NIGHT SHIFT · HIGH-MAST WORK-ZONE FLOODLIGHTS',
    action: 'setAtmosphere',
    params: { clearFirst: true, preset: 'night' }
  },
  {
    tSec: 66.0, chapter: 3, camMode: 'lock', pitchTarget: 0.30, distMult: 1.12, focusMode: 'rig',
    vi: '⛈️ THỬ THÁCH GIÓ 18 m/s · MƯA LỚN 75 mm/h & MA SÁT ƯỚT TRÊN BÃI PHẲNG',
    en: '⛈️ 18 m/s WIND GUSTS · 75 mm/h RAIN & WET FRICTION ON FLAT QUAY',
    action: 'setWeatherAndSway',
    params: { windMs: 18, gust: true, rainMmH: 75, rampSec: 3.0, sway: true }
  },
  {
    tSec: 77.2, chapter: 4, camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.32, distMult: 1.14, focusMode: 'rig',
    vi: 'HỒI 5 · CẮT 1 NHÁNH CÁP DƯỚI CÓ KIỂM SOÁT — SÓNG QUẬT XPBD & MẤT CÂN BẰNG 6-DOF!',
    en: 'ACT 5 · CONTROLLED 1-SLING RUPTURE — XPBD CABLE WHIP & 6-DOF TILT!',
    action: 'cutDynamicCable',
    params: { clearFirst: true, preferTier: 'lower', fractureOn: true, shake: 0.24 }
  },
  {
    tSec: 78.2, chapter: 4, camMode: 'angle', targetYaw: 0.85, pitchTarget: 0.28, distMult: 1.06, focusMode: 'rig',
    vi: 'CẬN CẢNH 3.0 GIÂY — QUAN SÁT CÁP ĐỨT XPBD & VA CHẠM SÀN BÊ TÔNG',
    en: '3.0s CLOSE INSPECT — XPBD PARTED CABLE & CONCRETE FLOOR IMPACT',
    action: 'setFocusInspect',
    params: {}
  },
  {
    tSec: 81.5, chapter: 4, camMode: 'fly', orbitDir: -1, yawRate: 0.11, pitchTarget: 0.34, distMult: 1.14, focusMode: 'rig',
    vi: 'MỞ RỘNG TOÀN CẢNH — ĐÁNH GIÁ HỆ TREO MẤT CÂN BẰNG',
    en: 'WIDE FRAMING — FULL-SYSTEM IMBALANCE ASSESSMENT',
    action: 'setFocusInspect',
    params: {}
  },
  {
    tSec: 98.5, chapter: 5, camMode: 'fly', orbitDir: 1, yawRate: 0.10, pitchTarget: 0.28, distMult: 1.08, focusMode: 'rig',
    vi: '✨ HỒI 6 · HỒI PHỤC 100% AN TOÀN — NẮNG ĐẸP & NHẤC THỬ CÂN BẰNG 0.0°',
    en: '✨ ACT 6 · 100% SAFE RECOVERY — CLEAR SKIES & BALANCED 0.0° LIFT',
    action: 'safeRecoveryLift',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0, rampSec: 2.0 }
  },
  {
    tSec: 136.0, chapter: 6, camMode: 'fly', orbitDir: 1, yawRate: 0.06, pitchTarget: 0.48, distMult: 1.80, focusMode: 'rig',
    vi: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    en: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true }
  }
]);

/** Mode B — Transport Fleet Active (Full Tractor+Trailer Frustum-Fit, Safe 4/4 Twistlock Unlock, Clean Lift & Transfer, ZERO cable cuts over truck!). */
export const DEMO_TRANSPORT_CHAPTERS = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Toàn Cảnh Tổ Hợp Xe–Moóc', en: 'Act 1 · Full Tractor-Trailer Overview' },
  { id: 'twistlock', tSec: 18.0, vi: 'Hồi 2 · Quy Trình Mở 4/4 Gù Twistlock', en: 'Act 2 · Safe 4/4 Twistlock Unlock' },
  { id: 'lift', tSec: 36.0, vi: 'Hồi 3 · Nhớm Cáp & Nhấc Tách Moóc', en: 'Act 3 · Pre-Tension & Clean Lift-Off' },
  { id: 'transfer', tSec: 60.0, vi: 'Hồi 4 · Chuyển Làn & Hạ Đặt Êm', en: 'Act 4 · Lane Transfer & Set-Down' },
  { id: 'wind', tSec: 88.0, vi: 'Hồi 5 · Giữ Ổn Định Dưới Gió Cảng', en: 'Act 5 · Wind Stability Hold' },
  { id: 'return', tSec: 112.0, vi: 'Hồi 6 · Khớp Gù & Khóa An Toàn', en: 'Act 6 · Re-Seat & Twistlock Lock' },
  { id: 'outro', tSec: 134.0, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Fleet Crane-Out Outro' }
]);

export const DEMO_TRANSPORT_CUES = Object.freeze([
  {
    tSec: 0.0, chapter: 0, camMode: 'fly', orbitDir: 1, yawRate: 0.07, pitchTarget: 0.28, distMult: 1.35, dollyToMult: 1.06, dollyDurSec: 17.5, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · TOÀN CẢNH TỔ HỢP ĐẦU KÉO – RƠ-MOÓC TRÊN BÃI CẢNG PHẲNG 0.0°',
    en: 'ACT 1 · FULL TRACTOR-TRAILER FLEET OVERVIEW ON FLAT 0.0° QUAY',
    action: 'cinemaReveal',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tSec: 18.0, chapter: 1, camMode: 'angle', targetYaw: 0.78, pitchTarget: 0.24, distMult: 0.72, focusMode: 'twistlock',
    vi: 'HỒI 2 · CẬN CẢNH CỤM GÙ MOÓC — KIỂM TRA AN TOÀN TRƯỚC KHI NÂNG',
    en: 'ACT 2 · TWISTLOCK CLOSE-UP — MANDATORY PRE-LIFT SAFETY CHECK',
    action: 'setVisualOverlays',
    params: { clearFirst: true, skyTime: '09:00' }
  },
  {
    tSec: 21.0, chapter: 1, camMode: 'angle', targetYaw: 0.62, pitchTarget: 0.24, distMult: 0.74, focusMode: 'twistlock',
    vi: '🔓 TỰ ĐỘNG MỞ KHÓA 4/4 GÙ TWISTLOCK (XOAY 90° → 0°) TRƯỚC KHI KÉO TỜI!',
    en: '🔓 UNLOCKING ALL 4/4 TWISTLOCKS (90° → 0°) BEFORE HOISTING!',
    action: 'transportUnlockTwistlocks',
    params: { rigId: 'A' }
  },
  {
    tSec: 36.0, chapter: 2, camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.28, distMult: 1.06, focusMode: 'rig',
    vi: 'HỒI 3 · NHỚM CĂNG CÁP S-CURVE & HIỂN THỊ GÓC CÁP / LỰC CĂNG',
    en: 'ACT 3 · S-CURVE PRE-TENSION WITH LIVE SLING ANGLE & TENSION VECTORS',
    action: 'pretensionSmooth',
    params: { clearFirst: true, angleGizmo: true, vectors: true }
  },
  {
    tSec: 42.0, chapter: 2, camMode: 'follow', pitchTarget: 0.28, distMult: 1.08, focusMode: 'rig',
    vi: '▶ NHẤC TÁCH CONTAINER KHỎI RƠ-MOÓC — ĐẦU KÉO & MOÓC ĐỨNG YÊN Y = 0.00 m',
    en: '▶ CLEAN LIFT-OFF FROM CHASSIS — TRACTOR & TRAILER STATIONARY AT Y = 0.00 m',
    action: 'trialLiftSmooth',
    params: { clearFirst: true }
  },
  {
    tSec: 60.0, chapter: 3, camMode: 'fly', orbitDir: -1, yawRate: 0.07, pitchTarget: 0.30, distMult: 1.12, focusMode: 'rig',
    vi: 'HỒI 4 · DỊCH CHUYỂN ÊM SANG LÀN ĐÍCH (BÃI HẠ / MOÓC B) — 0 mm VA CHẠM XE',
    en: 'ACT 4 · SMOOTH LATERAL TRANSFER TO TARGET PAD / RIG B — 0 mm COLLISION',
    action: 'transportTransferToTarget',
    params: { durSec: 8.0 }
  },
  {
    tSec: 88.0, chapter: 4, camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.30, distMult: 1.10, focusMode: 'rig',
    vi: 'HỒI 5 · KIỂM CHỨNG ỔN ĐỊNH DƯỚI GIÓ CẢNG 10 m/s (KHÔNG CẮT CÁP TRÊN NÓC XE)',
    en: 'ACT 5 · 10 m/s PORT WIND STABILITY HOLD (NO UNSAFE CUTS OVER FLEET)',
    action: 'setWeatherAndSway',
    params: { windMs: 10, gust: false, rainMmH: 0, rampSec: 2.5, sway: false }
  },
  {
    tSec: 112.0, chapter: 5, camMode: 'angle', targetYaw: 0.65, pitchTarget: 0.28, distMult: 1.06, focusMode: 'rig',
    vi: 'HỒI 6 · ĐƯA HÀNG VỀ KHỚP TÂM RƠ-MOÓC, HẠ ĐẶT ÊM & KHÓA LẠI 4/4 GÙ',
    en: 'ACT 6 · RETURN OVER CHASSIS, SMOOTH SET-DOWN & RE-LOCK 4/4 TWISTLOCKS',
    action: 'transportReturnToOrigin',
    params: { durSec: 6.0 }
  },
  {
    tSec: 122.0, chapter: 5, camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.26, distMult: 1.02, focusMode: 'rig',
    vi: '🔒 HẠ ĐẶT CHUẨN XÁC LÊN MẶT BOLSTER & KHÓA AN TOÀN 4/4 GÙ',
    en: '🔒 SEATING ON BOLSTER & RE-LOCKING ALL 4/4 TWISTLOCKS',
    action: 'transportSmoothSetDown',
    params: {}
  },
  {
    tSec: 134.0, chapter: 6, camMode: 'fly', orbitDir: 1, yawRate: 0.06, pitchTarget: 0.44, distMult: 1.48, focusMode: 'rig',
    vi: 'SAFELIFT3D · PORT TRANSPORT & RIGGING DIGITAL TWIN',
    en: 'SAFELIFT3D · PORT TRANSPORT & RIGGING DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, rainMmH: 0 }
  }
]);
