// @purpose: Dựng tổ hợp Đầu kéo + Rơ-moóc 3D chuẩn SI (+Z→+X), ẩn gù tĩnh trùng lặp & Raycast khóa gù lên bolster, tự ẩn đà kê gỗ khi bật moóc
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';
import { computeTransferScenarioLayout } from '../core/TractorTrailerCoupler.js';
import { resolveTrailerCargoSeatY } from '../core/TwistlockAlignmentSolver.js';
import { loadTransportVehicleGlb, disposeTransportObjectTree } from './TransportRigLoader.js';
import { hideStaticTrailerTwistlockMeshes } from './TrailerTwistlockPlacementHelper.js';
import { stripFrozenTipperGeometry, mountArticulatedTipperRig, applyTipperAngleInScene } from './TrailerTipperRig.js';
import { measureClearDeckEnvelope, auditTractorTrailerMeshPenetration } from './MeshPenetrationGuard.js';
import { enforceTractorRearUnderClearance } from './ConcaveGlbSubMeshSplitter.js';
import { buildTrailerSuspensionVisualRig } from './TrailerSuspensionVisualRig.js';
import { normalizeTrailerWheelsUniform } from './VehicleWheelNormalizer.js';
import { resolveTractorUniformScale } from '../core/IsoFleetScaleNormalizer.js';
export { applyTipperAngleInScene, hideStaticTrailerTwistlockMeshes };

const FLEET_GROUP_NAME = 'SafeLiftTransportFleetGroup';

let _layoutCacheKey = '';
let _layoutCache = null;

function isBrowserHttp() {
  return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || '');
}

