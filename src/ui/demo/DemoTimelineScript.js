// @purpose: Kịch bản 7 Hồi trình diễn 3D Demo khớp chính xác từng cú Drop & nhịp phách bản nhạc (chỉ dùng hook_only không cẩu 3D, có thời tiết gió mưa, ánh sáng ngày/đêm/hoàng hôn và tốc độ Flycam theo nhạc)

export const DEMO_CHAPTERS = Object.freeze([
  { id: 'intro', tSec: 0.0, vi: 'Hồi 1 · Studio 3D', en: 'Act 1 · 3D Studio' },
  { id: 'drop1', tSec: 19.0, vi: 'Hồi 2 · Hoán Đổi Bộ Treo', en: 'Act 2 · Rigging Swap' },
  { id: 'morph', tSec: 38.0, vi: 'Hồi 3 · Thông Số & 2D CAD', en: 'Act 3 · Params & 2D CAD' },
  { id: 'storm', tSec: 57.0, vi: 'Hồi 4 · Bão Đêm & Gió Mưa', en: 'Act 4 · Night Storm' },
  { id: 'drop2', tSec: 77.2, vi: 'Hồi 5 · Cắt Cáp 6-DOF', en: 'Act 5 · 6-DOF Rupture' },
  { id: 'drop3', tSec: 98.5, vi: 'Hồi 6 · Rơi Tự Do & Phá Hủy', en: 'Act 6 · Free-Fall Chaos' },
  { id: 'outro', tSec: 124.0, vi: 'Hồi 7 · An Toàn & Kết Màn', en: 'Act 7 · Hero Finale' }
]);

/**
 * Beat-locked choreography cues synchronized to audio.currentTime (seconds) of safelift-demo-theme.mp3 (02:23).
 * Camera speed (`yawRate`) slows down on Intro/Breakdown/Outro and accelerates dynamically on Drops 1, 2, 3.
 */
