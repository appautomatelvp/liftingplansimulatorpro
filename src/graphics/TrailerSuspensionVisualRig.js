// @purpose: Tách Hierarchy 3D rơ-moóc (wheelsAxlesGroup bám cứng Y=0 vs chassisSprungGroup nhún theo TrailerSuspensionPhysics & đồng bộ gù Twistlock)
import {
  createTrailerSuspensionState,
  setTrailerSuspensionLoad,
  stepTrailerSuspension
} from '../core/TrailerSuspensionPhysics.js';

const WHEEL_NAME_RE = /wheel|tire|tyre|rim|hub|axle|bogie|spindle|drum_brake/i;

export function isWheelOrAxleMesh(mesh, localBox, localSize) {
  const nm = String(mesh?.name || '');
  const mat = Array.isArray(mesh?.material) ? mesh.material[0] : mesh?.material;
  const matNm = String(mat?.name || '');
  if (WHEEL_NAME_RE.test(nm) || WHEEL_NAME_RE.test(matNm)) return true;
  if (!localBox || !localSize) return false;
  // Low-ground rubber/tire geometry touching road Y=0 and staying below deck bolster
  const isLowGround = localBox.min.y <= 0.18 && localBox.max.y <= 1.15 && localSize.y <= 1.12;
  const isCompactAxleOrTire = localSize.z <= 1.35 || (localSize.x <= 2.65 && localSize.y <= 0.42);
  return isLowGround && isCompactAxleOrTire;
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
  trailerObj.traverse((o) => { if (o.isMesh) allMeshes.push(o); });

  const wheelMeshes = [];
  const chassisMeshes = [];
  for (let i = 0; i < allMeshes.length; i++) {
    const m = allMeshes[i];
    if (!m.geometry) continue;
    box.setFromObject(m).applyMatrix4(invRoot);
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
  for (let i = 0; i < chassisMeshes.length; i++) {
    if (typeof chassisSprungGroup.attach === 'function') chassisSprungGroup.attach(chassisMeshes[i]);
    else chassisSprungGroup.add(chassisMeshes[i]);
  }

  const suspState = createTrailerSuspensionState({
    initialLoadT: Number(opts.initialLoadT) || 0,
    trailerLengthM: Number(opts.trailerLengthM) || 12.2,
    trailerWidthM: Number(opts.trailerWidthM) || 2.438,
    datum: opts.datum || 'relative'
  });

  let linkedTwistlocks = [];
  const baseLockYs = new WeakMap();

  const bindTwistlockNodes = (nodes = []) => {
    linkedTwistlocks = Array.isArray(nodes) ? nodes.filter(Boolean) : [];
    for (let i = 0; i < linkedTwistlocks.length; i++) {
      const n = linkedTwistlocks[i];
      if (!baseLockYs.has(n)) baseLockYs.set(n, n.position?.y || 0);
    }
  };

  const applyPose = (offsetY = suspState.offsetY, pitchRad = suspState.pitchRad, rollRad = suspState.rollRad) => {
    wheelsAxlesGroup.position.y = 0;
    wheelsAxlesGroup.rotation.set(0, 0, 0);
    chassisSprungGroup.position.y = offsetY;
    chassisSprungGroup.rotation.x = pitchRad;
    chassisSprungGroup.rotation.z = rollRad;
    for (let i = 0; i < linkedTwistlocks.length; i++) {
      const n = linkedTwistlocks[i];
      if (!n?.position) continue;
      n.position.y = (baseLockYs.get(n) ?? n.position.y) + offsetY;
    }
  };

  const setLoadT = (loadT, loadOpts = {}) => {
    setTrailerSuspensionLoad(suspState, loadT, loadOpts);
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
    wheelsAxlesGroup,
    chassisSprungGroup,
    wheelMeshCount: wheelMeshes.length,
    chassisMeshCount: chassisMeshes.length,
    state: suspState,
    getSupportTopY: () => (Number(opts.baseSupportY) || 1.45) + suspState.heaveY,
    bindTwistlockNodes,
    setLoadT,
    step,
    applyPose,
    reset
  };
  trailerObj.userData.suspensionRig = rig;
  return rig;
}
