// @purpose: Cụm 3D Forged Retractable Twistlock ISO 1161 (104×56×68 mm đầu nấm vát, hộp đế đúc che kín gù tĩnh 0 z-fighting, tay gạt ngang đồng bộ 90° & âm thanh CC0)
import { resolveActiveTwistlockCornersLocal } from '../core/TractorTrailerCoupler.js';
import {
  TWISTLOCK_CORNER_IDS,
  TWISTLOCK_HOUSING_SEAT_OFFSET_M,
  createTwistlockInterlockState,
  canLiftCargoFromTrailer,
  beginTwistlockToggle,
  stepTwistlockInterlock
} from '../core/TrailerTwistlockInterlock.js';

function playMechanicalLockClick(unlocking) {
  try {
    const AudioCtx = window?.AudioContext || window?.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(unlocking ? 340 : 210, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(unlocking ? 520 : 120, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
    setTimeout(() => ctx.close?.(), 260);
  } catch { /* ignore headless / muted browsers */ }
}

/** Builds a chamfered ISO 1161 diamond/rhomboid cone head (~104mm X × 56mm Z × 68mm Y) */
function createIso1161ConeGeometry(THREE) {
  const s = new THREE.Shape();
  const hx = 0.052, hz = 0.028, bev = 0.014;
  s.moveTo(-hx + bev, -hz);
  s.lineTo(hx - bev, -hz);
  s.lineTo(hx, -hz + bev);
  s.lineTo(hx, hz - bev);
  s.lineTo(hx - bev, hz);
  s.lineTo(-hx + bev, hz);
  s.lineTo(-hx, hz - bev);
  s.lineTo(-hx, -hz + bev);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.056,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2
  });
  geo.rotateX(-Math.PI * 0.5);
  geo.translate(0, 0.006, 0);
  return geo;
}

function buildForgedTwistlockUnit(THREE, { cornerId, sideSignZ, mats, coneGeo }) {
  const node = new THREE.Group();
  node.name = `ForgedTwistlock_${cornerId}`;

  // 1. Cast-steel forged housing (186×98×186 mm) fully enclosing any static GLB bolster lug (0mm z-fighting)
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.186, 0.098, 0.186), mats.housingMat);
  housing.position.y = -0.049 + TWISTLOCK_HOUSING_SEAT_OFFSET_M;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.016, 14), mats.housingMat);
  collar.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M + 0.008;

  // 2. Rotating pivot: Locking stem + ISO 1161 chamfered cone head + synchronized side forged lever
  const rotPivot = new THREE.Group();
  rotPivot.name = `TwistlockRotPivot_${cornerId}`;
  rotPivot.position.y = TWISTLOCK_HOUSING_SEAT_OFFSET_M;

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.092, 12), mats.stemMat);
  stem.position.y = -0.022;
  const cone = new THREE.Mesh(coneGeo, mats.coneMat);
  cone.name = `TwistlockCone_${cornerId}`;
  cone.position.y = 0.008;

  // Forged horizontal lever handle protruding laterally on bolster side + compact industrial latch pin (NO floating sphere!)
  const leverArm = new THREE.Group();
  leverArm.name = `TwistlockLever_${cornerId}`;
  leverArm.position.set(0, -0.046, 0);
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.21, 10), mats.leverMat);
  shank.rotation.x = Math.PI * 0.5;
  shank.position.z = sideSignZ * 0.115;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.055, 10), mats.housingMat);
  grip.position.set(0, -0.016, sideSignZ * 0.215);
  const latchMat = mats.latchBaseMat.clone();
  const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.026, 10), latchMat);
  latchPin.position.set(0, 0.014, sideSignZ * 0.185);
  leverArm.add(shank, grip, latchPin);

  rotPivot.add(stem, cone, leverArm);
  node.add(housing, collar, rotPivot);
  node.traverse((m) => {
    if (!m.isMesh) return;
    m.castShadow = false;
    m.receiveShadow = true;
    m.userData.noCADEdge = true;
    m.userData.isTwistlockHardware = true;
  });

  return { cornerId, node, rotPivot, cone, leverArm, latchMat };
}