export const DEMO_CUES = Object.freeze([
  // ── ACT 1: INTRO ARPEGGIO (00:00 – 00:19) — Slow cinematic reveal ──
  {
    tSec: 0.0, chapter: 0, yawRate: 0.09, pitchAmp: 0.06,
    vi: 'HỒI 1 · KHỞI ĐỘNG PHÒNG MÔ PHỎNG KỸ THUẬT 3D SAFELIFT3D',
    en: 'ACT 1 · LAUNCHING SAFELIFT3D ENGINEERING DIGITAL TWIN',
    action: 'setupScene',
    params: { cargo: 'flatrack', beam: 'spreader', sling: 'chain', preset: 'dark_studio', windMs: 3.5, rainMmH: 0, vectors: false, cad: false, xray: false, ruler: false }
  },
  {
    tSec: 9.5, chapter: 0, yawRate: 0.13, pitchAmp: 0.08,
    vi: 'ÁNH SÁNG THỜI GIAN THỰC · ĐO GÓC SLING & THƯỚC CAO ĐỘ 3D',
    en: 'REAL-TIME ATMOSPHERIC LIGHTING · 3D SLING ANGLES & ELEVATION RULER',
    action: 'setAtmosphere',
    params: { preset: 'liebherr_studio', ruler: true, vectors: false }
  },

  // ── ACT 2: DROP 1 (00:19 – 00:38) — Fast beat-locked Rigging & Cargo Swap ──
  {
    tSec: 19.0, chapter: 1, yawRate: 0.36, pitchAmp: 0.14, beatPunch: true,
    vi: 'HỒI 2 · HOÁN ĐỔI PHƯƠNG ÁN THEO NHỊP — ISO 40FT + SPREADER + XÍCH',
    en: 'ACT 2 · BEAT-LOCKED RIGGING SWAP — ISO 40FT + SPREADER + CHAIN',
    action: 'swapRig',
    params: { cargo: 'iso40', beam: 'spreader', sling: 'chain', vectors: true, cad: false, xray: false }
  },
  {
    tSec: 22.8, chapter: 1, yawRate: -0.38, pitchAmp: 0.14, beatPunch: true,
    vi: 'DẦM H-BEAM 4 ĐIỂM · CÁP THÉP & VÉC-TƠ LỰC CĂNG 3D',
    en: '4-POINT H-BEAM SPREADER · WIRE ROPE & 3D FORCE VECTORS',
    action: 'swapRig',
    params: { cargo: 'iso40', beam: 'frame', sling: 'wire', vectors: true, cad: false, xray: false }
  },
  {
    tSec: 26.6, chapter: 1, yawRate: 0.40, pitchAmp: 0.15, beatPunch: true,
    vi: 'NGÁNG CONTAINER STS STINIS / BROMMA · ISO 40FT HIGH CUBE',
    en: 'STS CONTAINER SPREADER (BROMMA/STINIS) · ISO 40FT HIGH CUBE',
    action: 'swapRig',
    params: { cargo: 'iso40hc', beam: 'container_spreader', sling: 'wire', vectors: true }
  },
  {
    tSec: 30.4, chapter: 1, yawRate: -0.40, pitchAmp: 0.15, beatPunch: true,
    vi: 'NGÁNG BASKET 2 THANH · CÁP VẢI TỔNG HỢP & FLAT RACK OOG',
    en: 'DUAL-BAR BASKET SPREADER · SYNTHETIC WEBBING & OOG FLAT RACK',
    action: 'swapRig',
    params: { cargo: 'flatrack', beam: 'basket', sling: 'web', vectors: true }
  },
  {
    tSec: 34.2, chapter: 1, yawRate: 0.42, pitchAmp: 0.16, beatPunch: true,
    vi: 'BỒN ISO TANK · DẦM LIFTING BEAM · CHẾ ĐỘ KHUNG CAD & X-RAY',
    en: 'ISO TANK · LIFTING BEAM · LIVE CAD WIREFRAME & X-RAY INSPECTION',
    action: 'swapRig',
    params: { cargo: 'isotank', beam: 'lifting_beam', sling: 'round_sling', cad: true, xray: true, vectors: true }
  },

  // ── ACT 3: GROOVE (00:38 – 00:57) — Live Parameter Morph, 2D CAD & Trial Lift ──
  {
    tSec: 38.0, chapter: 2, yawRate: 0.22, pitchAmp: 0.09,
    vi: 'HỒI 3 · TINH CHỈNH THÔNG SỐ TRỰC TIẾP — NẮNG HOÀNG HÔN',
    en: 'ACT 3 · LIVE ENGINEERING PARAMETER MORPH — GOLDEN SUNSET',
    action: 'setupScene',
    params: { cargo: 'flatrack', beam: 'spreader', sling: 'wire', preset: 'sunset', cad: false, xray: false, vectors: true, ruler: true }
  },
  {
    tSec: 41.4, chapter: 2, yawRate: 0.25, pitchAmp: 0.10,
    vi: 'THAY ĐỔI CHIỀU DÀI DẦM NGÁNG & CHỦNG LOẠI XÍCH THÉP TỨC THÌ',
    en: 'LIVE SPREADER SPAN & GRADE-100 CHAIN MORPHING',
    action: 'morphParams',
    params: { beamL: 12.6, sling: 'chain', cogX: 0.45 }
  },
  {
    tSec: 44.8, chapter: 2, yawRate: 0.12, pitchAmp: 0.05,
    vi: 'CHUYỂN 1 CHẠM: BẢN VẼ KỸ THUẬT 2D ORTHOGRAPHIC · LIGHT CAD SHEET',
    en: 'ONE-TAP BLUEPRINT: 2D ORTHOGRAPHIC PROJECTION · LIGHT CAD SHEET',
    action: 'setProjectionAndTheme',
    params: { mode2D: true, preset: 'print_plan', sling: 'wire', cogX: 0.0 }
  },
  {
    tSec: 48.2, chapter: 2, yawRate: 0.24, pitchAmp: 0.10, beatPunch: true,
    vi: 'TRỞ VỀ 3D PHỐI CẢNH · NHỚM CĂNG CÁP CHUẨN BỊ NÂNG TẢI 25 TẤN',
    en: 'BACK TO 3D PERSPECTIVE · PRE-TENSIONING 25-TONNE RIG',
    action: 'pretensionAndPrep',
    params: { mode2D: false, preset: 'dark_studio', beamL: 12.2 }
  },
  {
    tSec: 50.6, chapter: 2, yawRate: 0.20, pitchAmp: 0.09,
    vi: 'NHẤC THỬ TẢI ĐỘNG LÊN 3,0 MÉT — KIỂM SOÁT GÓC β & HỆ SỐ TF',
    en: 'TRIAL LIFT TO 3.0M CLEARANCE — LIVE β ANGLE & TENSION FACTOR',
    action: 'trialLift',
    params: {}
  },

  // ── ACT 4: BREAKDOWN (00:57 – 01:17) — Slow Moody Night Storm & Rain Build-Up ──
  {
    tSec: 57.0, chapter: 3, yawRate: 0.08, pitchAmp: 0.05,
    vi: 'HỒI 4 · XƯỞNG ĐÊM · BÃO GIÓ 20 m/s & MƯA LỚN 85 mm/h',
    en: 'ACT 4 · NIGHT PORT FLOODLIGHTS · 20 m/s GALE & 85 mm/h HEAVY RAIN',
    action: 'setWeatherStorm',
    params: { preset: 'night', windMs: 20, gust: true, rainMmH: 85, fractureOn: true, ruler: true }
  },
  {
    tSec: 68.0, chapter: 3, yawRate: -0.10, pitchAmp: 0.06,
    vi: 'ĐỘNG LỰC HỌC CON LẮC TRONG BÃO · MÔ PHỎNG LỰC KHÍ ĐỘNG THỰC TẾ',
    en: 'AERODYNAMIC STORM PENDULUM DRIFT · LIVE WIND & RAIN LOADS',
    action: 'triggerSwing',
    params: {}
  },
  {
    tSec: 72.5, chapter: 3, yawRate: 0.22, pitchAmp: 0.11,
    vi: '⚡ SẴN SÀNG THỬ NGHIỆM PHÁ HỦY & VẬT LÝ TRỌNG TRƯỜNG 6-DOF...',
    en: '⚡ ARMING 6-DOF GRAVITY RUPTURE & DESTRUCTION PHYSICS...',
    action: 'setAtmosphere',
    params: { preset: 'overcast', vectors: true }
  },

  // ── ACT 5: DROP 2 (01:17 – 01:38) — Beat-Locked Cable Cuts & OOG Slide ──
  {
    tSec: 77.2, chapter: 4, yawRate: 0.42, pitchAmp: 0.16, beatPunch: true,
    vi: 'HỒI 5 · CẮT CÁP DƯỚI LP1 ĐÚNG NHỊP — SÓNG QUẬT & MẤT CÂN BẰNG 6-DOF!',
    en: 'ACT 5 · LIVE LEG LP1 CUT ON THE DROP — 6-DOF GRAVITY IMBALANCE!',
    action: 'cutCable',
    params: { role: 'leg', index: 0, shake: 0.35 }
  },
  {
    tSec: 84.8, chapter: 4, yawRate: -0.44, pitchAmp: 0.16, beatPunch: true,
    vi: 'CẮT TIẾP LP4 — ĐỨT DÂY CHẰNG OOG · THÙNG GỖ TRƯỢT VĂNG THỰC TẾ!',
    en: 'SECOND CUT LP4 — OOG LASHING SNAP · REAL COULOMB SLIDE & IMPACT!',
    action: 'cutCable',
    params: { role: 'leg', index: 3, shake: 0.45 }
  },
  {
    tSec: 91.5, chapter: 4, yawRate: 0.28, pitchAmp: 0.12,
    vi: 'CHUYỂN CẢNH NHANH — ISO 40FT + H-BEAM NÂNG CAO DƯỚI HOÀNG HÔN',
    en: 'RAPID RELOAD — ISO 40FT + H-BEAM HIGH LIFT AT SUNSET',
    action: 'resetAndLift',
    params: { cargo: 'iso40', beam: 'frame', sling: 'wire', preset: 'sunset', windMs: 6, rainMmH: 0, vectors: true }
  },

  // ── ACT 6: DROP 3 CLIMAX (01:38 – 02:16) — Free-Fall Drop & Storm Fracture ──
  {
    tSec: 98.5, chapter: 5, yawRate: 0.46, pitchAmp: 0.18, beatPunch: true,
    vi: 'HỒI 6 · CẮT CẢ 2 CÁP TRÊN H-BEAM — RƠI TỰ DO 6-DOF (TẢI MÓC → 0.00 T)!',
    en: 'ACT 6 · FULL UPPER SLING RUPTURE — TRUE 6-DOF FREE-FALL (HOOK → 0.00 T)!',
    action: 'cutUpperBoth',
    params: { shake: 0.55 }
  },
  {
    tSec: 109.5, chapter: 5, yawRate: -0.34, pitchAmp: 0.14, beatPunch: true,
    vi: 'XE BUÝT 10T · CÁP 4 NHÁNH TRỰC TIẾP · BÃO MƯA 95 mm/h & VA CHẠM VỠ GƯƠNG',
    en: '10T BUS · 4-LEG BRIDLE · 95 mm/h STORM & STRUCTURAL FRACTURE',
    action: 'resetAndLift',
    params: { cargo: 'car', beam: 'none', sling: 'chain', preset: 'night', windMs: 24, gust: true, rainMmH: 95, fractureOn: true, cogX: 0.65 }
  },
  {
    tSec: 116.5, chapter: 5, yawRate: 0.44, pitchAmp: 0.16, beatPunch: true,
    vi: 'CẮT CÁP TRONG BÃO ĐÊM — KIỂM CHỨNG ĐỘ BỀN CHI TIẾT & HƯ HẠI ĐỘNG NĂNG',
    en: 'NIGHT STORM RUPTURE — KINETIC IMPACT DAMAGE & DEBRIS PHYSICS',
    action: 'cutCable',
    params: { role: 'leg', index: 0, shake: 0.42 }
  },

  // ── ACT 7: HERO FINALE & OUTRO (02:04 – 02:23) — Clean Balanced Showcase ──
  {
    tSec: 124.0, chapter: 6, yawRate: 0.16, pitchAmp: 0.08,
    vi: 'HỒI 7 · TRỜI QUANG MÂY TẠNH — PHƯƠNG ÁN NÂNG HẠ CHUẨN AN TOÀN 0.0°',
    en: 'ACT 7 · CLEAR SKIES — BALANCED 0.0° ASME-COMPLIANT HERO LIFT',
    action: 'resetAndLift',
    params: { cargo: 'flatrack', beam: 'spreader', sling: 'wire', preset: 'liebherr_studio', windMs: 3.5, gust: false, rainMmH: 0, vectors: true, ruler: true, cad: false, xray: false }
  },
  {
    tSec: 136.0, chapter: 6, yawRate: 0.07, pitchAmp: 0.04,
    vi: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    en: 'SAFELIFT3D · HEAVY RIGGING & LIFT PLANNER — CAE DIGITAL TWIN',
    action: 'outroGlide',
    params: {}
  }
]);
