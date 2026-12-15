// @purpose: 3 Kịch bản Demo Full-Track 8 Hồi v5.9 nhánh Xe–Moóc (Parabol A→B + Hạ rùa/Lệch/Nhớm/Micro-Jog căn gù + Chụp/Nhả STS + Bão + Cắt cáp bãi trống)

export function scaleTimelineToDuration(chapterTemplates, cueTemplates, totalDurationSec = 165.0) {
  const dur = Math.max(60, Number(totalDurationSec) || 165.0);
  const chapters = Object.freeze(chapterTemplates.map((ch) => Object.freeze({
    ...ch,
    tSec: +((ch.tNorm ?? 0) * dur).toFixed(2)
  })));
  const cues = Object.freeze(cueTemplates.map((c) => Object.freeze({
    ...c,
    tSec: +((c.tNorm ?? 0) * dur).toFixed(2)
  })));
  return { chapters, cues, totalDurationSec: dur };
}

function buildTransportChapters(modeLabel) {
  return Object.freeze([
    { id: 'reveal', tNorm: 0.00, vi: `Hồi 1 · Hero ${modeLabel}`, en: `Act 1 · Hero ${modeLabel}` },
    { id: 'unlock', tNorm: 0.10, vi: 'Hồi 2 · Chụp STS & Mở 4/4 Gù', en: 'Act 2 · STS Dock & Unlock 4/4' },
    { id: 'transfer', tNorm: 0.22, vi: 'Hồi 3 · Parabol & Căn Gù Khít', en: 'Act 3 · Parabolic & Precision Seat' },
    { id: 'cog', tNorm: 0.38, vi: 'Hồi 4 · Lệch Tâm CoG ≥6°', en: 'Act 4 · Eccentric CoG Tilt' },
    { id: 'storm', tNorm: 0.52, vi: 'Hồi 5 · Bão Cấp 8–9', en: 'Act 5 · Force 8–9 Storm' },
    { id: 'rupture', tNorm: 0.68, vi: 'Hồi 6 · Cắt 1 Cáp Bãi Trống', en: 'Act 6 · Safe Pad 1-Sling Cut' },
    { id: 'recovery', tNorm: 0.82, vi: 'Hồi 7 · Hồi Phục & Khóa Gù', en: 'Act 7 · Recover & Re-Lock 4/4' },
    { id: 'outro', tNorm: 0.93, vi: 'Hồi 8 · Kết Màn Toàn Cảnh', en: 'Act 8 · Hero Outro' }
  ]);
}

