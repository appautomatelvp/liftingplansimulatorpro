// @purpose: Kịch bản Showreel Demo Điện ảnh v5.6 (0° nền phẳng khóa cứng, 6 góc quay điện ảnh & bộ định tuyến 4 kịch bản: Bãi trống + 3 chế độ Xe–Moóc)
import {
  DEMO_TRANSPORT_CHAPTERS_T2T, DEMO_TRAILER_TO_TRAILER_CUES,
  DEMO_TRANSPORT_CHAPTERS_T2G, DEMO_TRAILER_TO_GROUND_CUES,
  DEMO_TRANSPORT_CHAPTERS_G2T, DEMO_GROUND_TO_TRAILER_CUES
} from './DemoTransportTimeline.js';

export const CINEMATIC_CAMERA_PRESETS = Object.freeze([
  'HERO_LOW_SWEEP',
  'TWISTLOCK_MACRO',
  'TECH_INSPECT_ORBIT',
  'TRANSFER_CHASE_TRACK',
  'TOUCHDOWN_PRECISION',
  'STORM_IMPACT_DRAMATIC'
]);

export const DEMO_CHAPTERS = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Cinema Reveal', en: 'Act 1 · Cinema Reveal' },
  { id: 'cad', tSec: 19.0, vi: 'Hồi 2 · CAD & X-Ray', en: 'Act 2 · CAD & X-Ray' },
  { id: 'site', tSec: 38.0, vi: 'Hồi 3 · Nâng & Thông Số 3D', en: 'Act 3 · Lift & 3D Telemetry' },
  { id: 'storm', tSec: 57.0, vi: 'Hồi 4 · Bão Gió Cấp 8–9', en: 'Act 4 · Force 8–9 Storm Gale' },
  { id: 'rupture', tSec: 77.2, vi: 'Hồi 5 · Cắt 1 Nhánh Cáp XPBD', en: 'Act 5 · 1-Sling XPBD Rupture' },
  { id: 'climax', tSec: 98.5, vi: 'Hồi 6 · Hồi Phục Hoàng Hôn 100%', en: 'Act 6 · Sunset 100% Recovery' },
  { id: 'outro', tSec: 136.0, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Hero Crane-Out Outro' }
]);

