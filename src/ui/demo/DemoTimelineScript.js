// @purpose: Kịch bản Showreel 7 Hồi Zero-Rebuild (Time-Lapse 19s đầu, 4 chế độ camera fly/follow/lock/angle êm ái chống chóng mặt, cận cảnh ngắn 3.5s và hiển thị sạch Show-Then-Hide)

export const DEMO_CHAPTERS = Object.freeze([
  { id: 'reveal', tSec: 0.0, vi: 'Hồi 1 · Cinema Reveal', en: 'Act 1 · Cinema Reveal' },
  { id: 'cad', tSec: 19.0, vi: 'Hồi 2 · CAD & Chi Tiết', en: 'Act 2 · CAD & Detail' },
  { id: 'site', tSec: 38.0, vi: 'Hồi 3 · Hiện Trường & Nhấc Thử', en: 'Act 3 · Site & Trial Lift' },
  { id: 'storm', tSec: 57.0, vi: 'Hồi 4 · Bão Đêm & Đong Đưa', en: 'Act 4 · Storm & Sway' },
  { id: 'rupture', tSec: 77.2, vi: 'Hồi 5 · Cắt Cáp 6-DOF', en: 'Act 5 · 6-DOF Rupture' },
  { id: 'climax', tSec: 98.5, vi: 'Hồi 6 · Rơi Tự Do & Hồi Phục', en: 'Act 6 · Free-Fall & Recovery' },
  { id: 'outro', tSec: 136.0, vi: 'Hồi 7 · Kết Màn Toàn Cảnh', en: 'Act 7 · Crane-Out Outro' }
]);

/**
 * Zero-Rebuild 60 FPS Showreel cues (143s).
 * - ZERO cargo/beam/sling swaps.
 * - Gentle cinematic yawRate (0.06–0.14 rad/s) across 4 modes: fly, follow, lock, angle.
 * - Show-Then-Hide: each cue clears previous tech overlays (`clearFirst: true`) to keep frames uncluttered.
 * - Short close-ups (3.3–3.5s) always auto-zoom back out to full-rig wide framing.
 */
