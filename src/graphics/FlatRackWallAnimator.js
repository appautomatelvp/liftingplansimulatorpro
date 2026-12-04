// @purpose: Điều khiển chuyển động gập/dựng vách đầu Flat Rack mượt mà theo khớp bản lề GLB và bật/tắt thanh kèo nóc (Roof Bows) cho Open Top
const ACTIVE_ANIMS = new WeakMap();
const FOLD_ANGLE_RAD = Math.PI * 0.5;

function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function findFlatRackWallPivots(root) {
  if (!root || typeof root.traverse !== 'function') return { front: null, rear: null };
  let front = null;
  let rear = null;
  root.traverse((obj) => {
    const nm = String(obj.name || '');
    if (nm === 'EndWall_Front_Pivot') front = obj;
    else if (nm === 'EndWall_Rear_Pivot') rear = obj;
  });
  return { front, rear };
}

export function setFlatRackEndWallsProgress(root, progress01 = 0) {
  const { front, rear } = findFlatRackWallPivots(root);
  const p = Math.max(0, Math.min(1, Number(progress01) || 0));
  if (front) front.rotation.z = p * FOLD_ANGLE_RAD;
  if (rear) rear.rotation.z = -p * FOLD_ANGLE_RAD;
  return Boolean(front || rear);
}

export function cancelFlatRackWallAnimation(root) {
  if (!root) return;
  const prev = ACTIVE_ANIMS.get(root);
  if (prev && typeof prev.cancel === 'function') prev.cancel();
  ACTIVE_ANIMS.delete(root);
}

export function animateFlatRackEndWalls(root, {
  fromProgress = 0,
  toProgress = 1,
  durationMs = 880,
  staggerMs = 90,
  onFrame = null,
  onComplete = null
} = {}) {
  const { front, rear } = findFlatRackWallPivots(root);
  if (!front && !rear) {
    onComplete?.();
    return { cancel: () => {} };
  }
  cancelFlatRackWallAnimation(root);

  const hasRaf = typeof requestAnimationFrame === 'function';
  if (!hasRaf || durationMs <= 0) {
    setFlatRackEndWallsProgress(root, toProgress);
    onFrame?.(toProgress);
    onComplete?.();
    return { cancel: () => {} };
  }

  let cancelled = false;
  let rafId = null;
  const startTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const totalMs = durationMs + staggerMs;

  const ctrl = {
    cancel: () => {
      cancelled = true;
      if (rafId != null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
      }
    }
  };
  ACTIVE_ANIMS.set(root, ctrl);

  const step = (nowTs) => {
    if (cancelled) return;
    const elapsed = Math.max(0, (nowTs || Date.now()) - startTs);
    const tFront = easeInOutCubic(elapsed / durationMs);
    const tRear = easeInOutCubic((elapsed - staggerMs) / durationMs);
    const pFront = fromProgress + (toProgress - fromProgress) * tFront;
    const pRear = fromProgress + (toProgress - fromProgress) * tRear;
    if (front) front.rotation.z = pFront * FOLD_ANGLE_RAD;
    if (rear) rear.rotation.z = -pRear * FOLD_ANGLE_RAD;
    onFrame?.(Math.min(1, elapsed / totalMs));

    if (elapsed >= totalMs) {
      setFlatRackEndWallsProgress(root, toProgress);
      ACTIVE_ANIMS.delete(root);
      onFrame?.(1);
      onComplete?.();
      return;
    }
    rafId = requestAnimationFrame(step);
  };

  setFlatRackEndWallsProgress(root, fromProgress);
  rafId = requestAnimationFrame(step);
  return ctrl;
}

export function syncOpenTopRoofBows(root, { showRoofBows = true, overHeight = false } = {}) {
  if (!root || typeof root.traverse !== 'function') return { found: false, visible: false };
  const shouldShow = Boolean(showRoofBows && !overHeight);
  let found = false;
  root.traverse((obj) => {
    const nm = String(obj.name || '');
    if (nm === 'Roof_Bows' || nm.startsWith('Roof_Bows_')) {
      obj.visible = shouldShow;
      found = true;
    }
  });
  return { found, visible: found && shouldShow };
}
