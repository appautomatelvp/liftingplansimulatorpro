// @purpose: Cụm 3D Forged Retractable Twistlock ISO 1161 khóa 0mm vào 4 lỗ Corner Casting (housingTopY===cargoBottomY, đầu nấm +42mm, xoay 90° & âm thanh CC0)
import {
  TWISTLOCK_HOUSING_SEAT_OFFSET_M,
  createTwistlockInterlockState, canLiftCargoFromTrailer, beginTwistlockToggle, stepTwistlockInterlock, setCornerLocksImmediate, setAllRigLocks
} from '../core/TrailerTwistlockInterlock.js';
import { snapTwistlockToTrailerBolster, computeRigTwistlockPlacements } from './TrailerTwistlockPlacementHelper.js';
export { snapTwistlockToTrailerBolster };

function playMechanicalLockClick(unlocking) {
  try {
    const AudioCtx = window?.AudioContext || window?.webkitAudioContext; if (!AudioCtx) return;
    const ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(unlocking ? 340 : 210, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(unlocking ? 520 : 120, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.19);
    setTimeout(() => ctx.close?.(), 260);
  } catch (err) { console.error('❌ [TWISTLOCK - AUDIO]:', err); }
}

function createIso1161ConeGeometry(THREE) {
  const s = new THREE.Shape(), hx = 0.052, hz = 0.028, bev = 0.013;
  s.moveTo(-hx + bev, -hz); s.lineTo(hx - bev, -hz); s.lineTo(hx, -hz + bev); s.lineTo(hx, hz - bev);
  s.lineTo(hx - bev, hz); s.lineTo(-hx + bev, hz); s.lineTo(-hx, hz - bev); s.lineTo(-hx, -hz + bev); s.closePath();
  // Cone tip reaches +42mm above housingTopY === cargoBottomY (inside ISO 1161 bottom Corner Casting cavity)
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  geo.rotateX(-Math.PI * 0.5); geo.translate(0, 0.004, 0);
  return geo;
}

function buildForgedTwistlockUnit(THREE, { cornerId, lockKey = cornerId, sideSignZ, mats, coneGeo, pedestalHeightM = 0.11 }) {
  const node = new THREE.Group();
  node.name = `ForgedTwistlock_${cornerId}`;
  const pedH = Math.max(0.098, Math.min(0.36, Number(pedestalHeightM) || 0.11));
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.186, pedH, 0.186), mats.housingMat);
  housing.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M - pedH * 0.5;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.014, 14), mats.housingMat);
  collar.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M + 0.004;

  const rotPivot = new THREE.Group();
  rotPivot.name = `TwistlockRotPivot_${cornerId}`;
  rotPivot.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.088, 12), mats.stemMat);
  stem.position.y = -0.022;
  const cone = new THREE.Mesh(coneGeo, mats.coneMat);
  cone.name = `TwistlockCone_${cornerId}`; cone.position.y = 0.002;

  const leverArm = new THREE.Group();
  leverArm.name = `TwistlockLever_${cornerId}`; leverArm.position.set(0, -0.046, 0);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.21, 10), mats.leverMat);
  shank.rotation.x = Math.PI * 0.5; shank.position.z = sideSignZ * 0.115;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.055, 10), mats.housingMat);
  grip.position.set(0, -0.016, sideSignZ * 0.215);
  const latchMat = mats.latchBaseMat.clone();
  const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.036, 10), latchMat);
  latchPin.position.set(0, 0.016, sideSignZ * 0.195);
  const statusRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.018, 8, 20), latchMat);
  statusRing.rotation.x = Math.PI * 0.5;
  statusRing.position.set(0, TWISTLOCK_HOUSING_SEAT_OFFSET_M - 0.022, 0);
  leverArm.add(shank, grip, latchPin);

  rotPivot.add(stem, cone, leverArm);
  node.add(housing, collar, statusRing, rotPivot);
  node.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; m.userData.noCADEdge = true; m.userData.isTwistlockHardware = true; } });
  return { cornerId, lockKey, node, rotPivot, cone, leverArm, latchMat };
}

