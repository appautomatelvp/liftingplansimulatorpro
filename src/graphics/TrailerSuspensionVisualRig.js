// @purpose: Tách Hierarchy 3D rơ-moóc (wheelsAxlesGroup bám cứng Y=0 vs chassisSprungGroup nhún theo TrailerSuspensionPhysics & đồng bộ gù Twistlock)
import {
  createTrailerSuspensionState,
  setTrailerSuspensionLoad,
  setTrailerCombinedLoad,
  stepTrailerSuspension
} from '../core/TrailerSuspensionPhysics.js';

const WHEEL_NAME_RE = /wheel|tire|tyre|rim|hub|axle|bogie|spindle|drum_brake/i;

export function isWheelOrAxleMesh(mesh, localBox, localSize) {
  const nm = String(mesh?.name || '');
  const mat = Array.isArray(mesh?.material) ? mesh.material[0] : mesh?.material;
  const matNm = String(mat?.name || '');
  if (WHEEL_NAME_RE.test(nm) || WHEEL_NAME_RE.test(matNm)) return true;
  if (!localBox || !localSize) return false;
  // Low-ground rubber/tire/bogie geometry touching road Y=0 (including Meshopt-merged multi-axle groups)
  const isLowGround = localBox.min.y <= 0.18 && localBox.max.y <= 1.28 && localSize.y <= 1.24;
  const touchesRoad = localBox.min.y <= 0.08 && localBox.max.y <= 1.32;
  const isCompactAxleOrTire = localSize.z <= 1.35 || (localSize.x <= 2.65 && localSize.y <= 0.42);
  return touchesRoad || (isLowGround && isCompactAxleOrTire);
}

