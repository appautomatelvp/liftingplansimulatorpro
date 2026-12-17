// @purpose: Bộ nhớ đệm hình học cho cả cáp căng lẫn cáp chùng đã nằm yên trên sàn (zero-alloc, tránh tính lại hàng trăm ma trận mắt xích mỗi khung hình)

const STATIC_DRAW_CACHE_VER = 11;

function buildStyleKey({ look, diaMm, physicallyTaut, beamResting, state, actualTension, angleDanger = false }) {
  const cargoType = state?.cargoType || '';
  const beamType = state?.beamType || '';
  const oog = `${state?.oogHasCargo !== false ? 1 : 0}:${(state?.oogCargoW || 0).toFixed(2)}:${(state?.oogCargoH || 0).toFixed(2)}:${state?._bearingCrushRev || 0}:${state?.hasCornerProtector ? 1 : 0}`;
  const dims = `${(state?.L || 0).toFixed(2)}|${(state?.W || 0).toFixed(2)}|${(state?.H || 0).toFixed(2)}`;
  const tautBit = state?.demoActive ? 1 : (physicallyTaut ? 1 : 0);
  const tBucket = state?.demoActive ? 1 : (actualTension > 0.05 ? Math.round(actualTension * 2) : 0);
  return `${look}|${Math.round(diaMm || 0)}|${tautBit}|${beamResting ? 1 : 0}|${cargoType}|${beamType}|${oog}|${dims}|${tBucket}|${angleDanger ? 1 : 0}`;
}

function matchSlot(sl, pointA, end, renderLen, key, posEpsSq, lenEps) {
  return Boolean(
    sl?.ver === STATIC_DRAW_CACHE_VER
    && sl.key === key
    && sl.a && sl.b
    && sl.a.distanceToSquared(pointA) < posEpsSq
    && sl.b.distanceToSquared(end) < posEpsSq
    && Math.abs(sl.len - renderLen) < lenEps
  );
}

/**
 * Returns true when an intact sling (either taut OR settled slack on grounded cargo)
 * has not moved or changed style since the last draw and can reuse its GPU transforms.
 */
export function canReuseSettledSlingDraw({
  slingObj, meta, cable, pointA, end, renderLen, look, diaMm,
  physicallyTaut, beamResting, isOverloaded, state, phy, actualTension = 0
}) {
  if (!slingObj || !pointA || !end || !slingObj._drawSlots) return false;
  const flashBusy = Boolean(cable && cable._isFlashing);
  if (meta?.broken || meta?.selected || meta?.ctrlHover || isOverloaded || flashBusy) return false;

  const isSettledSlack = !physicallyTaut
    && ((slingObj._settledFrames || 0) >= 6 || (slingObj.ropeSim == null && (slingObj._unifiedStableFrames || 0) >= 6))
    && Math.abs(phy?.cargoVel?.x || 0) < 0.015
    && Math.abs(phy?.cargoVel?.y || 0) < 0.015
    && Math.abs(phy?.cargoVel?.z || 0) < 0.015;

  const isDemoActive = Boolean(state?.demoActive && !meta?.broken);
  if (!(physicallyTaut || isSettledSlack || isDemoActive)) return false;

  const key = buildStyleKey({ look, diaMm, physicallyTaut, beamResting, state, actualTension, angleDanger: Boolean(cable?._angleDanger) });
  const slots = slingObj._drawSlots;
  const frameTick = isDemoActive
    ? Math.floor((typeof performance !== 'undefined' ? performance.now() : Date.now()) / 16.67)
    : 0;
  const phase = ((meta?.index || 0) + (meta?.role === 'upper' ? 2 : 0)) & 3;
  for (let sIdx = 0; sIdx < 2; sIdx++) {
    const sl = slots[sIdx];
    if (!sl) continue;
    if (sIdx === 0 && slingObj._lastWriteSlot === 0 && !slingObj._hasTwoPasses
      && (sl.a.distanceToSquared(pointA) >= 2.5e-4 || sl.b.distanceToSquared(end) >= 2.5e-4 || Math.abs(sl.len - renderLen) >= 0.01)) {
      continue;
    }
    const isPass1InDual = sIdx === 0 && Boolean(slingObj._hasTwoPasses);
    const allowDemoReuse = isDemoActive && (isPass1InDual
      ? (((frameTick + phase) & 7) !== 0)
      : (((frameTick + phase) & 3) !== 0));
    const posEpsSq = allowDemoReuse ? (isPass1InDual ? 3.24e-2 : 1.96e-2) : 2.5e-5;
    const lenEps = allowDemoReuse ? (isPass1InDual ? 0.09 : 0.07) : 0.003;
    if (!matchSlot(sl, pointA, end, renderLen, key, posEpsSq, lenEps)) continue;

    if (slingObj._hasTwoPasses) {
      if (sIdx === 0) {
        if (sl.hwLeaveA) {
          if (slingObj.hwLeaveA) slingObj.hwLeaveA.copy(sl.hwLeaveA);
          else slingObj.hwLeaveA = sl.hwLeaveA.clone();
        }
        if (sl.hwLeaveB) {
          if (slingObj.hwLeaveB) slingObj.hwLeaveB.copy(sl.hwLeaveB);
          else slingObj.hwLeaveB = sl.hwLeaveB.clone();
        }
      } else if (slingObj._activeGpuSlot !== 1) {
        continue;
      }
    } else if (slingObj._activeGpuSlot !== sIdx) {
      continue;
    }

    return true;
  }
  return false;
}

