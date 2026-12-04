// @purpose: Lõi tính toán thuần SI cho Biên Móc Cẩu Tham Khảo (User-Defined Hook Reference Envelope: Hook SWL, Max Headroom, DAF, Hook Tare — không phụ thuộc bảng tải hãng cẩu)

export const DEFAULT_HOOK_ENVELOPE = Object.freeze({
  hookSwlT: 50.0,
  maxHeadroomM: 18.0,
  daf: 1.05,
  hookTareT: 0.50,
  label: ''
});

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function normalizeHookEnvelope(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    hookSwlT: clampNum(src.hookSwlT, 1.0, 5000.0, DEFAULT_HOOK_ENVELOPE.hookSwlT),
    maxHeadroomM: clampNum(src.maxHeadroomM, 2.0, 120.0, DEFAULT_HOOK_ENVELOPE.maxHeadroomM),
    daf: clampNum(src.daf, 1.0, 2.5, DEFAULT_HOOK_ENVELOPE.daf),
    hookTareT: clampNum(src.hookTareT, 0.0, 80.0, DEFAULT_HOOK_ENVELOPE.hookTareT),
    label: String(src.label || '').trim().slice(0, 80)
  };
}

/**
 * Pure SI Below-the-Hook envelope verification against user-supplied site limits.
 */
export function evaluateHookEnvelope({
  envelope = DEFAULT_HOOK_ENVELOPE,
  cargoWeightT = 0,
  riggingWeightT = 0,
  actualHookHeightM = 0,
  requiredLiftClearanceM = 0
} = {}) {
  const env = normalizeHookEnvelope(envelope);
  const cargoT = Math.max(0, Number(cargoWeightT) || 0);
  const rigT = Math.max(0, Number(riggingWeightT) || 0);
  const hookY = Math.max(0, Number(actualHookHeightM) || 0);
  const reqClear = Math.max(0, Number(requiredLiftClearanceM) || 0);

  const staticUnderHookT = cargoT + rigT;
  const factoredUnderHookT = staticUnderHookT * env.daf;
  const grossWithHookT = factoredUnderHookT + env.hookTareT;
  const utilizationPct = env.hookSwlT > 0 ? (factoredUnderHookT / env.hookSwlT) * 100 : 999;

  const effectiveRequiredHookY = Math.max(hookY, reqClear);
  const headroomMarginM = env.maxHeadroomM - effectiveRequiredHookY;
  const headroomOk = headroomMarginM >= -1e-4;
  const loadOk = utilizationPct <= 100.0;

  const warnings = [];
  if (!loadOk) {
    warnings.push({
      code: 'HOOK_SWL_EXCEEDED',
      severity: 'CRITICAL',
      vi: `Tổng tải dưới móc có hệ số động (${factoredUnderHookT.toFixed(2)} T) vượt Sức nâng móc tham chiếu (${env.hookSwlT.toFixed(1)} T).`,
      en: `Factored below-the-hook load (${factoredUnderHookT.toFixed(2)} t) exceeds reference Hook SWL (${env.hookSwlT.toFixed(1)} t).`
    });
  } else if (utilizationPct >= 85.0) {
    warnings.push({
      code: 'HOOK_HIGH_UTILIZATION',
      severity: 'CAUTION',
      vi: `Tải dưới móc đạt ${utilizationPct.toFixed(1)}% sức nâng móc tham chiếu (≥ 85% — cần rà soát kỹ biện pháp nâng).`,
      en: `Below-the-hook load reaches ${utilizationPct.toFixed(1)}% of reference Hook SWL (≥ 85% — elevated lift supervision recommended).`
    });
  }

  if (!headroomOk) {
    warnings.push({
      code: 'HEADROOM_EXCEEDED',
      severity: 'CRITICAL',
      vi: `Chiều cao móc yêu cầu (${effectiveRequiredHookY.toFixed(2)} m) vượt trần khả dụng (${env.maxHeadroomM.toFixed(2)} m) — thiếu ${Math.abs(headroomMarginM).toFixed(2)} m. Cân nhắc giảm chiều dài cáp hoặc dùng dầm thấp (Lifting Beam).`,
      en: `Required hook height (${effectiveRequiredHookY.toFixed(2)} m) exceeds available headroom (${env.maxHeadroomM.toFixed(2)} m) by ${Math.abs(headroomMarginM).toFixed(2)} m. Consider shorter slings or a low-headroom lifting beam.`
    });
  } else if (headroomMarginM < 0.5) {
    warnings.push({
      code: 'HEADROOM_TIGHT',
      severity: 'CAUTION',
      vi: `Khoảng hở tới trần móc chỉ còn ${headroomMarginM.toFixed(2)} m (< 0.50 m).`,
      en: `Remaining headroom margin is tight: ${headroomMarginM.toFixed(2)} m (< 0.50 m).`
    });
  }

  let status = 'OK';
  if (!loadOk || !headroomOk) status = 'OVERLOAD';
  else if (warnings.length > 0) status = 'CAUTION';

  return {
    envelope: env,
    staticUnderHookT,
    factoredUnderHookT,
    grossWithHookT,
    utilizationPct,
    actualHookHeightM: hookY,
    requiredHookHeightM: effectiveRequiredHookY,
    headroomMarginM,
    loadOk,
    headroomOk,
    status,
    warnings,
    basis: 'Engineering Mechanics Reference Calculation (User-Defined Hook Envelope)'
  };
}