export function createTrailerTwistlockController(win = typeof window !== 'undefined' ? window : null) {
  let interlock = createTwistlockInterlockState(), rigVisuals = new Map();
  let lastLayoutRef = null, lastTwinKey = null;
  let rafId = null, lastTs = 0, pulseUntil = 0, lastWarnMs = 0, onPanelUpdate = null;

  const updateMeshes = () => {
    const now = performance.now(), pulseRed = now < pulseUntil && (Math.floor(now / 120) % 2 === 0);
    for (const [rigId, bundle] of rigVisuals.entries()) {
      const rState = interlock.rigs?.[rigId]; if (!rState) continue;
      bundle.items.forEach((it) => {
        const cState = rState.locks?.[it.lockKey || it.cornerId]; if (!cState) return;
        it.rotPivot.rotation.y = cState.angleRad;
        const colHex = pulseRed ? 0xff1e42 : (cState.status === 'LOCKED' ? 0xef4444 : (cState.status === 'UNLOCKED' ? 0x10b981 : 0xf59e0b));
        it.latchMat.color.setHex(colHex); it.latchMat.emissive.setHex(colHex); it.latchMat.emissiveIntensity = pulseRed ? 1.6 : 0.65;
      });
    }
    // Main animation loop renders every frame; avoid duplicate synchronous full-scene render!
  };

  const stopAnimLoop = () => {
    if (rafId && typeof win?.cancelAnimationFrame === 'function') win.cancelAnimationFrame(rafId);
    rafId = null; pulseUntil = 0;
  };

  const ensureAnimLoop = () => {
    if (win?.__SAFELIFT_DETERMINISTIC_STEP_MODE__) return;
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

  const buildOneRigMarkers = ({ THREE, parentGroup, rig, cargoL, isoCode = '', stsTwinLift = false, mats, coneGeo, trailerObj = null }) => {
    const rigGroup = parentGroup.getObjectByName?.(`TransportRig_${rig.rigId}`);
    const trailerNode = rigGroup?.getObjectByName?.(`TransportTrailerBody_${rig.rigId}`);
    const resolvedTrailer = trailerObj || trailerNode?.children?.find((c) => c.userData?.suspensionRig || c.getObjectByName?.('Trailer_Chassis_Sprung')) || null;
    const sprungHost = resolvedTrailer?.getObjectByName?.('Trailer_Chassis_Sprung') || trailerNode?.getObjectByName?.('Trailer_Chassis_Sprung') || null;
    const coordHost = trailerNode || rigGroup || parentGroup;
    for (const h of [sprungHost, trailerNode, rigGroup, parentGroup]) {
      const stale = h?.getObjectByName?.(`TwistlockMarkers_${rig.rigId}`);
      if (stale) stale.parent?.remove(stale);
    }
    const placements = computeRigTwistlockPlacements({ rig, cargoL, isoCode, isIsoContainer: true, stsTwinLift, twinGapM: 0.076 });
    if (!placements.length) { rigVisuals.delete(rig.rigId); return; }
    const markersGroup = new THREE.Group();
    markersGroup.name = `TwistlockMarkers_${rig.rigId}`;
    const rigYawRad = rig.transform.rigYawRad || 0;
    if (sprungHost) { const tl = rig.transform.trailerLocal || [0, 0, 0]; markersGroup.position.set(-tl[0], -tl[1], -tl[2]); markersGroup.rotation.y = -rigYawRad; }
    else if (trailerNode || rigGroup) markersGroup.rotation.y = -rigYawRad;
    else markersGroup.position.set(...rig.transform.rigPos);

    const savedPose = sprungHost ? [sprungHost.position.y, sprungHost.rotation.x, sprungHost.rotation.z] : null;
    if (sprungHost) { sprungHost.position.y = 0; sprungHost.rotation.set(0, 0, 0); resolvedTrailer?.updateMatrixWorld?.(true); }
    const items = [];
    placements.forEach((p) => {
      const snapped = snapTwistlockToTrailerBolster(THREE, { placement: p, trailerObj: resolvedTrailer, hostNode: coordHost, deckY: rig.transform.deckY, rawDeckY: p.rawDeckY, rigYawRad });
      const unit = buildForgedTwistlockUnit(THREE, { cornerId: p.cornerId, lockKey: p.lockKey || p.cornerId, sideSignZ: p.sideSignZ, mats, coneGeo, pedestalHeightM: snapped.pedestalHeightM });
      unit.node.position.set(snapped.x, snapped.y, snapped.z);
      unit.node.userData.bolsterSnap = snapped; unit.node.userData.housingTopY = p.housingTopY;
      unit.node.userData.bolsterSeatLocalY = +(snapped.y + TWISTLOCK_HOUSING_SEAT_OFFSET_M).toFixed(4);
      markersGroup.add(unit.node); items.push(unit);
    });
    (sprungHost || coordHost).add(markersGroup);
    if (sprungHost && savedPose) { [sprungHost.position.y, sprungHost.rotation.x, sprungHost.rotation.z] = savedPose; resolvedTrailer?.updateMatrixWorld?.(true); }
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
    const cargoL = Number(state?.L) || 6.058, isoCode = state?.isoCode || '', stsTwinLift = Boolean(state?.stsTwinLift && state?.beamType === 'container_spreader');
    const mats = makeMats(THREE), coneGeo = createIso1161ConeGeometry(THREE);
    for (const rig of layout.rigs || []) {
      if (interlock.rigs?.[rig.rigId]) buildOneRigMarkers({ THREE, parentGroup, rig, cargoL, isoCode, stsTwinLift, mats, coneGeo });
    }
    updateMeshes();
  };

  const api = {
    visuals: {
      clear: () => { stopAnimLoop(); rigVisuals.clear(); interlock = createTwistlockInterlockState(); },
      syncFromLayout: ({ THREE, parentGroup, layout, state }) => {
        stopAnimLoop();
        const isIso = Boolean(state?.isoCode) || /container|iso|reefer|flatrack|opentop|hardtop|platform/i.test(String(state?.cargoType || ''));
        lastLayoutRef = layout || null;
        lastTwinKey = `${Boolean(state?.stsTwinLift && state?.beamType === 'container_spreader')}|${Number(state?.L || 0).toFixed(2)}`;
        interlock = createTwistlockInterlockState({ mode: layout?.mode || 'none', isIsoContainer: isIso, layout });
        buildRigMarkers({ THREE, parentGroup, layout, state });
      },
      resnapToLoadedTrailer: ({ THREE, parentGroup, layout, state, rigId, trailerObj }) => {
        if (!THREE || !parentGroup || !interlock.applicable) return;
        lastLayoutRef = layout || lastLayoutRef;
        const rig = (layout?.rigs || []).find((r) => r.rigId === rigId);
        if (!rig || !interlock.rigs?.[rigId]) return;
        const stsTwinLift = Boolean(state?.stsTwinLift && state?.beamType === 'container_spreader');
        buildOneRigMarkers({ THREE, parentGroup, rig, cargoL: Number(state?.L) || 6.058, isoCode: state?.isoCode || '', stsTwinLift, mats: makeMats(THREE), coneGeo: createIso1161ConeGeometry(THREE), trailerObj });
        updateMeshes();
      },
      refreshForCargoMode: ({ THREE, scene, state }) => {
        if (!THREE || !scene || !lastLayoutRef || !interlock.applicable) return;
        const key = `${Boolean(state?.stsTwinLift && state?.beamType === 'container_spreader')}|${Number(state?.L || 0).toFixed(2)}`;
        if (key === lastTwinKey) return;
        lastTwinKey = key;
        const root = scene.getObjectByName?.('SafeLiftTransportFleetGroup');
        if (!root) return;
        const stsTwinLift = Boolean(state?.stsTwinLift && state?.beamType === 'container_spreader');
        const mats = makeMats(THREE), coneGeo = createIso1161ConeGeometry(THREE);
        for (const rig of lastLayoutRef.rigs || []) {
          if (!interlock.rigs?.[rig.rigId]) continue;
          const trBody = root.getObjectByName?.(`TransportTrailerBody_${rig.rigId}`);
          const trObj = trBody?.children?.find((c) => c.userData?.suspensionRig || c.getObjectByName?.('Trailer_Chassis_Sprung')) || null;
          buildOneRigMarkers({ THREE, parentGroup: root, rig, cargoL: Number(state?.L) || 6.058, isoCode: state?.isoCode || '', stsTwinLift, mats, coneGeo, trailerObj: trObj });
        }
        updateMeshes();
      }
    },
    getState: () => interlock,
    getUiStatus: () => ({ ...interlock }),
    step: (dt = 1 / 60) => {
      if (!interlock.applicable) return false;
      const moving = stepTwistlockInterlock(interlock, Math.max(0.001, Math.min(0.05, Number(dt) || (1 / 60))));
      if (moving) { updateMeshes(); onPanelUpdate?.(); }
      return moving;
    },
    setOnUpdate: (fn) => { onPanelUpdate = fn; },
    setAllRigLocks: (lockedOrRig = false, maybeLocked = undefined) => { stopAnimLoop(); const f = typeof lockedOrRig === 'string' ? Boolean(maybeLocked) : Boolean(lockedOrRig); setAllRigLocks(interlock, f); updateMeshes(); onPanelUpdate?.(); return interlock; },
    setCornerLocksImmediate: (rigId = 'A', corners = []) => { stopAnimLoop(); setCornerLocksImmediate(interlock, rigId, corners); updateMeshes(); onPanelUpdate?.(); return interlock; },
    toggleRigLock: (rigId = 'A', targetLock = false, { onUpdate, cornerId = null, trailerMinY = 0 } = {}) => {
      onPanelUpdate = onUpdate || onPanelUpdate;
      if (win?.__SAFELIFT_DETERMINISTIC_STEP_MODE__) {
        const cur = new Set(Object.values(interlock.rigs?.[rigId]?.locks || {}).filter((c) => c.status === 'LOCKED').map((c) => c.id));
        const targets = cornerId ? [cornerId] : ['FL', 'FR', 'RL', 'RR'];
        targets.forEach((cid) => { if (targetLock) cur.add(cid); else cur.delete(cid); });
        setCornerLocksImmediate(interlock, rigId, [...cur]);
        updateMeshes();
        return true;
      }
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
