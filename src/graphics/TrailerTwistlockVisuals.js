// @purpose: Cụm 3D Forged Retractable Twistlock ISO 1161 khóa Raycast -Y lên mặt thép dầm Bolster thật (0 gù bay chắn bùn, 0 gù trùng đôi, xoay 90° & âm thanh CC0)
import { resolveActiveTwistlockCornersLocal } from '../core/TractorTrailerCoupler.js';
import {
  TWISTLOCK_CORNER_IDS, TWISTLOCK_HOUSING_SEAT_OFFSET_M,
  createTwistlockInterlockState, canLiftCargoFromTrailer, beginTwistlockToggle, stepTwistlockInterlock, setCornerLocksImmediate, setAllRigLocks
} from '../core/TrailerTwistlockInterlock.js';

function playMechanicalLockClick(unlocking) {
  try {
    const AudioCtx = window?.AudioContext || window?.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(unlocking ? 340 : 210, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(unlocking ? 520 : 120, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.19);
    setTimeout(() => ctx.close?.(), 260);
  } catch (err) { console.error('❌ [TWISTLOCK - AUDIO]:', err); }
}

/** Raycasts vertically (-Y) strictly against TrailerMesh bolster steel, locking X/Z within <= 3mm of container corner casting. */
export function snapTwistlockToTrailerBolster(THREE, { cornerLocal, trailerObj, hostNode, deckY = 1.45, rigYawRad = 0 } = {}) {
  if (!THREE || !cornerLocal) return null;
  if (!trailerObj) return { x: cornerLocal[0], y: cornerLocal[1], z: cornerLocal[2], surfaceDistM: 0, cornerOffsetM: 0, raycasted: false };

  const meshBounds = [];
  const tmpBox = new THREE.Box3();
  trailerObj.updateMatrixWorld?.(true);
  trailerObj.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData?.isTwistlockHardware || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (!o.geometry.boundingBox) return;
    tmpBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    meshBounds.push({ mesh: o, minX: tmpBox.min.x - 0.16, maxX: tmpBox.max.x + 0.16, minZ: tmpBox.min.z - 0.16, maxZ: tmpBox.max.z + 0.16 });
  });
  if (!meshBounds.length) return null;

  hostNode?.updateMatrixWorld?.(true);
  const invHost = hostNode ? new THREE.Matrix4().copy(hostNode.matrixWorld).invert() : new THREE.Matrix4();
  const hostMat = hostNode ? hostNode.matrixWorld : new THREE.Matrix4();
  const qUndoYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -rigYawRad);
  const qApplyYaw = qUndoYaw.clone().invert();
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  // Probe bolster steel height near exact container corner; NEVER shift twistlock X/Z off corner casting (> 3mm)!
  const probes = [[0, 0], [0, -0.04], [0, 0.04], [-0.05, 0], [0.05, 0], [-0.12, 0], [0.12, 0]];

  for (const [dx, dz] of probes) {
    const localInMarkers = new THREE.Vector3(cornerLocal[0] + dx, deckY + 0.50, cornerLocal[2] + dz);
    const localInHost = localInMarkers.clone().applyQuaternion(qUndoYaw);
    const worldOrigin = localInHost.clone().applyMatrix4(hostMat);
    const cand = [];
    for (let i = 0; i < meshBounds.length; i++) {
      const mb = meshBounds[i];
      if (worldOrigin.x >= mb.minX && worldOrigin.x <= mb.maxX && worldOrigin.z >= mb.minZ && worldOrigin.z <= mb.maxZ) cand.push(mb.mesh);
    }
    if (!cand.length) continue;
    ray.set(worldOrigin, down);
    ray.near = 0.01; ray.far = 1.15;
    const hits = ray.intersectObjects(cand, false);
    for (const h of hits) {
      const hitHost = h.point.clone().applyMatrix4(invHost);
      const hitMarkers = hitHost.applyQuaternion(qApplyYaw);
      if (hitMarkers.y >= deckY - 0.34 && hitMarkers.y <= deckY + 0.12) {
        return {
          x: +cornerLocal[0].toFixed(4),
          y: +hitMarkers.y.toFixed(4),
          z: +cornerLocal[2].toFixed(4),
          surfaceDistM: 0,
          cornerOffsetM: 0,
          raycasted: true
        };
      }
    }
  }
  return null;
}

function createIso1161ConeGeometry(THREE) {
  const s = new THREE.Shape(), hx = 0.052, hz = 0.028, bev = 0.014;
  s.moveTo(-hx + bev, -hz); s.lineTo(hx - bev, -hz); s.lineTo(hx, -hz + bev); s.lineTo(hx, hz - bev);
  s.lineTo(hx - bev, hz); s.lineTo(-hx + bev, hz); s.lineTo(-hx, hz - bev); s.lineTo(-hx, -hz + bev); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.056, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2 });
  geo.rotateX(-Math.PI * 0.5); geo.translate(0, 0.006, 0);
  return geo;
}