export function buildTrailerSuspensionVisualRig(THREE, trailerObj, opts = {}) {
  if (!THREE || !trailerObj) return null;
  trailerObj.updateMatrixWorld(true);

  const wheelsAxlesGroup = new THREE.Group();
  wheelsAxlesGroup.name = 'Trailer_WheelsAxles_Unsprung';
  const chassisSprungGroup = new THREE.Group();
  chassisSprungGroup.name = 'Trailer_Chassis_Sprung';

  const invRoot = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const allMeshes = [];
  const tipperRigGroup = trailerObj.getObjectByName?.('ArticulatedTipperRig') || null;
  trailerObj.traverse((o) => { if (o.isMesh && !o.userData?.isTipperRig) allMeshes.push(o); });

  const toRoot = new THREE.Matrix4();
  const measureLocalMeshBox = (m) => {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    toRoot.multiplyMatrices(invRoot, m.matrixWorld);
    return box.copy(m.geometry.boundingBox).applyMatrix4(toRoot);
  };
  const wheelMeshes = [];
  const chassisMeshes = [];
  for (let i = 0; i < allMeshes.length; i++) {
    const m = allMeshes[i];
    if (!m.geometry) continue;
    measureLocalMeshBox(m);
    box.getSize(size);
    if (isWheelOrAxleMesh(m, box, size)) wheelMeshes.push(m);
    else chassisMeshes.push(m);
  }

  trailerObj.add(wheelsAxlesGroup, chassisSprungGroup);
  trailerObj.updateMatrixWorld(true);

  // Use Three.js attach() to preserve exact world transform at 0.000m offset
  for (let i = 0; i < wheelMeshes.length; i++) {
    if (typeof wheelsAxlesGroup.attach === 'function') wheelsAxlesGroup.attach(wheelMeshes[i]);
    else wheelsAxlesGroup.add(wheelMeshes[i]);
  }
  let minSprungLocalY = Infinity, maxSprungExtentZ = 4.0, maxSprungExtentX = 1.25;
  for (let i = 0; i < chassisMeshes.length; i++) {
    measureLocalMeshBox(chassisMeshes[i]);
    if (Number.isFinite(box.min.y)) minSprungLocalY = Math.min(minSprungLocalY, box.min.y);
    if (Number.isFinite(box.min.z)) maxSprungExtentZ = Math.max(maxSprungExtentZ, Math.abs(box.min.z), Math.abs(box.max.z));
    if (Number.isFinite(box.min.x)) maxSprungExtentX = Math.max(maxSprungExtentX, Math.abs(box.min.x), Math.abs(box.max.x));
    if (typeof chassisSprungGroup.attach === 'function') chassisSprungGroup.attach(chassisMeshes[i]);
    else chassisSprungGroup.add(chassisMeshes[i]);
  }
  if (tipperRigGroup) {
    if (typeof chassisSprungGroup.attach === 'function') chassisSprungGroup.attach(tipperRigGroup);
    else chassisSprungGroup.add(tipperRigGroup);
  }
  const safeMinSprungY = Number.isFinite(minSprungLocalY) ? minSprungLocalY : 0.35;

  const suspState = createTrailerSuspensionState({
    initialLoadT: Number(opts.initialLoadT) || 0,
    trailerLengthM: Number(opts.trailerLengthM) || 12.2,
    trailerWidthM: Number(opts.trailerWidthM) || 2.438,
    datum: opts.datum || 'relative'
  });

  let linkedTwistlocks = [];
  let lockRefOffsetY = 0;
  let maxFrontDropM = Infinity;
  let frontLeverZM = Math.max(2.5, Math.min(5.6, maxSprungExtentZ * 0.78));
  const baseLockYs = new WeakMap();

  const bindTwistlockNodes = (nodes = [], { relativeToInitial = false } = {}) => {
    linkedTwistlocks = Array.isArray(nodes) ? nodes.filter(Boolean) : [];
    lockRefOffsetY = relativeToInitial ? suspState.offsetY : 0;
    for (let i = 0; i < linkedTwistlocks.length; i++) {
      const n = linkedTwistlocks[i];
      if (!baseLockYs.has(n)) baseLockYs.set(n, n.position?.y || 0);
    }
  };

  const applyPose = (offsetY = suspState.offsetY, pitchRad = suspState.pitchRad, rollRad = suspState.rollRad) => {
    // Hard physical concrete floor stop + tractor fifth-wheel front-drop clearance guard
    let effPitch = Math.max(-0.035, Math.min(0.035, Number(pitchRad) || 0));
    const effRoll = Math.max(-0.04, Math.min(0.04, Number(rollRad) || 0));
    const tiltDropY = Math.abs(Math.sin(effPitch)) * maxSprungExtentZ + Math.abs(Math.sin(effRoll)) * maxSprungExtentX;
    const minAllowedOffset = tiltDropY - safeMinSprungY + 0.004;
    let clampedY = Math.max(minAllowedOffset, Number(offsetY) || 0);
    if (Number.isFinite(maxFrontDropM)) {
      const zRef = Math.max(2.5, maxSprungExtentZ);
      const frontDeltaY = clampedY - zRef * Math.sin(effPitch);
      if (frontDeltaY < -maxFrontDropM) {
        const liftNeeded = (-maxFrontDropM) - frontDeltaY;
        const maxNoRisePitch = clampedY < 0 ? Math.max(0, (-clampedY) / zRef) : 0;
        const pitchCorr = Math.min(0.012, maxNoRisePitch, liftNeeded / zRef);
        effPitch = Math.max(-0.035, effPitch - pitchCorr);
        const remDeltaY = clampedY - zRef * Math.sin(effPitch);
        if (remDeltaY < -maxFrontDropM) clampedY = Math.min(0, clampedY + (-maxFrontDropM - remDeltaY));
      }
    }
    wheelsAxlesGroup.position.y = 0;
    wheelsAxlesGroup.rotation.set(0, 0, 0);
    chassisSprungGroup.position.y = clampedY;
    chassisSprungGroup.rotation.x = effPitch;
    chassisSprungGroup.rotation.z = effRoll;
    for (let i = 0; i < linkedTwistlocks.length; i++) {
      const n = linkedTwistlocks[i];
      if (!n?.position) continue;
      n.position.y = (baseLockYs.get(n) ?? n.position.y) + (clampedY - lockRefOffsetY);
    }
  };

  const setFrontClearanceCap = (dropLimitM = Infinity, leverZ = null) => {
    maxFrontDropM = Number.isFinite(dropLimitM) ? Math.max(0, dropLimitM) : Infinity;
    if (Number.isFinite(leverZ) && leverZ > 1.0) frontLeverZM = leverZ;
    applyPose(suspState.offsetY, suspState.pitchRad, suspState.rollRad);
  };

  const setLoadT = (loadT, loadOpts = {}) => {
    setTrailerSuspensionLoad(suspState, loadT, loadOpts);
    return suspState;
  };

  const setCombinedLoad = (combinedOpts = {}) => {
    setTrailerCombinedLoad(suspState, combinedOpts);
    return suspState;
  };

  const step = (dt = 1 / 60) => {
    const out = stepTrailerSuspension(suspState, dt);
    applyPose(out.offsetY, out.pitchRad, out.rollRad);
    return out;
  };

  const reset = (initialLoadT = suspState.referenceLoadT) => {
    const fresh = createTrailerSuspensionState({
      initialLoadT, trailerLengthM: suspState.trailerLengthM, trailerWidthM: suspState.trailerWidthM, datum: suspState.datum
    });
    Object.assign(suspState, fresh);
    applyPose(suspState.offsetY, 0, 0);
  };
  applyPose(suspState.offsetY, 0, 0);

  const rig = {
    slotId: opts.slotId || 'A',
    baseSupportY: Number(opts.baseSupportY) || 1.45,
    deckFootprintWorld: opts.deckFootprintWorld || null,
    bolsterCenterWorld: Array.isArray(opts.bolsterCenterWorld) ? opts.bolsterCenterWorld : null,
    wheelsAxlesGroup,
    chassisSprungGroup,
    wheelMeshCount: wheelMeshes.length,
    chassisMeshCount: chassisMeshes.length,
    state: suspState,
    getSupportTopY: () => (Number(opts.baseSupportY) || 1.45) + suspState.heaveY,
    bindTwistlockNodes,
    setFrontClearanceCap,
    setLoadT,
    setCombinedLoad,
    step,
    applyPose,
    reset
  };
  trailerObj.userData.suspensionRig = rig;
  return rig;
}