function buildTransportCues({ mode, unlockParams, setDownParams, relockRigId, modeTitleVi, modeTitleEn }) {
  return Object.freeze([
    {
      tNorm: 0.00, chapter: 0, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.08, pitchTarget: 0.23, distMult: 1.38, dollyToMult: 1.06, dollyDurSec: 15.0, focusMode: 'rig', timeLapse: true,
      vi: `HỒI 1 · ${modeTitleVi} — QUÉT GÓC THẤP TOÀN CẢNH & TIME-LAPSE BÃI PHẲNG 0.0°`,
      en: `ACT 1 · ${modeTitleEn} — LOW HERO SWEEP & TIME-LAPSE ON FLAT 0.0° QUAY`,
      action: 'cinemaReveal', params: { clearFirst: true, skyTime: '09:00', windMs: 3.5, gust: false, rainMmH: 0 }
    },
    {
      tNorm: 0.10, chapter: 1, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.66, pitchTarget: 0.25, distMult: 0.56, focusMode: 'cargo',
      vi: '⚡ HỒI 2 · CHỤP NÓC STS (FLIPPERS 0° → LỆCH NHẸ → KHÓA LED XANH 90°) / NHỚM CÁP S-CURVE',
      en: '⚡ ACT 2 · STS DOCKING (FLIPPERS 0° → MICRO-JOG → GREEN LOCK 90°) / S-CURVE PRE-TENSION',
      action: 'demoStsDockContainer', params: { clearFirst: true, angleGizmo: true, vectors: true, ruler: true, cog: true, durSec: 5.4 }
    },
    {
      tNorm: 0.165, chapter: 1, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.72, pitchTarget: 0.24, distMult: 0.34, focusMode: 'twistlock', focusRigId: 'A',
      vi: '🔓 MỞ 4/4 GÙ TWISTLOCK MOÓC A (90° → 0° · CONTAINER NGỒI KHÍT 0 MM)',
      en: '🔓 UNLOCKING 4/4 TRAILER A TWISTLOCKS (90° → 0° · CONTAINER SEATED FLUSH 0 MM)',
      action: 'transportUnlockTwistlocks', params: unlockParams
    },
    {
      tNorm: 0.22, chapter: 2, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.29, distMult: 1.04, focusMode: 'cargo',
      vi: '▶ HỒI 3 · QUỸ ĐẠO PARABOL A → B · HẠ RÙA LỆCH NHẸ → NHỚM +0.38m → MICRO-JOG CĂN TÂM 4 GÙ!',
      en: '▶ ACT 3 · PARABOLIC ARC A → B · CREEP MISALIGN → +0.38m RE-HOIST → MICRO-JOG PRECISION SEAT!',
      action: 'transportParabolicTransferCycle', params: { ...setDownParams, relockRigId, clearFirst: true, arcHeightM: 3.2, durSec: 21.0 }
    },
    {
      tNorm: 0.355, chapter: 2, camPreset: 'TWISTLOCK_MACRO', camMode: 'angle', targetYaw: 0.76, pitchTarget: 0.24, distMult: 0.36, focusMode: 'twistlock', focusRigId: relockRigId || 'A',
      vi: relockRigId ? `🔒 KHÓA CHẶT 4/4 GÙ XE ${relockRigId} (0° → 90°) & NHẢ NGÁNG STS (+1.2 m)!` : '✅ NGỒI KHÍT BÃI Y = 0.00 m — MỞ GÙ STS & RÚT NGÁNG LÊN +1.2 m!',
      en: relockRigId ? `🔒 LOCKING 4/4 TWISTLOCKS RIG ${relockRigId} (0° → 90°) & RELEASING STS (+1.2 m)!` : '✅ SEATED FLUSH AT Y = 0.00 m — UNLOCKING STS & LIFTING CLEAR (+1.2 m)!',
      action: 'demoStsReleaseSpreader', params: { relockRigId, durSec: 3.2 }
    },
    {
      tNorm: 0.38, chapter: 3, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'angle', targetYaw: 0.36, pitchTarget: 0.25, distMult: 1.08, focusMode: 'cargo',
      vi: '⚖️ HỒI 4 · THỬ NGHIỆM KÉO LỆCH TÂM CoG — NGHIÊNG MỘT BÊN ≥ 6° & VÉC-TƠ LỆCH TẢI!',
      en: '⚖️ ACT 4 · ECCENTRIC CoG STRESS TEST — ≥ 6° TILT & ASYMMETRIC LOAD VECTORS!',
      action: 'demoEccentricCogTilt', params: { unlockBeforeLiftRigId: relockRigId || null, cogXFraction: 0.16, tiltDeg: 7.5, cog: true, vectors: true, angleGizmo: true }
    },
    {
      tNorm: 0.465, chapter: 3, camPreset: 'TECH_INSPECT_ORBIT', camMode: 'fly', orbitDir: -1, yawRate: 0.09, pitchTarget: 0.28, distMult: 1.12, focusMode: 'rig',
      vi: '✅ CÂN BẰNG LẠI TÂM CoG = 0.00 m — KIỆN HÀNG ỔN ĐỊNH VỀ < 0.5°',
      en: '✅ RE-CENTERING CoG = 0.00 m — CARGO RE-LEVELS TO < 0.5°',
      action: 'demoEccentricCogTilt', params: { cogXFraction: 0, tiltDeg: 0, cog: true, vectors: true }
    },
    {
      tNorm: 0.52, chapter: 4, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'fly', orbitDir: -1, yawRate: 0.08, pitchTarget: 0.25, distMult: 1.14, focusMode: 'rig',
      vi: '⛈️ HỒI 5 · CA ĐÊM BÃO GIÓ CẤP 8–9 (21 m/s) · MƯA LỚN 85 mm/h & ĐÈN PHA BẾN CẢNG',
      en: '⛈️ ACT 5 · NIGHT FORCE 8–9 GALE (21 m/s) · 85 mm/h HEAVY RAIN & QUAY FLOODLIGHTS',
      action: 'setAtmosphere', params: { clearFirst: true, preset: 'night' }
    },
    {
      tNorm: 0.56, chapter: 4, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'lock', pitchTarget: 0.24, distMult: 1.12, focusMode: 'rig',
      vi: '💨 BÃO GIÓ 21 m/s & MA SÁT ƯỚT — ĐOÀN XE BÁM CHẮC TRÊN MẶT BÃI PHẲNG 0.0°',
      en: '💨 21 m/s STORM GUSTS & WET FRICTION — FLEET PLANTED ON FLAT 0.0° QUAY',
      action: 'setWeatherAndSway', params: { windMs: 21, gust: true, rainMmH: 85, rampSec: 3.0, sway: true }
    },
    {
      tNorm: 0.68, chapter: 5, camPreset: 'TRANSFER_CHASE_TRACK', camMode: 'follow', pitchTarget: 0.28, distMult: 1.08, focusMode: 'cargo',
      vi: '🛡️ HỒI 6 · ĐƯA KIỆN RA BÃI BÊ TÔNG TRỐNG AN TOÀN (TRÁNH 100% NÓC ĐẦU KÉO/RƠ-MOÓC)',
      en: '🛡️ ACT 6 · MOVING LOAD OVER CLEAR CONCRETE SAFETY ZONE (0% RISK TO TRUCKS)',
      action: 'transportMoveToSafeOpenPad', params: { clearFirst: true, durSec: 4.5 }
    },
    {
      tNorm: 0.725, chapter: 5, camPreset: 'STORM_IMPACT_DRAMATIC', camMode: 'angle', targetYaw: 0.80, pitchTarget: 0.24, distMult: 0.92, focusMode: 'cargo', beatSynced: true,
      vi: '💥 ĐÚNG CÚ DROP NHẠC — CẮT 1 NHÁNH CÁP XPBD TRÊN BÃI TRỐNG, TIA LỬA & BỤI BÊ TÔNG!',
      en: '💥 BEAT-DROP 1-SLING XPBD RUPTURE OVER SAFE PAD — SPARKS, DUST & IMPACT ZOOM!',
      action: 'cutDynamicCable', params: { clearFirst: true, preferTier: 'lower', allowCutOnOpenPad: true, fractureOn: true, shake: 0.30 }
    },
    {
      tNorm: 0.82, chapter: 6, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.09, pitchTarget: 0.28, distMult: 1.16, focusMode: 'rig',
      vi: '✨ HỒI 7 · HOÀNG HÔN HỒI PHỤC 100% — NỐI CÁP, ĐƯA HÀNG VỀ MOÓC & KHÓA LẠI 4/4 GÙ',
      en: '✨ ACT 7 · GOLDEN SUNSET 100% HEAL — RE-SEATING LOAD & RE-LOCKING 4/4 TWISTLOCKS',
      action: 'safeRecoveryLift', params: { clearFirst: true, preset: 'sunset', windMs: 3.5, gust: false, rainMmH: 0, relockRigId: relockRigId || 'A', mode }
    },
    {
      tNorm: 0.93, chapter: 7, camPreset: 'HERO_LOW_SWEEP', camMode: 'fly', orbitDir: 1, yawRate: 0.06, pitchTarget: 0.42, distMult: 1.48, focusMode: 'rig',
      vi: `🏆 HỒI 8 · HOÀN TẤT ${modeTitleVi} · SAFELIFT3D v5.9 DIGITAL TWIN`,
      en: `🏆 ACT 8 · ${modeTitleEn} COMPLETE · SAFELIFT3D v5.9 DIGITAL TWIN`,
      action: 'outroCraneOut', params: { clearFirst: true, preset: 'sunset', windMs: 3.5, rainMmH: 0 }
    }
  ]);
}