function buildForgedTwistlockUnit(THREE, { cornerId, sideSignZ, mats, coneGeo }) {
  const node = new THREE.Group();
  node.name = `ForgedTwistlock_${cornerId}`;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.186, 0.098, 0.186), mats.housingMat);
  housing.position.y = -0.049 + TWISTLOCK_HOUSING_SEAT_OFFSET_M;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.016, 14), mats.housingMat);
  collar.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M + 0.008;

  const rotPivot = new THREE.Group();
  rotPivot.name = `TwistlockRotPivot_${cornerId}`;
  rotPivot.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.092, 12), mats.stemMat);
  stem.position.y = -0.022;
  const cone = new THREE.Mesh(coneGeo, mats.coneMat);
  cone.name = `TwistlockCone_${cornerId}`; cone.position.y = 0.008;

  const leverArm = new THREE.Group();
  leverArm.name = `TwistlockLever_${cornerId}`; leverArm.position.set(0, -0.046, 0);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.21, 10), mats.leverMat);
  shank.rotation.x = Math.PI * 0.5; shank.position.z = sideSignZ * 0.115;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.055, 10), mats.housingMat);
  grip.position.set(0, -0.016, sideSignZ * 0.215);
  const latchMat = mats.latchBaseMat.clone();
  const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.026, 10), latchMat);
  latchPin.position.set(0, 0.014, sideSignZ * 0.185);
  leverArm.add(shank, grip, latchPin);

  rotPivot.add(stem, cone, leverArm);
  node.add(housing, collar, rotPivot);
  node.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.userData.noCADEdge = true; m.userData.isTwistlockHardware = true; } });
  return { cornerId, node, rotPivot, cone, leverArm, latchMat };
}