/** Mode A — Open Flat Yard (slopeDeg === 0 locked, Force 8-9 storm, 1-sling XPBD cut + 3.2s dramatic zoom + 100% sunset heal). */
export const DEMO_CUES = Object.freeze([
  {
    tSec: 0.0, chapter: 0, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.24, distMult: 1.82, dollyToMult: 1.04, dollyDurSec: 18.8, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · CINEMA REVEAL — QUÉT GÓC THẤP & TIME-LAPSE BÌNH MINH → NẮNG SÁNG',
    en: 'ACT 1 · CINEMA REVEAL — LOW HERO SWEEP & DAWN-TO-MORNING TIME-LAPSE',
    action: 'cinemaReveal',
    params: { clearFirst: true, preset: 'dark_studio', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tSec: 19.0, chapter: 1, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.30, distMult: 1.12, focusMode: 'rig',
    vi: 'HỒI 2 · NÉT VẼ KHUNG KỸ THUẬT CAD EDGES — ĐỘ CHÍNH XÁC HÌNH HỌC 3D',
    en: 'ACT 2 · TECHNICAL CAD FEATURE EDGES — 3D GEOMETRIC PRECISION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, preset: 'dark_studio', cad: true }
  },
  {
    tSec: 23.0, chapter: 1, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: -1, yawRate: 0.11, pitchTarget: 0.28, distMult: 1.12, focusMode: 'rig',
    vi: 'SOI XUYÊN X-RAY & CHIẾU TRỌNG TÂM CoG TRONG KHÔNG GIAN 3D',
    en: 'X-RAY STRUCTURAL VIEW & 3D CENTRE OF GRAVITY (CoG) PROJECTION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, xray: true, cog: true }
  },
  {
    tSec: 26.0, chapter: 1, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.34, distMult: 1.14, focusMode: 'rig',
    vi: 'CUNG GÓC SLING β/α & TRƯỜNG VÉC-TƠ LỰC CĂNG CÁP THỜI GIAN THỰC',
    en: 'LIVE SLING ANGLE GIZMO (β/α) & 3D TENSION FORCE VECTOR FIELD',
    action: 'setVisualOverlays',
    params: { clearFirst: true, angleGizmo: true, vectors: true }
  },
  {
    tSec: 28.5, chapter: 1, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'angle', targetYaw: 0.0, pitchTarget: 0.24, distMult: 1.16, focusMode: 'rig',
    vi: 'CHUYỂN 1 CHẠM: BẢN VẼ 2D ORTHOGRAPHIC · LIGHT CAD SHEET',
    en: 'ONE-TAP BLUEPRINT: 2D ORTHOGRAPHIC PROJECTION · LIGHT CAD SHEET',
    action: 'setProjectionAndTheme',
    params: { clearFirst: true, mode2D: true, preset: 'print_plan' }
  },
  {
    tSec: 33.0, chapter: 1, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.11, pitchTarget: 0.28, distMult: 1.14, focusMode: 'rig',
    vi: 'TRỞ VỀ 3D PHỐI CẢNH · PHÒNG ĐÈN DARK STUDIO CAE',
    en: 'BACK TO 3D PERSPECTIVE · DARK STUDIO CAE LIGHTING',
    action: 'setProjectionAndTheme',
    params: { clearFirst: true, mode2D: false, preset: 'dark_studio' }
  },
  {
    tSec: 38.0, chapter: 2, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.28, distMult: 1.14, focusMode: 'rig',
    vi: 'HỒI 3 · BẦU TRỜI CẢNG 09:00 SÁNG — MẶT BÃI BÊ TÔNG PHẲNG 0.0°',
    en: 'ACT 3 · 09:00 PORT MORNING — FLAT 0.0° CONCRETE QUAY',
    action: 'setSkyAndSite',
    params: { clearFirst: true, skyTime: '09:00' }
  },
  {
    tSec: 42.0, chapter: 2, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.30, distMult: 1.12, focusMode: 'rig',
    vi: 'HOÀNG HÔN 17:00 · THƯỚC CAO ĐỘ 3D & KIỂM TRA TĨNH KHÔNG NÂNG HẠ',
    en: '17:00 GOLDEN SUNSET · 3D ELEVATION RULER & LIFT CLEARANCE CHECK',
    action: 'setSkyAndSite',
    params: { clearFirst: true, preset: 'sunset', ruler: true, angleGizmo: true, vectors: true }
  },
  {
    tSec: 48.0, chapter: 2, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.28, distMult: 1.04, focusMode: 'rig',
    vi: '⚡ NHỚM CĂNG CÁP S-CURVE — TỜI CĂNG DẦN ĐỀU KHÔNG GIẬT CỤC',
    en: '⚡ SMOOTH S-CURVE PRE-TENSION — GRADUAL SLACK TAKE-UP',
    action: 'pretensionSmooth',
    params: {}
  },
  {
    tSec: 51.0, chapter: 2, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.26, distMult: 1.08, focusMode: 'rig',
    vi: '▶ NHẤC THỬ TẢI ĐỘNG S-CURVE — NÂNG KIỆN ÊM ÁI LÊN KHÔNG TRUNG',
    en: '▶ SMOOTH S-CURVE TRIAL LIFT — GRACEFUL SUSPENSION CLEARANCE',
    action: 'trialLiftSmooth',
    params: {}
  },
  {
    tSec: 57.0, chapter: 3, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'fly', orbitDir: -1, yawRate: 0.08, pitchTarget: 0.24, distMult: 1.06, focusMode: 'rig',
    vi: 'HỒI 4 · CA ĐÊM CẢNG BIỂN 22:00 · CHUẨN BỊ KỊCH BẢN BÃO LỚN CẤP 8–9',
    en: 'ACT 4 · 22:00 NIGHT SHIFT · ENTERING FORCE 8–9 GALE STRESS SCENARIO',
    action: 'setAtmosphere',
    params: { clearFirst: true, preset: 'night' }
  },
  {
    tSec: 65.0, chapter: 3, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'lock', pitchTarget: 0.24, distMult: 1.06, focusMode: 'cargo',
    vi: '⛈️ BÃO GIÓ CẤP 8–9 (21 m/s) · MƯA LỚN 85 mm/h & MA SÁT ƯỚT TRÊN BÃI PHẲNG 0.0°',
    en: '⛈️ FORCE 8–9 GALE (21 m/s) · 85 mm/h HEAVY RAIN & WET FRICTION ON FLAT 0.0° QUAY',
    action: 'setWeatherAndSway',
    params: { windMs: 21, gust: true, rainMmH: 85, rampSec: 2.8, sway: true }
  },
  {
    tSec: 77.2, chapter: 4, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.26, distMult: 1.02, focusMode: 'cargo',
    vi: '💥 HỒI 5 · CẮT 1 NHÁNH CÁP DƯỚI — SÓNG QUẬT XPBD & MẤT CÂN BẰNG 6-DOF!',
    en: '💥 ACT 5 · 1-SLING RUPTURE — XPBD CABLE WHIP & 6-DOF DYNAMIC IMPACT!',
    action: 'cutDynamicCable',
    params: { clearFirst: true, preferTier: 'lower', fractureOn: true, shake: 0.28 }
  },
  {
    tSec: 78.0, chapter: 4, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'angle', targetYaw: 0.85, pitchTarget: 0.24, distMult: 0.90, focusMode: 'cargo',
    vi: '🎥 CẬN CẢNH KỊCH TÍNH 3.2 GIÂY — CÁP ĐỨT XPBD, TIA LỬA & VA CHẠM SÀN BÊ TÔNG',
    en: '🎥 3.2s DRAMATIC ZOOM — XPBD PARTED SLING, SPARKS & CONCRETE FLOOR IMPACT',
    action: 'setFocusInspect',
    params: {}
  },
  {
    tSec: 81.4, chapter: 4, camPreset: 'TOUCHDOWN_PRECISION', camMode: 'fly', orbitDir: -1, yawRate: 0.10, pitchTarget: 0.30, distMult: 1.12, focusMode: 'rig',
    vi: 'MỞ RỘNG TOÀN CẢNH — ĐÁNH GIÁ HỆ TREO MẤT CÂN BẰNG SAU SỰ CỐ',
    en: 'WIDE FRAMING — POST-RUPTURE IMBALANCE ASSESSMENT',
    action: 'setFocusInspect',
    params: {}
  },
  {
    tSec: 98.5, chapter: 5, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.10, pitchTarget: 0.28, distMult: 1.06, focusMode: 'rig',
    vi: '✨ HỒI 6 · HỒI PHỤC 100% AN TOÀN — HOÀNG HÔN NẮNG ĐẸP & NHẤC CÂN BẰNG 0.0°',
    en: '✨ ACT 6 · 100% SAFE RECOVERY — GOLDEN SUNSET & BALANCED 0.0° LIFT',
    action: 'safeRecoveryLift',
    params: { clearFirst: true, preset: 'sunset', windMs: 3.5, gust: false, rainMmH: 0, rampSec: 2.0 }
  },
  {
    tSec: 136.0, chapter: 6, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.06, pitchTarget: 0.46, distMult: 1.78, focusMode: 'rig',
    vi: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    en: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true }
  }
]);

