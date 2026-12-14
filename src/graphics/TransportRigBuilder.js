// @purpose: Dựng tổ hợp Đầu kéo + Rơ-moóc trong cảnh 3D chuẩn SI (+Z→+X), tính chiều cao mặt sàn moóc supportY O(1) & đồng bộ khóa gù Twistlock
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';
import { computeTransferScenarioLayout } from '../core/TractorTrailerCoupler.js';
import { TWISTLOCK_HOUSING_SEAT_OFFSET_M } from '../core/TrailerTwistlockInterlock.js';
import { loadTransportVehicleGlb, disposeTransportObjectTree } from './TransportRigLoader.js';

const FLEET_GROUP_NAME = 'SafeLiftTransportFleetGroup';

let _layoutCacheKey = '';
let _layoutCache = null;

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

export function getCachedTransferLayout(state = {}) {
  const mode = state?.transportMode || 'none';
  if (!mode || mode === 'none') return { mode: 'none', rigs: [], supportYAtOrigin: 0 };

  const spec = resolveIsoSpecFromState(state);
  const isIsoContainer = Boolean(spec);
  const isoCode = spec?.isoCode || '';
  const L = Number(state?.L) || spec?.ext?.L || 6.058;
  const W = Number(state?.W) || spec?.ext?.W || 2.438;
  const H = Number(state?.H) || spec?.ext?.H || 2.591;
  const seed = Number(state?.transportSeed) || 101;
  const key = `${mode}|${isIsoContainer ? 1 : 0}|${isoCode}|${L.toFixed(2)}|${W.toFixed(2)}|${H.toFixed(2)}|${seed}|${state?.transportTrailerAId || ''}|${state?.transportTractorAId || ''}`;
  if (key === _layoutCacheKey && _layoutCache) return _layoutCache;

  _layoutCache = computeTransferScenarioLayout({
    mode,
    isIsoContainer,
    isoCode,
    L,
    W,
    H,
    seed,
    preferredTrailerA: state?.transportTrailerAId || null,
    preferredTractorA: state?.transportTractorAId || null
  });
  _layoutCacheKey = key;
  return _layoutCache;
}

export function getTransportDeckSupportY(x, z, state = {}) {
  if (!state?.transportMode || state.transportMode === 'none') return 0;
  const layout = getCachedTransferLayout(state);
  if (!layout?.rigs?.length) return 0;
  for (const rig of layout.rigs) {
    const fp = rig.transform?.deckFootprintWorld;
    if (!fp) continue;
    if (x >= fp.minX && x <= fp.maxX && z >= fp.minZ && z <= fp.maxZ) {
      const seatOff = (Number(rig.trailer?.twCount) || 0) >= 4 ? TWISTLOCK_HOUSING_SEAT_OFFSET_M : 0;
      return rig.transform.deckY + seatOff;
    }
  }
  return 0;
}

function buildLaneOutline(THREE, cx, cz, lenX, lenZ, colorHex) {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(lenX, 0.02, lenZ));
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  const box = new THREE.LineSegments(geo, mat);
  box.position.set(cx, 0.015, cz);
  box.userData.noCADEdge = true;
  return box;
}

function buildRigPlaceholder(THREE, rig) {
  const g = new THREE.Group();
  g.name = `RigPlaceholder_${rig.rigId}`;
  const tDims = rig.trailer?.dimsM || { L: 12.2, W: 2.5, H: 1.4 };
  const mat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.4 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(tDims.W * 0.9, 0.25, tDims.L * 0.92), mat);
  deck.position.set(0, rig.transform.deckY - 0.125, 0);
  g.add(deck);
  return g;
}

export function clearTransportFleetGroup(scene) {
  if (!scene) return;
  const prev = scene.getObjectByName?.(FLEET_GROUP_NAME);
  if (!prev) return;
  scene.remove(prev);
  disposeTransportObjectTree(prev);
}