export function syncGroundDunnageVisibilityForTransport(scene, mode = 'none') {
  if (!scene) return;
  const hideDunnage = mode === 'trailer_to_ground' || mode === 'trailer_to_trailer';
  const dunnage = scene.getObjectByName?.('Timber_Dunnage');
  if (dunnage) dunnage.visible = !hideDunnage;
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
  const key = `${mode}|${isIsoContainer ? 1 : 0}|${isoCode}|${L.toFixed(2)}|${W.toFixed(2)}|${H.toFixed(2)}|${seed}|${state?.transportTrailerAId || ''}|${state?.transportTractorAId || ''}|${state?.transportTrailerBId || ''}|${state?.transportTractorBId || ''}`;
  if (key === _layoutCacheKey && _layoutCache) return _layoutCache;

  _layoutCache = computeTransferScenarioLayout({
    mode, isIsoContainer, isoCode, L, W, H, seed,
    preferredTrailerA: state?.transportTrailerAId || null,
    preferredTractorA: state?.transportTractorAId || null,
    preferredTrailerB: state?.transportTrailerBId || null,
    preferredTractorB: state?.transportTractorBId || null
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
      return resolveTrailerCargoSeatY(rig.trailer, rig.transform.deckY);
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
  const layout = getCachedTransferLayout(state);
  if (state) state.transportSupportY = layout.supportYAtOrigin || 0;
  syncGroundDunnageVisibilityForTransport(scene, layout?.mode || 'none');

  if (!layout || layout.mode === 'none' || !layout.rigs.length) {
    clearTransportFleetGroup(scene);
    twistlockVisuals?.clear?.();
    onLoaded?.(layout);
    return layout;
  }

  const stamp = `${_layoutCacheKey}`;
  const existing = scene.getObjectByName?.(FLEET_GROUP_NAME);
  if (existing && existing.userData?._transportStamp === stamp && existing.userData?.transportLoaded) {
    onLoaded?.(layout);
    return layout;
  }
  clearTransportFleetGroup(scene);

  const root = new THREE.Group(); root.name = FLEET_GROUP_NAME;
  root.userData._transportStamp = stamp;
  root.userData._loadedRigCount = 0;
  scene.add(root);

  if (layout.dropTarget && layout.mode === 'trailer_to_ground') {
    const dt = layout.dropTarget;
    root.add(buildLaneOutline(THREE, dt.x, dt.z, Math.max(6.2, Number(state?.L) || 6.058), Math.max(2.6, (Number(state?.W) || 2.438) + 0.3), 0x22c55e));
  }

  for (const rig of layout.rigs) {
    const tf = rig.transform;
    const rigGroup = new THREE.Group(); rigGroup.name = `TransportRig_${rig.rigId}`;
    rigGroup.userData.trailerId = rig.trailer?.id || '';
    rigGroup.position.set(tf.rigPos[0], tf.rigPos[1], tf.rigPos[2]); rigGroup.rotation.y = tf.rigYawRad;
    root.add(rigGroup);
    const trailerBody = new THREE.Group(); trailerBody.name = `TransportTrailerBody_${rig.rigId}`;
    const tractorBody = new THREE.Group(); tractorBody.name = `TransportTractorBody_${rig.rigId}`;
    rigGroup.add(trailerBody, tractorBody);
    const ph = buildRigPlaceholder(THREE, rig);
    trailerBody.add(ph);

    if (isBrowserHttp()) {
      const safeLoad = (url, kind, deckY) => loadTransportVehicleGlb(url, kind, deckY).catch((err) => { console.error(`❌ [TRANSPORT_RIG - LOAD_${kind.toUpperCase()}]: Không nạp được ${url}`, err); return null; });
      Promise.all([safeLoad(rig.trailer?.url, 'trailer', Number(rig.trailer?.deckY) || tf.deckY), safeLoad(rig.tractor?.url, 'tractor'), rig.adapter?.url ? safeLoad(rig.adapter.url, 'tractor') : Promise.resolve(null)])
        .then(([trailerObj, tractorObj, adapterObj]) => {
          if (!root.parent || root.userData._transportStamp !== stamp) { disposeTransportObjectTree(trailerObj); disposeTransportObjectTree(tractorObj); disposeTransportObjectTree(adapterObj); return; }
          trailerBody.remove(ph); disposeTransportObjectTree(ph);
          if (trailerObj) {
            trailerObj.position.set(...tf.trailerLocal);
            // Strictly 1:1 ISO bolster scale (0 non-uniform distortion of wheels or ISO 1161 twistlocks!)
            trailerBody.add(trailerObj);
            hideStaticTrailerTwistlockMeshes(THREE, trailerObj, Number(rig.trailer?.deckY) || tf.deckY, rig.trailer);
            if (rig.trailer?.id === 'CONTAINER_TIPPER_40FT') {
              stripFrozenTipperGeometry(THREE, trailerObj, tf.deckY);
              root.userData.tipperRigs = root.userData.tipperRigs || {};
              root.userData.tipperRigs[rig.rigId] = mountArticulatedTipperRig(THREE, trailerObj, { deckY: tf.deckY, angleDeg: Number(state?.transportTipperAngleDeg) || 0 });
            }
            trailerObj.userData.clearDeckEnvelope = measureClearDeckEnvelope(THREE, trailerObj, { deckY: tf.deckY, trailerSpec: rig.trailer });
            twistlockVisuals?.resnapToLoadedTrailer?.({ THREE, parentGroup: root, layout, state, rigId: rig.rigId, trailerObj });
            const initLoadT = rig.role === 'source' ? (Number(state?.weight) || 24) : 0;
            root.userData.suspensionRigs = root.userData.suspensionRigs || {};
            const cargoSeatY = resolveTrailerCargoSeatY(rig.trailer, tf.deckY);
            const suspRig = buildTrailerSuspensionVisualRig(THREE, trailerObj, { slotId: rig.rigId, initialLoadT: initLoadT, datum: 'unloaded', baseSupportY: +(cargoSeatY + 0.055).toFixed(4), deckFootprintWorld: tf.deckFootprintWorld, bolsterCenterWorld: [tf.rigPos[0], tf.rigPos[2]], trailerLengthM: rig.trailer?.dimsM?.L || 12.2, trailerWidthM: rig.trailer?.dimsM?.W || 2.438 });
            normalizeTrailerWheelsUniform(THREE, trailerObj, rig.trailer);
            const markersNode = trailerBody.getObjectByName?.(`TwistlockMarkers_${rig.rigId}`);
            if (markersNode) suspRig?.bindTwistlockNodes?.([markersNode], { relativeToInitial: true });
            root.userData.suspensionRigs[rig.rigId] = suspRig;
          }
          if (adapterObj && tf.adapterLocal) { adapterObj.name = `TransportAdapter_${rig.rigId}`; adapterObj.position.set(...tf.adapterLocal); trailerBody.add(adapterObj); }
          if (tractorObj) {
            const tScale = tf.tractorUniformScale ?? resolveTractorUniformScale(rig.tractor);
            tractorObj.scale.setScalar(tScale);
            tractorObj.position.set(...tf.tractorLocal); tractorBody.add(tractorObj);
            if (trailerObj && !tf.couplingCheck?.isPpuCoupling && !tf.couplingCheck?.isRoro3Piece) {
              rigGroup.updateMatrixWorld(true);
              const audit = auditTractorTrailerMeshPenetration(THREE, { tractorObj, trailerObj, maxAllowedOverlapM: 0.005, rigYawRad: tf.rigYawRad });
              if (audit.hasCollision && audit.recommendedSlideM > 0 && audit.recommendedSlideM <= 1.05) tractorObj.position.z += audit.recommendedSlideM;
              rigGroup.updateMatrixWorld(true);
              enforceTractorRearUnderClearance(THREE, tractorObj, trailerObj, 0.018);
              const susp = root.userData.suspensionRigs?.[rig.rigId];
              if (susp?.setFrontClearanceCap) {
                susp.applyPose(0, 0, 0); rigGroup.updateMatrixWorld(true);
                let minGapM = Infinity;
                const tcRears = [];
                tractorObj.traverse((o) => { if (o.isMesh && o.visible && o.geometry && /low_r|fw_mid/i.test(o.name || '')) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tcRears.push(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
                trailerObj.traverse((o) => {
                  if (!o.isMesh || !o.visible || !o.geometry || o.userData?.isTwistlockHardware) return;
                  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                  const rb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
                  if (rb.min.y < 0.85) return;
                  for (const tb of tcRears) {
                    if (Math.min(rb.max.x, tb.max.x) - Math.max(rb.min.x, tb.min.x) > 0.01 && Math.min(rb.max.z, tb.max.z) - Math.max(rb.min.z, tb.min.z) > 0.01) {
                      minGapM = Math.min(minGapM, rb.min.y - tb.max.y);
                    }
                  }
                });
                if (Number.isFinite(minGapM)) susp.setFrontClearanceCap(Math.max(0, minGapM - 0.012));
                else susp.applyPose();
              }
              root.userData.penetrationAudit = root.userData.penetrationAudit || {};
              root.userData.penetrationAudit[rig.rigId] = audit;
            }
          }
          const cc = tf.couplingCheck || {};
          if (!cc.isPpuCoupling && !cc.isRoro3Piece) {
            const yDiff = Math.abs((tf.kpInRig[1] || 1.18) - (tf.anchorWorldInRig[1] || 1.18));
            if (yDiff > 0.004 || (tf.swingClearance?.slideOffsetZ || 0) > 0.01) {
              const bridgeH = Math.max(0.055, yDiff + 0.045);
              const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, bridgeH, 16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.80 }));
              saddle.name = `FifthWheelCouplingPlate_${rig.rigId}`; saddle.userData.noCADEdge = true;
              saddle.position.set(tf.kpInRig[0], 0.5 * (tf.kpInRig[1] + tf.anchorWorldInRig[1]), tf.kpInRig[2]);
              tractorBody.add(saddle);
            }
          }
          if (trailerObj && tractorObj) root.userData._loadedRigCount += 1;
          root.userData.transportLoaded = root.userData._loadedRigCount >= layout.rigs.length;
          syncGroundDunnageVisibilityForTransport(scene, layout.mode);
          window?.sceneRenderer?.invalidateShadows?.();
        });
    }
  }

  twistlockVisuals?.syncFromLayout?.({ THREE, parentGroup: root, layout, state });
  onLoaded?.(layout);
  return layout;
}