/**
 * Records the current sling draw signature in a 2-slot cache without per-frame Vector3 allocations.
 */
export function recordStaticSlingDraw({
  slingObj, pointA, end, renderLen, look, diaMm,
  physicallyTaut, beamResting, meta, state, actualTension = 0, angleDanger = false
}) {
  if (!slingObj || !pointA || !end) return;
  const slots = slingObj._drawSlots || (slingObj._drawSlots = [null, null]);
  const s0 = slots[0];
  const isPass2 = slingObj._lastWriteSlot === 0 && Boolean(
    s0?.a && s0?.b && (
      s0.a.distanceToSquared(pointA) >= 2.5e-4
      || s0.b.distanceToSquared(end) >= 2.5e-4
      || Math.abs((s0.len || 0) - renderLen) >= 0.01
    )
  );
  const sIdx = isPass2 ? 1 : 0;
  if (sIdx === 1) slingObj._hasTwoPasses = true;

  const nextKey = buildStyleKey({ look, diaMm, physicallyTaut, beamResting, state, actualTension, angleDanger });
  let sl = slots[sIdx];
  const samePose = matchSlot(sl, pointA, end, renderLen, nextKey, 2.5e-5, 0.003);
  if (!slingObj._hasTwoPasses || sIdx === 0) {
    slingObj._unifiedStableFrames = samePose ? ((slingObj._unifiedStableFrames || 0) + 1) : 0;
  }

  if (!sl) sl = slots[sIdx] = { a: pointA.clone(), b: end.clone(), hwLeaveA: null, hwLeaveB: null };
  else {
    sl.a.copy(pointA);
    sl.b.copy(end);
  }
  sl.ver = STATIC_DRAW_CACHE_VER;
  sl.len = renderLen;
  sl.key = nextKey;
  if (slingObj.hwLeaveA) {
    if (sl.hwLeaveA) sl.hwLeaveA.copy(slingObj.hwLeaveA);
    else sl.hwLeaveA = slingObj.hwLeaveA.clone();
  }
  if (slingObj.hwLeaveB) {
    if (sl.hwLeaveB) sl.hwLeaveB.copy(slingObj.hwLeaveB);
    else sl.hwLeaveB = slingObj.hwLeaveB.clone();
  }
  slingObj._lastWriteSlot = sIdx;
  slingObj._activeGpuSlot = sIdx;
}