export const DEMO_TRANSPORT_CHAPTERS = DEMO_TRANSPORT_CHAPTERS_T2T;
export const DEMO_TRANSPORT_CUES = DEMO_TRAILER_TO_TRAILER_CUES;
export {
  DEMO_TRANSPORT_CHAPTERS_T2T, DEMO_TRAILER_TO_TRAILER_CUES,
  DEMO_TRANSPORT_CHAPTERS_T2G, DEMO_TRAILER_TO_GROUND_CUES,
  DEMO_TRANSPORT_CHAPTERS_G2T, DEMO_GROUND_TO_TRAILER_CUES
};

/** Resolves exact Demo v5.6 script (cues, chapters, scriptDurationSec & branchId) for active transport mode. */
export function resolveDemoScriptForMode(state = {}) {
  const mode = state?.transportMode || 'none';
  if (mode === 'trailer_to_trailer') {
    return { branchId: 'trailer_to_trailer', isTransport: true, chapters: DEMO_TRANSPORT_CHAPTERS_T2T, cues: DEMO_TRAILER_TO_TRAILER_CUES, scriptDurationSec: 40.5 };
  }
  if (mode === 'trailer_to_ground') {
    return { branchId: 'trailer_to_ground', isTransport: true, chapters: DEMO_TRANSPORT_CHAPTERS_T2G, cues: DEMO_TRAILER_TO_GROUND_CUES, scriptDurationSec: 38.5 };
  }
  if (mode === 'ground_to_trailer') {
    return { branchId: 'ground_to_trailer', isTransport: true, chapters: DEMO_TRANSPORT_CHAPTERS_G2T, cues: DEMO_GROUND_TO_TRAILER_CUES, scriptDurationSec: 38.5 };
  }
  return { branchId: 'open_yard', isTransport: false, chapters: DEMO_CHAPTERS, cues: DEMO_CUES, scriptDurationSec: 143.5 };
}