export const DEMO_CUES = Object.freeze([
  // ── ACT 1 (00:00 – 00:19) — Cinema Reveal + 19s Continuous Lighting Time-Lapse + Dolly Zoom-In ──
  {
    tSec: 0.0, chapter: 0, camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.26, distMult: 2.1, dollyToMult: 1.08, dollyDurSec: 18.8, focusMode: 'rig', timeLapse: true,
    vi: 'HỒI 1 · CINEMA REVEAL — TIME-LAPSE ÁNH SÁNG TỪ BÌNH MINH ĐẾN HOÀNG HÔN',
    en: 'ACT 1 · CINEMA REVEAL — CONTINUOUS DAWN-TO-DUSK LIGHTING TIME-LAPSE',
    action: 'cinemaReveal',
    params: { clearFirst: true, preset: 'dark_studio', windMs: 3.5, gust: false, rainMmH: 0 }
  },

  // ── ACT 2 (00:19 – 00:38) — Visual & CAD Detail (Strict Show-Then-Hide) ──
  {
    tSec: 19.0, chapter: 1, camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.30, distMult: 1.08, focusMode: 'rig',
    vi: 'HỒI 2 · NÉT VẼ KHUNG KỸ THUẬT CAD EDGES — ĐỘ CHÍNH XÁC HÌNH HỌC 3D',
    en: 'ACT 2 · TECHNICAL CAD FEATURE EDGES — 3D GEOMETRIC PRECISION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, preset: 'dark_studio', cad: true }
  },
  {
    tSec: 23.0, chapter: 1, camMode: 'fly', orbitDir: -1, yawRate: 0.11, pitchTarget: 0.28, distMult: 1.05, focusMode: 'cargo',
    vi: 'SOI XUYÊN X-RAY & CHIẾU TRỌNG TÂM CoG TRONG KHÔNG GIAN 3D',
    en: 'X-RAY STRUCTURAL VIEW & 3D CENTRE OF GRAVITY (CoG) PROJECTION',
    action: 'setVisualOverlays',
    params: { clearFirst: true, xray: true, cog: true }
  },
  {
    tSec: 26.0, chapter: 1, camMode: 'fly', orbitDir: 1, yawRate: 0.12, pitchTarget: 0.32, distMult: 1.12, focusMode: 'rig',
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
    tSec: 33.0, chapter: 1, camMode: 'fly', orbitDir: 1, yawRate: 0.11, pitchTarget: 0.30, distMult: 1.14, focusMode: 'rig',
    vi: 'TRỞ VỀ 3D PHỐI CẢNH · PHÒNG ĐÈN DARK STUDIO CAE',
    en: 'BACK TO 3D PERSPECTIVE · DARK STUDIO CAE LIGHTING',
    action: 'setProjectionAndTheme',
    params: { clearFirst: true, mode2D: false, preset: 'dark_studio' }
  },

  // ── ACT 3 (00:38 – 00:57) — Site Environment & Trial Lift ──
  {
    tSec: 38.0, chapter: 2, camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.30, distMult: 1.18, focusMode: 'rig',
    vi: 'HỒI 3 · BẦU TRỜI KHÍ QUYỂN 09:00 SÁNG — ÁNH SÁNG TÁN XẠ THỰC TẾ',
    en: 'ACT 3 · 09:00 MORNING ATMOSPHERIC SKY — PHYSICALLY BASED SUNLIGHT',
    action: 'setSkyAndSite',
    params: { clearFirst: true, skyTime: '09:00' }
  },
  {
    tSec: 42.0, chapter: 2, camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.26, distMult: 1.12, focusMode: 'cargo',
    vi: 'HOÀNG HÔN 17:00 · ĐÀ KÊ GỖ DUNNAGE · NỀN DỐC 3.0° & THƯỚC CAO ĐỘ 3D',
    en: '17:00 GOLDEN SUNSET · TIMBER DUNNAGE · 3.0° SLOPE & 3D ELEVATION RULER',
    action: 'setSkyAndSite',
    params: { clearFirst: true, preset: 'sunset', dunnageQty: '4', dunnageSection: '250x250', slopeDeg: 3.0, ruler: true }
  },
  {
    tSec: 48.0, chapter: 2, camMode: 'follow', pitchTarget: 0.26, distMult: 1.12, focusMode: 'rig',
    vi: '⚡ NHỚM CĂNG CÁP — KIỂM TRA PHÂN BỐ LỰC TRƯỚC KHI RỜI SÀN',
    en: '⚡ PRE-TENSIONING SLINGS — VERIFYING LOAD SHARE BEFORE LIFT-OFF',
    action: 'pretension',
    params: {}
  },
  {
    tSec: 51.0, chapter: 2, camMode: 'follow', pitchTarget: 0.25, distMult: 1.18, focusMode: 'rig',
    vi: '▶ NHẤC THỬ TẢI ĐỘNG LÊN KHÔNG TRUNG — BÁM MƯỢT CHUYỂN ĐỘNG NÂNG',
    en: '▶ DYNAMIC TRIAL LIFT — SMOOTH FOLLOW TRACKING ON SUSPENSION',
    action: 'trialLift',
    params: {}
  },

  // ── ACT 4 (00:57 – 01:17) — Storm & Sway (Brief 3.5s Hook Close-Up -> Wide Night Storm) ──
  {
    tSec: 57.0, chapter: 3, camMode: 'angle', targetYaw: 0.55, pitchTarget: 0.24, distMult: 0.58, focusMode: 'hook',
    vi: 'HỒI 4 · CẬN CẢNH NHANH MÓC CẨU, MA NÍ & HỆ CÁP CHỊU TẢI',
    en: 'ACT 4 · BRIEF CLOSE-UP — CRANE HOOK, SHACKLES & TAUT SLINGS',
    action: 'setFocusInspect',
    params: { clearFirst: true }
  },
  {
    tSec: 60.5, chapter: 3, camMode: 'fly', orbitDir: -1, yawRate: 0.08, pitchTarget: 0.30, distMult: 1.22, focusMode: 'rig',
    vi: 'TOÀN CẢNH XƯỞNG ĐÊM 22:00 · ĐÈN PHA CAO ÁP KHU VỰC LÀM VIỆC',
    en: 'WIDE 22:00 NIGHT SHIFT · HIGH-MAST WORK-ZONE FLOODLIGHTS',
    action: 'setAtmosphere',
    params: { clearFirst: true, preset: 'night' }
  },
  {
    tSec: 70.0, chapter: 3, camMode: 'lock', pitchTarget: 0.28, distMult: 1.24, focusMode: 'rig',
    vi: '⛈️ BÃO GIÓ 20 m/s · MƯA LỚN 85 mm/h & ĐỘNG LỰC CON LẮC ĐONG ĐƯA',
    en: '⛈️ 20 m/s STORM GALE · 85 mm/h HEAVY RAIN & PENDULUM SWAY',
    action: 'setWeatherAndSway',
    params: { windMs: 20, gust: true, rainMmH: 85, sway: true }
  },

  // ── ACT 5 (01:17 – 01:38) — 6-DOF Cable Rupture (Cut -> 3.3s Whip Close-Up -> Wide Tilt) ──
  {
    tSec: 77.2, chapter: 4, camMode: 'fly', orbitDir: 1, yawRate: 0.13, pitchTarget: 0.32, distMult: 1.18, focusMode: 'rig',
    vi: 'HỒI 5 · CẮT CÁP DƯỚI ĐẦU TIÊN ĐÚNG NHỊP — SÓNG QUẬT & MẤT CÂN BẰNG 6-DOF!',
    en: 'ACT 5 · FIRST LOWER SLING RUPTURE ON THE DROP — 6-DOF IMBALANCE!',
    action: 'cutDynamicCable',
    params: { clearFirst: true, preferTier: 'lower', fractureOn: true, shake: 0.32 }
  },
  {
    tSec: 78.2, chapter: 4, camMode: 'angle', targetYaw: 0.95, pitchTarget: 0.26, distMult: 0.72, focusMode: 'cargo',
    vi: 'CẬN CẢNH SÓNG QUẬT CÁP ĐỨT & PHẢN ỨNG NGHIÊNG TRỌNG TRƯỜNG',
    en: 'CLOSE-UP · PARTED CABLE WHIP & GRAVITY TILT RESPONSE',
    action: 'setFocusInspect',
    params: {}
  },
  {
    tSec: 81.5, chapter: 4, camMode: 'fly', orbitDir: -1, yawRate: 0.12, pitchTarget: 0.34, distMult: 1.24, focusMode: 'rig',
    vi: 'MỞ RỘNG TOÀN CẢNH — QUAN SÁT TOÀN HỆ TREO MẤT CÂN BẰNG 6-DOF',
    en: 'WIDE FRAMING — FULL-SYSTEM 6-DOF DYNAMIC IMBALANCE',
    action: 'setFocusInspect',
    params: {}
  },
  {
    tSec: 86.0, chapter: 4, camMode: 'follow', pitchTarget: 0.32, distMult: 1.24, focusMode: 'cargo',
    vi: 'CẮT TIẾP NHÁNH DƯỚI THỨ 2 — LẬT NGHIÊNG TRỌNG TRƯỜNG & VA CHẠM SÀN!',
    en: 'SECOND LOWER SLING RUPTURE — GRAVITY TILT & FLOOR IMPACT!',
    action: 'cutDynamicCable',
    params: { preferTier: 'lower', fractureOn: true, shake: 0.42 }
  },

  // ── ACT 6 (01:38 – 02:16) — Free-Fall Climax (Steady Lock) & Safe Recovery ──
  {
    tSec: 98.5, chapter: 5, camMode: 'lock', pitchTarget: 0.32, distMult: 1.28, focusMode: 'cargo',
    vi: 'HỒI 6 · CẮT CÁP CÒN LẠI — RƠI TỰ DO 6-DOF CHÂN THỰC XUỐNG SÀN!',
    en: 'ACT 6 · FINAL SLING RUPTURE — TRUE 6-DOF GRAVITY FREE-FALL!',
    action: 'cutDynamicCable',
    params: { clearFirst: true, preferTier: 'upper', cutAllTier: true, fractureOn: true, shake: 0.48 }
  },
  {
    tSec: 118.0, chapter: 5, camMode: 'fly', orbitDir: 1, yawRate: 0.10, pitchTarget: 0.28, distMult: 1.18, focusMode: 'rig',
    vi: '✨ HỒI PHỤC 100% AN TOÀN — NẮNG ĐẸP RỰC RỠ & NHẤC THỬ ÊM ÁI 0.0°',
    en: '✨ 100% SAFE RECOVERY — CLEAR SKIES & BALANCED 0.0° HERO LIFT',
    action: 'safeRecoveryLift',
    params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0, slopeDeg: 0 }
  },

  // ── ACT 7 (02:16 – 02:23) — Outro: Slow Crane-Out Pullback & Full Restore ──
  {
    tSec: 136.0, chapter: 6, camMode: 'fly', orbitDir: 1, yawRate: 0.06, pitchTarget: 0.50, distMult: 2.05, focusMode: 'rig',
    vi: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    en: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { clearFirst: true }
  }
]);
