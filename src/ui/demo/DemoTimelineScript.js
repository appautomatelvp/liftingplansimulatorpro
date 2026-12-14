// @purpose: Kịch bản Showreel Demo Full-Track 8 Hồi v5.9 chuẩn hóa tNorm∈[0,1] (Parabol A→B + Hạ rùa/Lệch/Nhớm/Micro-Jog căn gù + Chụp/Nhả STS & 6 góc quay)
import {
  DEMO_TRANSPORT_CHAPTERS_T2T, DEMO_TRAILER_TO_TRAILER_CUES,
  DEMO_TRANSPORT_CHAPTERS_T2G, DEMO_TRAILER_TO_GROUND_CUES,
  DEMO_TRANSPORT_CHAPTERS_G2T, DEMO_GROUND_TO_TRAILER_CUES,
  scaleTimelineToDuration
} from './DemoTransportTimeline.js';

export const DEFAULT_DEMO_DURATION_SEC = 165.0;

export const CINEMATIC_CAMERA_PRESETS = Object.freeze([
  'HERO_LOW_SWEEP',
  'TWISTLOCK_MACRO',
  'TECH_INSPECT_ORBIT',
  'TRANSFER_CHASE_TRACK',
  'TOUCHDOWN_PRECISION',
  'STORM_IMPACT_DRAMATIC'
]);

const OPEN_YARD_CHAPTER_TEMPLATES = Object.freeze([
  { id: 'reveal', tNorm: 0.00, vi: 'Hồi 1 · Hero & STS 3D', en: 'Act 1 · Hero & ISO STS' },
  { id: 'macro', tNorm: 0.10, vi: 'Hồi 2 · Chụp STS & Nhớm Cáp', en: 'Act 2 · STS Dock & Pretension' },
  { id: 'transfer', tNorm: 0.22, vi: 'Hồi 3 · Parabol & Căn Gù Khít', en: 'Act 3 · Parabolic & Precision Seat' },
  { id: 'cog', tNorm: 0.38, vi: 'Hồi 4 · Lệch Tâm CoG ≥6°', en: 'Act 4 · Eccentric CoG Tilt' },
  { id: 'storm', tNorm: 0.52, vi: 'Hồi 5 · Bão Cấp 8–9', en: 'Act 5 · Force 8–9 Storm' },
  { id: 'rupture', tNorm: 0.68, vi: 'Hồi 6 · Đứt 1 Cáp XPBD', en: 'Act 6 · 1-Sling XPBD Cut' },
  { id: 'recovery', tNorm: 0.82, vi: 'Hồi 7 · Hồi Phục 100%', en: 'Act 7 · 100% Recovery' },
  { id: 'outro', tNorm: 0.93, vi: 'Hồi 8 · Kết Màn Outro', en: 'Act 8 · Hero Outro' }
]);

