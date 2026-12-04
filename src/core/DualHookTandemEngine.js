// @purpose: Lõi cân bằng tĩnh học thuần SI cho Chế độ 2 Móc Cẩu (Dual-Hook Tandem Lift & Upending 0°→90°) với 2 Biên Móc Tham Khảo độc lập

export const DEFAULT_DUAL_HOOK_CONFIG = Object.freeze({
  enabled: false,
  mode: 'tandem', // 'tandem' | 'upending'
  pitchDeg: 0,    // 0 (horizontal) -> 90 (vertical upended)
  mainAttachRatio: 0.90, // 0..1 along cargo length from tail (0) to head (1)
  tailAttachRatio: 0.10,
  mainHookEnv: { hookSwlT: 60.0, maxHeadroomM: 24.0, daf: 1.10 },
  tailHookEnv: { hookSwlT: 35.0, maxHeadroomM: 18.0, daf: 1.10 }
});

function clamp(v, lo, hi, fb) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fb;
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Pure SI Dual-Hook equilibrium solver for Tandem Lift & Horizontal-to-Vertical Upending.
 * Guarantees exact vertical equilibrium: mainStaticT + tailStaticT === totalStaticT at all angles.
 */
export function evaluateDualHookLift({
  mode = 'tandem',
  cargoWeightT = 42.0,
  riggingWeightT = 3.0,
  cargoLengthM = 12.0,
  cargoDiameterM = 2.6,
  cogOffsetM = 0.0,
  mainAttachRatio = 0.90,
  tailAttachRatio = 0.10,
  pitchDeg = 0.0,
  mainHookHeightM = 16.0,
  mainHookEnv = DEFAULT_DUAL_HOOK_CONFIG.mainHookEnv,
  tailHookEnv = DEFAULT_DUAL_HOOK_CONFIG.tailHookEnv
} = {}) {
  const m = mode === 'upending' ? 'upending' : 'tandem';
  const Wcargo = Math.max(0.1, Number(cargoWeightT) || 42.0);
  const Wrig = Math.max(0, Number(riggingWeightT) || 0);
  const totalStaticT = Wcargo + Wrig;
  const L = Math.max(2.0, Number(cargoLengthM) || 12.0);
  const D = Math.max(0.5, Number(cargoDiameterM) || 2.6);

  const rMain = clamp(mainAttachRatio, 0.55, 0.98, 0.90);
  const rTail = clamp(tailAttachRatio, 0.02, 0.45, 0.10);
  const xMain = rMain * L;
  const xTail = rTail * L;
  const span = Math.max(0.5, xMain - xTail);

  // CoG position from tail end (0 .. L)
  const xCog = clamp(L * 0.5 + (Number(cogOffsetM) || 0), xTail + 0.05, xMain - 0.05, L * 0.5);
  const baseTailShare = clamp((xMain - xCog) / span, 0.02, 0.98, 0.5);

  const thetaDeg = m === 'upending' ? clamp(pitchDeg, 0, 90, 0) : 0;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  // In Upending: as pitch approaches 90 deg, tail hook smoothly transfers load to main hook
  const tailShare = m === 'upending' ? baseTailShare * Math.cos(thetaRad) : baseTailShare;
  const mainShare = 1.0 - tailShare;

  const mainStaticT = totalStaticT * mainShare;
  const tailStaticT = totalStaticT * tailShare;

  const mainSwl = clamp(mainHookEnv?.hookSwlT, 1, 5000, 60);
  const mainDaf = clamp(mainHookEnv?.daf, 1.0, 2.5, 1.10);
  const mainMaxH = clamp(mainHookEnv?.maxHeadroomM, 4, 120, 24);

  const tailSwl = clamp(tailHookEnv?.hookSwlT, 1, 5000, 35);
  const tailDaf = clamp(tailHookEnv?.daf, 1.0, 2.5, 1.10);
  const tailMaxH = clamp(tailHookEnv?.maxHeadroomM, 4, 120, 18);

  const mainFactoredT = mainStaticT * mainDaf;
  const tailFactoredT = tailStaticT * tailDaf;
  const mainUtilPct = (mainFactoredT / mainSwl) * 100;
  const tailUtilPct = (tailFactoredT / tailSwl) * 100;

  // Geometry check during upending: keep tail end clear of ground (y >= 0.30m)
  const slingDropM = 2.5;
  const mainLugY = Math.max(2.0, (Number(mainHookHeightM) || 16.0) - slingDropM);
  const tailEndY = mainLugY - span * Math.sin(thetaRad) - (D * 0.5) * Math.cos(thetaRad);
  const requiredMainHeadroomM = (D * 0.5) * Math.cos(thetaRad) + span * Math.sin(thetaRad) + slingDropM + 1.0;

  const warnings = [];
  if (mainUtilPct > 100) {
    warnings.push({
      code: 'MAIN_HOOK_OVERLOAD',
      severity: 'CRITICAL',
      vi: `🔴 Móc Chính #1 quá tải: ${mainFactoredT.toFixed(1)} T / ${mainSwl.toFixed(1)} T (${mainUtilPct.toFixed(1)}%).`,
      en: `🔴 Main Hook #1 overload: ${mainFactoredT.toFixed(1)} t / ${mainSwl.toFixed(1)} t (${mainUtilPct.toFixed(1)}%).`
    });
  } else if (mainUtilPct > 75) {
    warnings.push({
      code: 'MAIN_TANDEM_DERATE_CAUTION',
      severity: 'CAUTION',
      vi: `⚠️ Móc Chính #1 đạt ${mainUtilPct.toFixed(1)}% (> 75% ngưỡng khuyến nghị khi cẩu phối hợp 2 móc).`,
      en: `⚠️ Main Hook #1 at ${mainUtilPct.toFixed(1)}% (> 75% tandem lift supervision threshold).`
    });
  }

  if (tailUtilPct > 100) {
    warnings.push({
      code: 'TAIL_HOOK_OVERLOAD',
      severity: 'CRITICAL',
      vi: `🔴 Móc Phụ/Đuôi #2 quá tải: ${tailFactoredT.toFixed(1)} T / ${tailSwl.toFixed(1)} T (${tailUtilPct.toFixed(1)}%).`,
      en: `🔴 Tail Hook #2 overload: ${tailFactoredT.toFixed(1)} t / ${tailSwl.toFixed(1)} t (${tailUtilPct.toFixed(1)}%).`
    });
  } else if (tailUtilPct > 75) {
    warnings.push({
      code: 'TAIL_TANDEM_DERATE_CAUTION',
      severity: 'CAUTION',
      vi: `⚠️ Móc Phụ #2 đạt ${tailUtilPct.toFixed(1)}% (> 75% ngưỡng khuyến nghị cẩu 2 móc).`,
      en: `⚠️ Tail Hook #2 at ${tailUtilPct.toFixed(1)}% (> 75% tandem lift threshold).`
    });
  }

  if (m === 'upending' && tailEndY < 0.30) {
    warnings.push({
      code: 'TAIL_GROUND_STRIKE',
      severity: 'CRITICAL',
      vi: `🔴 Đuôi kiện hàng chạm/quá sát đất khi dựng đứng (${tailEndY.toFixed(2)} m < 0.30 m) — cần nâng cao Móc Chính #1!`,
      en: `🔴 Tail end ground clearance violation during upending (${tailEndY.toFixed(2)} m < 0.30 m)—raise Main Hook #1!`
    });
  }

  if (requiredMainHeadroomM > mainMaxH) {
    warnings.push({
      code: 'MAIN_HEADROOM_EXCEEDED',
      severity: 'CRITICAL',
      vi: `🔴 Dựng đứng ${thetaDeg.toFixed(0)}° cần trần Móc Chính ${requiredMainHeadroomM.toFixed(1)} m (> trần khả dụng ${mainMaxH.toFixed(1)} m).`,
      en: `🔴 Upending to ${thetaDeg.toFixed(0)}° requires ${requiredMainHeadroomM.toFixed(1)} m headroom (> ${mainMaxH.toFixed(1)} m limit).`
    });
  }

  const hasCrit = warnings.some((w) => w.severity === 'CRITICAL');
  const status = hasCrit ? 'OVERLOAD' : (warnings.length ? 'CAUTION' : 'OK');

  return {
    mode: m,
    pitchDeg: thetaDeg,
    totalStaticT,
    mainSharePct: Math.round(mainShare * 1000) / 10,
    tailSharePct: Math.round(tailShare * 1000) / 10,
    mainStaticT: Math.round(mainStaticT * 100) / 100,
    tailStaticT: Math.round(tailStaticT * 100) / 100,
    mainFactoredT: Math.round(mainFactoredT * 100) / 100,
    tailFactoredT: Math.round(tailFactoredT * 100) / 100,
    mainUtilPct: Math.round(mainUtilPct * 10) / 10,
    tailUtilPct: Math.round(tailUtilPct * 10) / 10,
    tailGroundClearanceM: Math.round(tailEndY * 100) / 100,
    requiredMainHeadroomM: Math.round(requiredMainHeadroomM * 100) / 100,
    tailMaxHeadroomM: tailMaxH,
    status,
    warnings
  };
}