export function syncTransportRigsInScene({ THREE, scene, state, twistlockVisuals = null, onLoaded = null } = {}) {
  if (!THREE || !scene) return null;
  clearTransportFleetGroup(scene);

  const layout = getCachedTransferLayout(state);
  if (state) {
    state.transportSupportY = layout.supportYAtOrigin || 0;
  }
  if (!layout || layout.mode === 'none' || !layout.rigs.length) {
    twistlockVisuals?.clear?.();
    onLoaded?.(layout);
    return layout;
  }

  const root = new THREE.Group();
  root.name = FLEET_GROUP_NAME;
  const stamp = `${_layoutCacheKey}`;
  root.userData._transportStamp = stamp;
  scene.add(root);

  if (layout.dropTarget && layout.mode === 'trailer_to_ground') {
    const dt = layout.dropTarget;
    root.add(buildLaneOutline(THREE, dt.x, dt.z, Math.max(6.2, Number(state?.L) || 6.058), Math.max(2.6, (Number(state?.W) || 2.438) + 0.3), 0x22c55e));
  }

  for (const rig of layout.rigs) {
    const tf = rig.transform;
    const rigGroup = new THREE.Group();
    rigGroup.name = `TransportRig_${rig.rigId}`;
    rigGroup.position.set(tf.rigPos[0], tf.rigPos[1], tf.rigPos[2]);
    rigGroup.rotation.y = tf.rigYawRad;
    root.add(rigGroup);

    const trailerBody = new THREE.Group();
    trailerBody.name = `TransportTrailerBody_${rig.rigId}`;
    const tractorBody = new THREE.Group();
    tractorBody.name = `TransportTractorBody_${rig.rigId}`;
    rigGroup.add(trailerBody, tractorBody);

    const ph = buildRigPlaceholder(THREE, rig);
    trailerBody.add(ph);

    if (isBrowserHttp()) {
      const safeLoad = (url, kind) => loadTransportVehicleGlb(url, kind).catch((err) => {
        console.error(`❌ [TRANSPORT_RIG - LOAD_${kind.toUpperCase()}]: Không nạp được ${url}`, err);
        return null;
      });
      Promise.all([
        safeLoad(rig.trailer?.url, 'trailer'),
        safeLoad(rig.tractor?.url, 'tractor'),
        rig.adapter?.url ? safeLoad(rig.adapter.url, 'tractor') : Promise.resolve(null)
      ]).then(([trailerObj, tractorObj, adapterObj]) => {
        if (!root.parent || root.userData._transportStamp !== stamp) {
          disposeTransportObjectTree(trailerObj);
          disposeTransportObjectTree(tractorObj);
          disposeTransportObjectTree(adapterObj);
          return;
        }
        trailerBody.remove(ph);
        disposeTransportObjectTree(ph);
        if (trailerObj) {
          trailerObj.traverse((o) => {
            if (!o.isMesh) return;
            const nm = String(o.name || '').toLowerCase();
            if (nm.includes('twistlock') || nm.includes('iso_lock')) o.visible = false;
          });
          trailerObj.position.set(...tf.trailerLocal);
          trailerBody.add(trailerObj);
        }
        if (adapterObj && tf.adapterLocal) {
          adapterObj.name = `TransportAdapter_${rig.rigId}`;
          adapterObj.position.set(...tf.adapterLocal);
          trailerBody.add(adapterObj);
        }
        if (tractorObj) {
          tractorObj.position.set(...tf.tractorLocal);
          tractorBody.add(tractorObj);
        }
        // Forged Fifth-Wheel saddle bridge (standard fifth-wheel only; skipped on 3-piece Ro-Ro & 1-1 SPMT flange)
        const cc = tf.couplingCheck || {};
        if (!cc.isPpuCoupling && !cc.isRoro3Piece) {
          const yDiff = Math.abs((tf.kpInRig[1] || 1.18) - (tf.anchorWorldInRig[1] || 1.18));
          if (yDiff > 0.004 || (tf.swingClearance?.slideOffsetZ || 0) > 0.01) {
            const bridgeH = Math.max(0.055, yDiff + 0.045);
            const plateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.80 });
            const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, bridgeH, 18), plateMat);
            saddle.name = `FifthWheelCouplingPlate_${rig.rigId}`;
            saddle.position.set(tf.kpInRig[0], 0.5 * (tf.kpInRig[1] + tf.anchorWorldInRig[1]), tf.kpInRig[2]);
            saddle.userData.noCADEdge = true;
            tractorBody.add(saddle);
          }
        }
        root.userData.transportLoaded = Boolean(trailerObj && tractorObj);
        window?.sceneRenderer?.invalidateShadows?.();
        window?.sceneRenderer?.render?.(1 / 60);
      });
    }
  }

  twistlockVisuals?.syncFromLayout?.({ THREE, parentGroup: root, layout, state });
  onLoaded?.(layout);
  return layout;
}