export function createTrailerTwistlockController(win = typeof window !== 'undefined' ? window : null) {
  let interlock = createTwistlockInterlockState(), rigVisuals = new Map();
  let rafId = null, lastTs = 0, pulseUntil = 0, lastWarnMs = 0, onPanelUpdate = null;

  const updateMeshes = () => {
    const now = performance.now(), pulseRed = now < pulseUntil && (Math.floor(now / 120) % 2 === 0);
    for (const [rigId, bundle] of rigVisuals.entries()) {
      const rState = interlock.rigs?.[rigId]; if (!rState) continue;
      bundle.items.forEach((it) => {
        const cState = rState.locks?.[it.cornerId]; if (!cState) return;
        it.rotPivot.rotation.y = cState.angleRad;
        const colHex = pulseRed ? 0xff1e42 : (cState.status === 'LOCKED' ? 0xef4444 : (cState.status === 'UNLOCKED' ? 0x10b981 : 0xf59e0b));
        it.latchMat.color.setHex(colHex); it.latchMat.emissive.setHex(colHex); it.latchMat.emissiveIntensity = pulseRed ? 1.6 : 0.65;
      });
    }
    // Main animation loop renders every frame; avoid duplicate synchronous full-scene render!
  };

  const ensureAnimLoop = () => {
    if (rafId || typeof win?.requestAnimationFrame !== 'function') return;
    lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.max(0.001, (now - lastTs) / 1000); lastTs = now;
      const wasAnim = Object.values(interlock.rigs || {}).some((r) => r.status === 'UNLOCKING' || r.status === 'LOCKING');
      const animating = stepTwistlockInterlock(interlock, dt), pulsing = now < pulseUntil;
      updateMeshes();
      if (wasAnim && !animating) onPanelUpdate?.();
      if (animating || pulsing) rafId = win.requestAnimationFrame(tick);
      else { rafId = null; onPanelUpdate?.(); }
    };
    rafId = win.requestAnimationFrame(tick);
  };

  const buildOneRigMarkers = ({ THREE, parentGroup, rig, cargoL, mats, coneGeo, trailerObj = null }) => {
    const rigGroup = parentGroup.getObjectByName?.(`TransportRig_${rig.rigId}`);
    const trailerNode = rigGroup?.getObjectByName?.(`TransportTrailerBody_${rig.rigId}`);
    const host = trailerNode || rigGroup || parentGroup;
    const stale = host.getObjectByName?.(`TwistlockMarkers_${rig.rigId}`);
    if (stale) host.remove(stale);

    const corners = resolveActiveTwistlockCornersLocal(rig.trailer, { cargoL, isIsoContainer: true }).slice(0, 4);
    if (!corners.length) return;
    const markersGroup = new THREE.Group();
    markersGroup.name = `TwistlockMarkers_${rig.rigId}`;
    const rigYawRad = rig.transform.rigYawRad || 0;
    if (trailerNode || rigGroup) markersGroup.rotation.y = -rigYawRad;
    else markersGroup.position.set(...rig.transform.rigPos);

    const items = [];
    corners.forEach((cPos, idx) => {
      const snapped = snapTwistlockToTrailerBolster(THREE, { cornerLocal: cPos, trailerObj, hostNode: host, deckY: rig.transform.deckY, rigYawRad });
      if (!snapped) return; // Zero floating twistlocks off-bolster or over tractor fenders!
      const cornerId = TWISTLOCK_CORNER_IDS[idx] || `C${idx}`;
      const unit = buildForgedTwistlockUnit(THREE, { cornerId, sideSignZ: snapped.z >= 0 ? 1 : -1, mats, coneGeo });
      unit.node.position.set(snapped.x, snapped.y, snapped.z);
      unit.node.userData.bolsterSnap = snapped;
      markersGroup.add(unit.node);
      items.push(unit);
    });
    host.add(markersGroup);
    rigVisuals.set(rig.rigId, { items, group: markersGroup });
  };

  const makeMats = (THREE) => ({
    housingMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.78 }),
    stemMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.85 }),
    coneMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36, metalness: 0.45 }),
    leverMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.82 }),
    latchBaseMat: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.65, roughness: 0.25 })
  });

  const buildRigMarkers = ({ THREE, parentGroup, layout, state }) => {
    rigVisuals.clear();
    if (!THREE || !parentGroup || !interlock.applicable) return;
    const cargoL = Number(state?.L) || 6.058, mats = makeMats(THREE), coneGeo = createIso1161ConeGeometry(THREE);
    for (const rig of layout.rigs || []) {
      if (interlock.rigs?.[rig.rigId]) buildOneRigMarkers({ THREE, parentGroup, rig, cargoL, mats, coneGeo });
    }
    updateMeshes();
  };

  const api = {
    visuals: {
      clear: () => { rigVisuals.clear(); interlock = createTwistlockInterlockState(); },
      syncFromLayout: ({ THREE, parentGroup, layout, state }) => {
        const isIso = Boolean(state?.isoCode) || /container|iso|reefer|flatrack|opentop|hardtop|platform/i.test(String(state?.cargoType || ''));
        interlock = createTwistlockInterlockState({ mode: layout?.mode || 'none', isIsoContainer: isIso, layout });
        buildRigMarkers({ THREE, parentGroup, layout, state });
      },
      resnapToLoadedTrailer: ({ THREE, parentGroup, layout, state, rigId, trailerObj }) => {
        if (!THREE || !parentGroup || !interlock.applicable) return;
        const rig = (layout?.rigs || []).find((r) => r.rigId === rigId);
        if (!rig || !interlock.rigs?.[rigId]) return;
        buildOneRigMarkers({ THREE, parentGroup, rig, cargoL: Number(state?.L) || 6.058, mats: makeMats(THREE), coneGeo: createIso1161ConeGeometry(THREE), trailerObj });
        updateMeshes();
      }
    },
    getState: () => interlock,
    getUiStatus: () => ({ ...interlock }),
    setOnUpdate: (fn) => { onPanelUpdate = fn; },
    setAllRigLocks: (lockedOrRig = false, maybeLocked = undefined) => { const f = typeof lockedOrRig === 'string' ? Boolean(maybeLocked) : Boolean(lockedOrRig); setAllRigLocks(interlock, f); updateMeshes(); onPanelUpdate?.(); return interlock; },
    setCornerLocksImmediate: (rigId = 'A', corners = []) => { setCornerLocksImmediate(interlock, rigId, corners); updateMeshes(); onPanelUpdate?.(); return interlock; },
    toggleRigLock: (rigId = 'A', targetLock = false, { onUpdate, cornerId = null, trailerMinY = 0 } = {}) => {
      onPanelUpdate = onUpdate || onPanelUpdate;
      const started = beginTwistlockToggle(interlock, rigId, targetLock, cornerId, { trailerMinY });
      if (started) { pulseUntil = 0; playMechanicalLockClick(!targetLock); ensureAnimLoop(); }
      return started;
    },
    triggerBlockedPulse: (rigId = 'A', isEn = false) => {
      pulseUntil = performance.now() + 1400;
      interlock.lastBlockedMsg = isEn
        ? `⛔ DANGER: TWISTLOCKS LOCKED ON RIG ${rigId} — LIFTING TRAILER & JACKKNIFING TRACTOR!`
        : `⛔ NGUY HIỂM: CHƯA MỞ KHÓA GÙ MOÓC ${rigId} — ĐANG NHẤC CẢ RƠ-MOÓC & BÊNH ĐẦU KÉO!`;
      ensureAnimLoop(); onPanelUpdate?.();
    },
    checkLiftAllowed: ({ state, phy } = {}) => {
      const res = canLiftCargoFromTrailer(interlock, { cargoPos: phy?.cargoPos, cargoH: state?.H || 2.591 });
      if (!res.allowed) {
        const now = performance.now();
        if (now - lastWarnMs > 1200) { lastWarnMs = now; api.triggerBlockedPulse(res.blockedRigId || 'A', state?.lang === 'en'); }
      }
      return res;
    }
  };
  if (win) win.__SAFELIFT_TWISTLOCK_INTERLOCK__ = api;
  return api;
}
