// @purpose: Kịch bản Showreel 7 Hồi Zero-Rebuild (giữ nguyên 100% kiện hàng/dầm/cáp hiện tại, không rebuild mesh, khớp chính xác 143s bản nhạc safelift-demo-theme.mp3)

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
 * Zero-Rebuild beat-locked Showreel cues for public/audio/safelift-demo-theme.mp3 (02:23 / 143s).
 * NEVER changes cargo, beam, or sling geometry — operates 100% live on the user's active lifting plan.
 */
export const DEMO_CUES = Object.freeze([
  // ── ACT 1 (00:00 – 00:19) — Cinema Reveal: Pure Cinema Mode + Dark Studio + Dolly Zoom-In 2.4x -> 1.15x ──
  {
    tSec: 0.0, chapter: 0, yawRate: 0.08, pitchTarget: 0.16, distMult: 2.4, dollyToMult: 1.15, dollyDurSec: 18.8, focusMode: 'rig',
    vi: 'HỒI 1 · CINEMA REVEAL — TRÌNH DIỄN TRỰC TIẾP TRÊN PHƯƠNG ÁN NÂNG HẠ CỦA BẠN',
    en: 'ACT 1 · CINEMA REVEAL — LIVE SHOWREEL ON YOUR ACTIVE LIFTING PLAN',
    action: 'cinemaReveal',
    params: { preset: 'dark_studio', cad: false, xray: false, cog: false, angleGizmo: false, vectors: false, ruler: false, windMs: 3.5, gust: false, rainMmH: 0 }
  },

  // ── ACT 2 (00:19 – 00:38) — Visual & CAD Detail (Drop 1) ──
  {
    tSec: 19.0, chapter: 1, yawRate: 0.30, pitchTarget: 0.28, distMult: 1.18, focusMode: 'rig', beatPunch: true,
    vi: 'HỒI 2 · NÉT VẼ KHUNG KỸ THUẬT CAD EDGES — ĐỘ CHÍNH XÁC HÌNH HỌC 3D',
    en: 'ACT 2 · TECHNICAL CAD FEATURE EDGES — 3D GEOMETRIC PRECISION',
    action: 'setVisualOverlays',
    params: { cad: true, xray: false, cog: false, angleGizmo: false, vectors: false }
  },
  {
    tSec: 23.0, chapter: 1, yawRate: -0.32, pitchTarget: 0.24, distMult: 1.12, focusMode: 'cargo', beatPunch: true,
    vi: 'SOI XUYÊN X-RAY & CHIẾU TRỌNG TÂM CoG TRONG KHÔNG GIAN 3D',
    en: 'X-RAY STRUCTURAL VIEW & 3D CENTRE OF GRAVITY (CoG) PROJECTION',
    action: 'setVisualOverlays',
    params: { cad: true, xray: true, cog: true }
  },
  {
    tSec: 26.0, chapter: 1, yawRate: 0.34, pitchTarget: 0.30, distMult: 1.18, focusMode: 'rig', beatPunch: true,
    vi: 'CUNG GÓC SLING β/α & TRƯỜNG VÉC-TƠ LỰC CĂNG CÁP THỜI GIAN THỰC',
    en: 'LIVE SLING ANGLE GIZMO (β/α) & 3D TENSION FORCE VECTOR FIELD',
    action: 'setVisualOverlays',
    params: { xray: false, cog: true, angleGizmo: true, vectors: true }
  },
  {
    tSec: 28.5, chapter: 1, yawRate: 0.03, pitchTarget: 0.22, distMult: 1.28, focusMode: 'rig',
    vi: 'CHUYỂN 1 CHẠM: BẢN VẼ 2D ORTHOGRAPHIC · LIGHT CAD SHEET',
    en: 'ONE-TAP BLUEPRINT: 2D ORTHOGRAPHIC PROJECTION · LIGHT CAD SHEET',
    action: 'setProjectionAndTheme',
    params: { mode2D: true, preset: 'print_plan' }
  },
  {
    tSec: 33.0, chapter: 1, yawRate: 0.28, pitchTarget: 0.26, distMult: 1.20, focusMode: 'rig', beatPunch: true,
    vi: 'TRỞ VỀ 3D PHỐI CẢNH · PHÒNG ĐÈN DARK STUDIO CAE',
    en: 'BACK TO 3D PERSPECTIVE · DARK STUDIO CAE LIGHTING',
    action: 'setProjectionAndTheme',
    params: { mode2D: false, preset: 'dark_studio', cad: false }
  },

  // ── ACT 3 (00:38 – 00:57) — Site Environment & Trial Lift ──
  {
    tSec: 38.0, chapter: 2, yawRate: 0.18, pitchTarget: 0.26, distMult: 1.30, focusMode: 'rig',
    vi: 'HỒI 3 · BẦU TRỜI KHÍ QUYỂN 09:00 SÁNG — ÁNH SÁNG TÁN XẠ THỰC TẾ',
    en: 'ACT 3 · 09:00 MORNING ATMOSPHERIC SKY — PHYSICALLY BASED SUNLIGHT',
    action: 'setSkyAndSite',
    params: { skyTime: '09:00', vectors: true, angleGizmo: true }
  },
  {
    tSec: 42.0, chapter: 2, yawRate: 0.20, pitchTarget: 0.24, distMult: 1.26, focusMode: 'cargo',
    vi: 'HOÀNG HÔN 17:00 · ĐÀ KÊ GỖ DUNNAGE · NỀN DỐC 3.0° & THƯỚC CAO ĐỘ 3D',
    en: '17:00 GOLDEN SUNSET · TIMBER DUNNAGE · 3.0° SLOPE & 3D ELEVATION RULER',
    action: 'setSkyAndSite',
    params: { preset: 'sunset', dunnageQty: '4', dunnageSection: '250x250', slopeDeg: 3.0, ruler: true }
  },
  {
    tSec: 48.0, chapter: 2, yawRate: 0.22, pitchTarget: 0.22, distMult: 1.20, focusMode: 'rig', beatPunch: true,
    vi: '⚡ NHỚM CĂNG CÁP — KIỂM TRA PHÂN BỐ LỰC & GÓC SLING TRƯỚC KHI RỜI SÀN',
    en: '⚡ PRE-TENSIONING SLINGS — VERIFYING LOAD SHARE BEFORE LIFT-OFF',
    action: 'pretension',
    params: {}
  },
  {
    tSec: 51.0, chapter: 2, yawRate: 0.20, pitchTarget: 0.18, distMult: 1.28, focusMode: 'rig', beatPunch: true,
    vi: '▶ NHẤC THỬ TẢI ĐỘNG LÊN KHÔNG TRUNG — CÂN BẰNG CHUẨN KỸ THUẬT',
    en: '▶ DYNAMIC TRIAL LIFT — BALANCED SUSPENSION CLEARANCE',
    action: 'trialLift',
    params: {}
  },

  // ── ACT 4 (00:57 – 01:17) — Storm & Sway (Breakdown) ──
  {
    tSec: 57.0, chapter: 3, yawRate: 0.08, pitchTarget: 0.14, distMult: 0.68, focusMode: 'hook',
    vi: 'HỒI 4 · CẬN CẢNH MÓC CẨU, MA NÍ & HỆ CÁP TREO ĐANG CHỊU TẢI',
    en: 'ACT 4 · CLOSE-UP INSPECTION — CRANE HOOK, SHACKLES & TAUT SLINGS',
    action: 'setFocusInspect',
    params: { ruler: true, angleGizmo: true }
  },
  {
    tSec: 62.0, chapter: 3, yawRate: -0.09, pitchTarget: 0.16, distMult: 0.78, focusMode: 'hook',
    vi: 'XƯỞNG ĐÊM 22:00 · BẬT ĐÈN PHA CAO ÁP KHU VỰC LÀM VIỆC',
    en: '22:00 NIGHT SHIFT · HIGH-MAST WORK-ZONE FLOODLIGHTS ENGAGED',
    action: 'setAtmosphere',
    params: { preset: 'night' }
  },
  {
    tSec: 70.0, chapter: 3, yawRate: 0.18, pitchTarget: 0.24, distMult: 1.28, focusMode: 'rig', beatPunch: true,
    vi: '⛈️ BÃO GIÓ 20 m/s · MƯA LỚN 85 mm/h & ĐỘNG LỰC CON LẮC ĐONG ĐƯA',
    en: '⛈️ 20 m/s STORM GALE · 85 mm/h HEAVY RAIN & PENDULUM SWAY',
    action: 'setWeatherAndSway',
    params: { windMs: 20, gust: true, rainMmH: 85, sway: true }
  },

  // ── ACT 5 (01:17 – 01:38) — 6-DOF Cable Rupture (Drop 2) ──
  {
    tSec: 77.2, chapter: 4, yawRate: 0.36, pitchTarget: 0.26, distMult: 1.22, focusMode: 'rig', beatPunch: true,
    vi: 'HỒI 5 · CẮT CÁP DƯỚI ĐẦU TIÊN ĐÚNG NHỊP — SÓNG QUẬT & MẤT CÂN BẰNG 6-DOF!',
    en: 'ACT 5 · FIRST LOWER SLING RUPTURE ON THE DROP — 6-DOF IMBALANCE!',
    action: 'cutDynamicCable',
    params: { preferTier: 'lower', fractureOn: true, shake: 0.36 }
  },
  {
    tSec: 86.0, chapter: 4, yawRate: -0.38, pitchTarget: 0.28, distMult: 1.26, focusMode: 'rig', beatPunch: true,
    vi: 'CẮT TIẾP NHÁNH DƯỚI THỨ 2 — LẬT NGHIÊNG TRỌNG TRƯỜNG & VA CHẠM SÀN!',
    en: 'SECOND LOWER SLING RUPTURE — GRAVITY TILT, WHIP & FLOOR IMPACT!',
    action: 'cutDynamicCable',
    params: { preferTier: 'lower', fractureOn: true, shake: 0.46 }
  },

  // ── ACT 6 (01:38 – 02:16) — Free-Fall Climax & Safe Recovery (Drop 3) ──
  {
    tSec: 98.5, chapter: 5, yawRate: 0.40, pitchTarget: 0.30, distMult: 1.32, focusMode: 'cargo', beatPunch: true,
    vi: 'HỒI 6 · CẮT CÁP CÒN LẠI — RƠI TỰ DO 6-DOF CHÂN THỰC XUỐNG SÀN!',
    en: 'ACT 6 · FINAL SLING RUPTURE — TRUE 6-DOF GRAVITY FREE-FALL!',
    action: 'cutDynamicCable',
    params: { preferTier: 'upper', cutAllTier: true, fractureOn: true, shake: 0.56 }
  },
  {
    tSec: 118.0, chapter: 5, yawRate: 0.18, pitchTarget: 0.22, distMult: 1.22, focusMode: 'rig', beatPunch: true,
    vi: '✨ HỒI PHỤC 100% AN TOÀN — NẮNG ĐẸP RỰC RỠ & NHẤC THỬ ÊM ÁI 0.0°',
    en: '✨ 100% SAFE RECOVERY — CLEAR SKIES & BALANCED 0.0° HERO LIFT',
    action: 'safeRecoveryLift',
    params: { skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0, slopeDeg: 0, vectors: true, angleGizmo: true, ruler: false, cad: false, xray: false }
  },

  // ── ACT 7 (02:16 – 02:23) — Outro: Crane-Out Pullback & Full Clean Restore ──
  {
    tSec: 136.0, chapter: 6, yawRate: 0.08, pitchTarget: 0.52, distMult: 2.35, focusMode: 'rig',
    vi: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    en: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    action: 'outroCraneOut',
    params: { vectors: false, angleGizmo: false, cog: false, ruler: false, cad: false, xray: false }
  }
]);
