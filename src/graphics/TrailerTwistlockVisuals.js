// @purpose: Hiển thị 3D, hiệu ứng xoay 90° Mở/Khóa gù Twistlock trên rơ-moóc, nháy đỏ chặn nâng & âm thanh cơ khí Web Audio CC0
import { resolveActiveTwistlockCornersLocal } from '../core/TractorTrailerCoupler.js';
import {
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
      const colHex = pulseRed ? 0xff1e42 : (rState.status === 'LOCKED' ? 0xef4444 : (rState.status === 'UNLOCKED' ? 0x22c55e : 0xf59e0b));
      bundle.items.forEach((it) => {
        it.cone.rotation.y = rState.angleRad;
        it.lever.rotation.y = rState.angleRad;
        it.ledMat.color.setHex(colHex);
        it.ledMat.emissive.setHex(colHex);
        it.ledMat.emissiveIntensity = pulseRed ? 1.8 : 0.85;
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
      const wasAnimating = Object.values(interlock.rigs || {}).some((r) => r.status === 'UNLOCKING' || r.status === 'LOCKING');
      const animating = stepTwistlockInterlock(interlock, dt);
      const pulsing = now < pulseUntil;
      updateMeshes();
      if (wasAnimating && !animating) onPanelUpdate?.();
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

    for (const rig of layout.rigs || []) {
      const rState = interlock.rigs?.[rig.rigId];
      if (!rState) continue;
      const corners = resolveActiveTwistlockCornersLocal(rig.trailer, { cargoL, isIsoContainer: true });
      if (!corners.length) continue;

      const markersGroup = new THREE.Group();
      markersGroup.name = `TwistlockMarkers_${rig.rigId}`;
      markersGroup.position.set(...rig.transform.rigPos);

      const ledMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.85, roughness: 0.25 });
      const coneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.65 });
      const leverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.75 });
      const items = [];

      corners.forEach(([cx, cy, cz]) => {
        const node = new THREE.Group();
        node.position.set(cx, cy, cz);
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), coneMat);
        housing.position.y = -0.04;
        const cone = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.055), coneMat);
        cone.position.y = 0.04;
        const lever = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.03), leverMat);
        lever.position.set(0, -0.04, 0.10);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), ledMat);
        led.position.set(0, -0.02, cz >= 0 ? 0.18 : -0.18);
        [housing, cone, lever, led].forEach((m) => { m.userData.noCADEdge = true; });
        node.add(housing, cone, lever, led);
        markersGroup.add(node);
        items.push({ cone, lever, ledMat });
      });

      parentGroup.add(markersGroup);
      rigVisuals.set(rig.rigId, { items, group: markersGroup });
    }
    updateMeshes();
  };

  const api = {
    visuals: {
      clear: () => { rigVisuals.clear(); interlock = createTwistlockInterlockState(); },
      syncFromLayout: ({ THREE, parentGroup, layout, state }) => {
        const isIso = Boolean(state?.isoCode) || String(state?.cargoType || '').includes('container') || String(state?.cargoType || '').includes('iso') || String(state?.cargoType || '').includes('reefer') || String(state?.cargoType || '').includes('flatrack');
        interlock = createTwistlockInterlockState({ mode: layout?.mode || 'none', isIsoContainer: isIso, layout });
        buildRigMarkers({ THREE, parentGroup, layout, state });
      }
    },
    getState: () => interlock,
    getUiStatus: () => ({ ...interlock }),
    setOnUpdate: (fn) => { onPanelUpdate = fn; },
    toggleRigLock: (rigId = 'A', targetLock = false, { onUpdate } = {}) => {
      onPanelUpdate = onUpdate || onPanelUpdate;
      const started = beginTwistlockToggle(interlock, rigId, targetLock);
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
        ? `⛔ Rig ${rigId} twistlocks LOCKED! Unlock twistlocks before lifting.`
        : `⛔ Gù Moóc ${rigId} ĐANG KHÓA! Mở khóa 4 gù trước khi nâng để tránh nhấc cả moóc.`;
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