const T2T = scaleTimelineToDuration(
  buildTransportChapters('Xe A → B'),
  buildTransportCues({ mode: 'trailer_to_trailer', unlockParams: { rigId: 'A', ensureTargetOpenRigId: 'B' }, setDownParams: { rigId: 'B' }, relockRigId: 'B', modeTitleVi: 'SANG TẢI XE A → XE B', modeTitleEn: 'RIG A → RIG B TRANSFER' }),
  165.0
);
const T2G = scaleTimelineToDuration(
  buildTransportChapters('Xe A → Đất'),
  buildTransportCues({ mode: 'trailer_to_ground', unlockParams: { rigId: 'A' }, setDownParams: { targetSupportY: 0 }, relockRigId: null, modeTitleVi: 'DỠ HÀNG XE A → MẶT ĐẤT', modeTitleEn: 'RIG A → GROUND DISCHARGE' }),
  165.0
);
const G2T = scaleTimelineToDuration(
  buildTransportChapters('Đất → Xe A'),
  buildTransportCues({ mode: 'ground_to_trailer', unlockParams: { rigId: 'A' }, setDownParams: { rigId: 'A' }, relockRigId: 'A', modeTitleVi: 'XẾP HÀNG MẶT ĐẤT → XE A', modeTitleEn: 'GROUND → RIG A LOADING' }),
  165.0
);

export const DEMO_TRANSPORT_CHAPTERS_T2T = T2T.chapters;
export const DEMO_TRAILER_TO_TRAILER_CUES = T2T.cues;
export const DEMO_TRANSPORT_CHAPTERS_T2G = T2G.chapters;
export const DEMO_TRAILER_TO_GROUND_CUES = T2G.cues;
export const DEMO_TRANSPORT_CHAPTERS_G2T = G2T.chapters;
export const DEMO_GROUND_TO_TRAILER_CUES = G2T.cues;
