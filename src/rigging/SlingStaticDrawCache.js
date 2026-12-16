// @purpose: Bộ nhớ đệm hình học cho cả cáp căng lẫn cáp chùng đã nằm yên trên sàn (zero-alloc, tránh tính lại hàng trăm ma trận mắt xích mỗi khung hình)

const STATIC_DRAW_CACHE_VER = 11;

function buildStyleKey({ look, diaMm, physicallyTaut, beamResting, state, actualTension, angleDanger = false }) {
  const cargoType = state?.cargoType || '';
  const beamType = state?.beamType || '';
  const oog = state?.oogHasCargo !== false ? 1 : 0;
  const dims = `${(state?.L || 0).toFixed(2)}|${(state?.W || 0).toFixed(2)}|${(state?.H || 0).toFixed(2)}`;
  // Bucket tension only when carrying load so stress-tint updates cleanly
  const tBucket = actualTension > 0.05 ? Math.round(actualTension * 2) : 0;
  return `${look}|${Math.round(diaMm || 0)}|${physicallyTaut ? 1 : 0}|${beamResting ? 1 : 0}|${cargoType}|${beamType}|${oog}|${dims}|${tBucket}|${angleDanger ? 1 : 0}`;
}

/**
 * Returns true when an intact sling (either taut OR settled slack on grounded cargo)
 * has not moved or changed style since the last draw and can reuse its GPU transforms.
 */
export function canReuseSettledSlingDraw({
  slingObj, meta, cable, pointA, end, renderLen, look, diaMm,
  physicallyTaut, beamResting, isOverloaded, state, phy, actualTension = 0
}) {
  if (!slingObj || !pointA || !end) return false;
  const flashBusy = Boolean(cable && cable._isFlashing);
  if (meta?.broken || meta?.selected || meta?.ctrlHover || isOverloaded || flashBusy) return false;

  const isSettledSlack = !physicallyTaut
    && ((slingObj._settledFrames || 0) >= 6 || (slingObj.ropeSim == null && (slingObj._unifiedStableFrames || 0) >= 6))
    && Math.abs(phy?.cargoVel?.x || 0) < 0.015
    && Math.abs(phy?.cargoVel?.y || 0) < 0.015
    && Math.abs(phy?.cargoVel?.z || 0) < 0.015;

  if (!((physicallyTaut && slingObj.ropeSim == null) || isSettledSlack)) return false;
  if (slingObj._cacheVer !== STATIC_DRAW_CACHE_VER) return false;
  if (!slingObj._cacheA || !slingObj._cacheB) return false;
  if (slingObj._cacheA.distanceToSquared(pointA) >= 2.5e-5) return false;
  if (slingObj._cacheB.distanceToSquared(end) >= 2.5e-5) return false;
  if (Math.abs((slingObj._cacheLen || 0) - renderLen) >= 0.003) return false;

  const key = buildStyleKey({ look, diaMm, physicallyTaut, beamResting, state, actualTension, angleDanger: Boolean(cable?._angleDanger) });
  return slingObj._staticDrawKey === key;
}

/**
 * Records the current sling draw signature without allocating new Vector3 objects per frame.
 */
export function recordStaticSlingDraw({
  slingObj, pointA, end, renderLen, look, diaMm,
  physicallyTaut, beamResting, meta, state, actualTension = 0, angleDanger = false
}) {
  if (!slingObj || !pointA || !end) return;
  const nextKey = buildStyleKey({ look, diaMm, physicallyTaut, beamResting, state, actualTension, angleDanger });
  const samePose = slingObj._cacheVer === STATIC_DRAW_CACHE_VER
    && slingObj._staticDrawKey === nextKey
    && slingObj._cacheA && slingObj._cacheB
    && slingObj._cacheA.distanceToSquared(pointA) < 2.5e-5
    && slingObj._cacheB.distanceToSquared(end) < 2.5e-5
    && Math.abs((slingObj._cacheLen || 0) - renderLen) < 0.003;
  slingObj._unifiedStableFrames = samePose ? ((slingObj._unifiedStableFrames || 0) + 1) : 0;
  slingObj._cacheVer = STATIC_DRAW_CACHE_VER;
  if (slingObj._cacheA) slingObj._cacheA.copy(pointA);
  else slingObj._cacheA = pointA.clone();
  if (slingObj._cacheB) slingObj._cacheB.copy(end);
  else slingObj._cacheB = end.clone();
  slingObj._cacheLen = renderLen;
  slingObj._cacheTaut = physicallyTaut;
  slingObj._cacheRest = beamResting;
  slingObj._cacheCtrlHover = Boolean(meta?.ctrlHover);
  slingObj._staticDrawKey = nextKey;
}