export function createTrailerTwistlockController(win = typeof window !== 'undefined' ? window : null) {
  let interlock = createTwistlockInterlockState();
  let rigVisuals = new Map();
  let rafId = null;
  let lastTs = 0;
  let pulseUntil = 0;
  let lastWarnMs = 0;
  let onPanelUpdate = null;

  const updateMeshes = () => {
    const now = performance.now();
    const pulseRed = now < pulseUntil && (Math.floor(now / 120) % 2 === 0);
    for (const [rigId, bundle] of rigVisuals.entries()) {
      const rState = interlock.rigs?.[rigId];
      if (!rState) continue;
      bundle.items.forEach((it) => {
        const cState = rState.locks?.[it.cornerId];
        if (!cState) return;
        it.rotPivot.rotation.y = cState.angleRad;
        const colHex = pulseRed ? 0xff1e42 : (cState.status === 'LOCKED' ? 0xef4444 : (cState.status === 'UNLOCKED' ? 0x10b981 : 0xf59e0b));
        it.latchMat.color.setHex(colHex);
        it.latchMat.emissive.setHex(colHex);
        it.latchMat.emissiveIntensity = pulseRed ? 1.6 : 0.65;
      });
    }
    win?.sceneRenderer?.render?.(1 / 60);
  };

  const ensureAnimLoop = () => {
    if (rafId || typeof win?.requestAnimationFrame !== 'function') return;
    lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.max(0.001, (now - lastTs) / 1000);
      lastTs = now;
      const wasAnim = Object.values(interlock.rigs || {}).some((r) => r.status === 'UNLOCKING' || r.status === 'LOCKING');
      const animating = stepTwistlockInterlock(interlock, dt);
      const pulsing = now < pulseUntil;
      updateMeshes();
      if (wasAnim && !animating) onPanelUpdate?.();
      if (animating || pulsing) {
        rafId = win.requestAnimationFrame(tick);
      } else {
        rafId = null;
        onPanelUpdate?.();
      }
    };
    rafId = win.requestAnimationFrame(tick);
  };

  const buildRigMarkers = ({ THREE, parentGroup, layout, state }) => {
    rigVisuals.clear();
    if (!THREE || !parentGroup || !interlock.applicable) return;
    const cargoL = Number(state?.L) || 6.058;
    const mats = {
      housingMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.78 }),
      stemMat: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.85 }),
      coneMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.36, metalness: 0.45 }),
      leverMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.82 }),
      latchBaseMat: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.65, roughness: 0.25 })
    };
    const coneGeo = createIso1161ConeGeometry(THREE);

    for (const rig of layout.rigs || []) {
      const rState = interlock.rigs?.[rig.rigId];
      if (!rState) continue;
      const corners = resolveActiveTwistlockCornersLocal(rig.trailer, { cargoL, isIsoContainer: true });
      if (!corners.length) continue;

      // Mount directly onto TransportTrailerBody so twistlocks move 1:1 with 6-DOF trailer pitch/lift!
      const rigGroup = parentGroup.getObjectByName?.(`TransportRig_${rig.rigId}`);
      const trailerNode = rigGroup?.getObjectByName?.(`TransportTrailerBody_${rig.rigId}`);
      const host = trailerNode || rigGroup || parentGroup;
      const markersGroup = new THREE.Group();
      markersGroup.name = `TwistlockMarkers_${rig.rigId}`;
      if (trailerNode || rigGroup) {
        markersGroup.rotation.y = -(rig.transform.rigYawRad || 0);
      } else {
        markersGroup.position.set(...rig.transform.rigPos);
      }

      const items = [];
      corners.forEach(([cx, cy, cz], idx) => {
        const cornerId = TWISTLOCK_CORNER_IDS[idx] || `C${idx}`;
        const unit = buildForgedTwistlockUnit(THREE, { cornerId, sideSignZ: cz >= 0 ? 1 : -1, mats, coneGeo });
        unit.node.position.set(cx, cy, cz);
        markersGroup.add(unit.node);
        items.push(unit);
      });

      host.add(markersGroup);
      rigVisuals.set(rig.rigId, { items, group: markersGroup });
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
      }
    },
    getState: () => interlock,
    getUiStatus: () => ({ ...interlock }),
    setOnUpdate: (fn) => { onPanelUpdate = fn; },
    toggleRigLock: (rigId = 'A', targetLock = false, { onUpdate, cornerId = null, trailerMinY = 0 } = {}) => {
      onPanelUpdate = onUpdate || onPanelUpdate;
      const started = beginTwistlockToggle(interlock, rigId, targetLock, cornerId, { trailerMinY });
      if (started) {
        pulseUntil = 0;
        playMechanicalLockClick(!targetLock);
        ensureAnimLoop();
      }
      return started;
    },
    triggerBlockedPulse: (rigId = 'A', isEn = false) => {
      pulseUntil = performance.now() + 1400;
      interlock.lastBlockedMsg = isEn
        ? `⛔ DANGER: TWISTLOCKS LOCKED ON RIG ${rigId} — LIFTING TRAILER & JACKKNIFING TRACTOR!`
        : `⛔ NGUY HIỂM: CHƯA MỞ KHÓA GÙ MOÓC ${rigId} — ĐANG NHẤC CẢ RƠ-MOÓC & BÊNH ĐẦU KÉO!`;
      ensureAnimLoop();
      onPanelUpdate?.();
    },
    checkLiftAllowed: ({ state, phy } = {}) => {
      const res = canLiftCargoFromTrailer(interlock, { cargoPos: phy?.cargoPos, cargoH: state?.H || 2.591 });
      if (!res.allowed) {
        const now = performance.now();
        if (now - lastWarnMs > 1200) {
          lastWarnMs = now;
          api.triggerBlockedPulse(res.blockedRigId || 'A', state?.lang === 'en');
        }
      }
      return res;
    }
  };

  if (win) win.__SAFELIFT_TWISTLOCK_INTERLOCK__ = api;
  return api;
}