const OPEN_YARD_CUE_TEMPLATES = Object.freeze([
  {
    tNorm: 0.00, chapter: 0, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.24, distMult: 1.78, dollyToMult: 1.08, dollyDurSec: 16.0, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · HERO REVEAL — TIME-LAPSE BÌNH MINH → NẮNG SÁNG & NGÁNG QC/STS ISO MỚI',
    en: 'ACT 1 · HERO REVEAL — DAWN-TO-MORNING TIME-LAPSE & NEW ISO QC/STS SPREADER',
    action: 'cinemaReveal', params: { clearFirst: true, preset: 'dark_studio', windMs: 3.5, gust: false, rainMmH: 0 }
  },
  {
    tNorm: 0.055, chapter: 0, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: -1, yawRate: 0.10, pitchTarget: 0.29, distMult: 1.12, focusMode: 'rig',
    vi: 'SOI KẾT CẤU CAD EDGES & X-RAY TRỌNG TÂM CoG 3D TRÊN BÃI PHẲNG 0.0°',
    en: 'TECHNICAL CAD EDGES & X-RAY 3D CoG INSPECTION ON FLAT 0.0° QUAY',
    action: 'setVisualOverlays', params: { clearFirst: true, cad: true, xray: true, cog: true }
  },
  {
    tNorm: 0.10, chapter: 1, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.65, pitchTarget: 0.25, distMult: 1.06, focusMode: 'rig',
    vi: '⚡ HỒI 2 · CHỤP NÓC STS (FLIPPERS 0° → LỆCH NHẸ → NHỚM CHỈNH → KHÓA LED XANH) & NHỚM CÁP',
    en: '⚡ ACT 2 · STS ROOF DOCK (FLIPPERS 0° → MISALIGN → RE-HOIST → GREEN LOCK) & PRE-TENSION',
    action: 'demoStsDockContainer', params: { clearFirst: true, skyTime: '09:00', angleGizmo: true, vectors: true, ruler: true, durSec: 5.4 }
  },
  {
    tNorm: 0.16, chapter: 1, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'angle', targetYaw: 0.0, pitchTarget: 0.24, distMult: 1.16, focusMode: 'rig',
    vi: 'CHUYỂN 1 CHẠM BẢN VẼ 2D ORTHOGRAPHIC · LIGHT CAD SHEET & TRỞ VỀ 3D',
    en: 'ONE-TAP 2D ORTHOGRAPHIC BLUEPRINT · LIGHT CAD SHEET & RETURN TO 3D',
    action: 'setProjectionAndTheme', params: { clearFirst: true, mode2D: true, preset: 'print_plan' }
  },
  {
    tNorm: 0.195, chapter: 1, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.10, pitchTarget: 0.28, distMult: 1.12, focusMode: 'rig',
    vi: 'TRỞ VỀ 3D PHỐI CẢNH CẢNG 09:00 SÁNG — SẴN SÀNG NHẤC TẢI',
    en: 'BACK TO 09:00 3D PORT VIEW — READY FOR FULL LIFT CYCLE',
    action: 'setProjectionAndTheme', params: { clearFirst: true, mode2D: false, skyTime: '09:00', vectors: true, angleGizmo: true }
  },
  {
    tNorm: 0.22, chapter: 2, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.28, distMult: 1.06, focusMode: 'cargo',
    vi: '▶ HỒI 3 · QUỸ ĐẠO PARABOL A → B · HẠ RÙA LỆCH NHẸ → NHỚM +0.38m → MICRO-JOG NGỒI KHÍT!',
    en: '▶ ACT 3 · PARABOLIC ARC A → B · CREEP MISALIGN → +0.38m RE-HOIST → MICRO-JOG PRECISION SEAT!',
    action: 'demoParabolicLiftAndSeat', params: { clearFirst: true, angleGizmo: true, vectors: true, targetX: 0, targetZ: 4.8, targetSupportY: 0, arcHeightM: 3.2, durSec: 18.0 }
  },
  {
    tNorm: 0.34, chapter: 2, camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.25, distMult: 0.86, focusMode: 'cargo',
    vi: '🔓 MỞ GÙ STS (90° → 0°, LED ĐỎ) & RÚT NGÁNG TRỐNG +1.2 m / XOAY YAW KIỂM TRA TĨNH KHÔNG',
    en: '🔓 UNLOCK STS (90° → 0°, RED LED) & LIFT CLEAR +1.2 m / AIRBORNE YAW VERIFICATION',
    action: 'demoStsReleaseSpreader', params: { durSec: 3.2 }
  },
  {
    tNorm: 0.38, chapter: 3, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'angle', targetYaw: 0.32, pitchTarget: 0.24, distMult: 1.08, focusMode: 'rig',
    vi: '⚖️ HỒI 4 · KÉO LỆCH TÂM CoG — NGHIÊNG MỘT BÊN ≥ 6° & PHÂN BỔ LỰC CÁP BẤT ĐỐI XỨNG!',
    en: '⚖️ ACT 4 · ECCENTRIC CoG LIFT — ≥ 6° SIDE TILT & ASYMMETRIC SLING TENSION!',
    action: 'demoEccentricCogTilt', params: { cogXFraction: 0.16, tiltDeg: 7.5, cog: true, vectors: true, angleGizmo: true }
  },
  {
    tNorm: 0.465, chapter: 3, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: -1, yawRate: 0.09, pitchTarget: 0.26, distMult: 1.10, focusMode: 'rig',
    vi: '✅ CÂN BẰNG LẠI TRỌNG TÂM CoG = 0.00 m — KIỆN HÀNG VỀ THĂNG BẰNG < 0.5°',
    en: '✅ RE-CENTERING CoG = 0.00 m — CARGO RE-LEVELS SMOOTHLY (< 0.5°)',
    action: 'demoEccentricCogTilt', params: { cogXFraction: 0, tiltDeg: 0, cog: true, vectors: true }
  },
  {
    tNorm: 0.52, chapter: 4, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'fly', orbitDir: -1, yawRate: 0.08, pitchTarget: 0.25, distMult: 1.08, focusMode: 'rig',
    vi: '⛈️ HỒI 5 · CA ĐÊM BÃO GIÓ CẤP 8–9 (21 m/s) · MƯA LỚN 85 mm/h · BÃI PHẲNG 0.0°',
    en: '⛈️ ACT 5 · NIGHT FORCE 8–9 GALE (21 m/s) · 85 mm/h HEAVY RAIN · FLAT 0.0° QUAY',
    action: 'setAtmosphere', params: { clearFirst: true, preset: 'night' }
  },
  {
    tNorm: 0.56, chapter: 4, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'lock', pitchTarget: 0.24, distMult: 1.06, focusMode: 'rig',
    vi: '💨 ĐỈNH BÃO 21 m/s & GIÓ GIẬT — KIỂM THỬ ĐONG ĐƯA & MA SÁT ƯỚT TRÊN SÀN PHẲNG',
    en: '💨 21 m/s GALE GUSTS — DYNAMIC SWAY & WET FRICTION ON FLAT 0.0° QUAY',
    action: 'setWeatherAndSway', params: { windMs: 21, gust: true, rainMmH: 85, rampSec: 3.0, sway: true }
  },
  {
    tNorm: 0.68, chapter: 5, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.26, distMult: 1.04, focusMode: 'rig', beatSynced: true,
    vi: '💥 HỒI 6 · ĐÚNG CÚ DROP NHẠC — CẮT 1 NHÁNH CÁP DƯỚI XPBD & MẤT CÂN BẰNG 6-DOF!',
    en: '💥 ACT 6 · BEAT-DROP 1-SLING RUPTURE — XPBD WHIP RECOIL & 6-DOF IMPACT!',
    action: 'cutDynamicCable', params: { clearFirst: true, preferTier: 'lower', fractureOn: true, shake: 0.30 }
  },
  {
    tNorm: 0.72, chapter: 5, camPreset: 'TOUCHDOWN_PRECISION', camMode: 'angle', targetYaw: 0.82, pitchTarget: 0.24, distMult: 1.05, focusMode: 'rig',
    vi: '🎥 CẬN CẢNH VA CHẠM SÀN BÊ TÔNG — TIA LỬA, BỤI, MÓP VỎ & BÁO ĐỘNG NGUY HIỂM',
    en: '🎥 DRAMATIC IMPACT ZOOM — SPARKS, CONCRETE DUST, SHELL DENT & DANGER HUD',
    action: 'setFocusInspect', params: {}
  },
  {
    tNorm: 0.82, chapter: 6, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.28, distMult: 1.08, focusMode: 'rig',
    vi: '✨ HỒI 7 · HOÀNG HÔN HỒI PHỤC 100% AN TOÀN — NỐI CÁP, XÓA MÓP & HẠ ĐẶT CÂN BẰNG',
    en: '✨ ACT 7 · GOLDEN SUNSET 100% RECOVERY — HEALED RIG & BALANCED RE-SEAT',
    action: 'safeRecoveryLift', params: { clearFirst: true, preset: 'sunset', windMs: 3.5, gust: false, rainMmH: 0, rampSec: 2.2 }
  },
  {
    tNorm: 0.93, chapter: 7, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.06, pitchTarget: 0.44, distMult: 1.76, focusMode: 'rig',
    vi: '🏆 HỒI 8 · SAFELIFT3D v5.9 — CAE DIGITAL TWIN TOÀN CẢNH ĐẾN NỐT NHẠC CUỐI',
    en: '🏆 ACT 8 · SAFELIFT3D v5.9 — FULL-TRACK CAE DIGITAL TWIN HERO OUTRO',
    action: 'outroCraneOut', params: { clearFirst: true, preset: 'sunset', windMs: 3.5, rainMmH: 0 }
  }
]);

const DEFAULT_OPEN_YARD = scaleTimelineToDuration(OPEN_YARD_CHAPTER_TEMPLATES, OPEN_YARD_CUE_TEMPLATES, DEFAULT_DEMO_DURATION_SEC);
export const DEMO_CHAPTERS = DEFAULT_OPEN_YARD.chapters;
export const DEMO_CUES = DEFAULT_OPEN_YARD.cues;

export const DEMO_TRANSPORT_CHAPTERS = DEMO_TRANSPORT_CHAPTERS_T2T;
export const DEMO_TRANSPORT_CUES = DEMO_TRAILER_TO_TRAILER_CUES;
export {
  DEMO_TRANSPORT_CHAPTERS_T2T, DEMO_TRAILER_TO_TRAILER_CUES,
  DEMO_TRANSPORT_CHAPTERS_T2G, DEMO_TRAILER_TO_GROUND_CUES,
  DEMO_TRANSPORT_CHAPTERS_G2T, DEMO_GROUND_TO_TRAILER_CUES,
  scaleTimelineToDuration
};

/** Resolves Full-Track 8-Act Demo script scaled 100% to actual audio track duration (no 38-40s truncation!). */
export function resolveDemoScriptForMode(state = {}, totalDurationSec = DEFAULT_DEMO_DURATION_SEC) {
  const dur = Math.max(60, Number(totalDurationSec) || DEFAULT_DEMO_DURATION_SEC);
  const mode = state?.transportMode || 'none';
  if (mode === 'trailer_to_trailer') {
    const s = scaleTimelineToDuration(DEMO_TRANSPORT_CHAPTERS_T2T, DEMO_TRAILER_TO_TRAILER_CUES, dur);
    return { branchId: 'trailer_to_trailer', isTransport: true, chapters: s.chapters, cues: s.cues, scriptDurationSec: dur };
  }
  if (mode === 'trailer_to_ground') {
    const s = scaleTimelineToDuration(DEMO_TRANSPORT_CHAPTERS_T2G, DEMO_TRAILER_TO_GROUND_CUES, dur);
    return { branchId: 'trailer_to_ground', isTransport: true, chapters: s.chapters, cues: s.cues, scriptDurationSec: dur };
  }
  if (mode === 'ground_to_trailer') {
    const s = scaleTimelineToDuration(DEMO_TRANSPORT_CHAPTERS_G2T, DEMO_GROUND_TO_TRAILER_CUES, dur);
    return { branchId: 'ground_to_trailer', isTransport: true, chapters: s.chapters, cues: s.cues, scriptDurationSec: dur };
  }
  const s = scaleTimelineToDuration(OPEN_YARD_CHAPTER_TEMPLATES, OPEN_YARD_CUE_TEMPLATES, dur);
  return { branchId: 'open_yard', isTransport: false, chapters: s.chapters, cues: s.cues, scriptDurationSec: dur };
}
