// @purpose: Dựng tổ hợp Đầu kéo + Rơ-moóc 3D chuẩn SI (+Z→+X), ẩn gù tĩnh trùng lặp & Raycast khóa gù lên bolster, tự ẩn đà kê gỗ khi bật moóc
import { resolveIsoSpecFromState } from '../core/IsoContainerCatalog.js';
import { computeTransferScenarioLayout } from '../core/TractorTrailerCoupler.js';
import { resolveTrailerCargoSeatY } from '../core/TwistlockAlignmentSolver.js';
import { COUPLED_FLEET_SUSPENSION_PROFILE } from '../core/CoupledFleetSuspensionCalibrator.js';
import { loadTransportVehicleGlb, disposeTransportObjectTree } from './TransportRigLoader.js';
import { hideStaticTrailerTwistlockMeshes } from './TrailerTwistlockPlacementHelper.js';
import { stripFrozenTipperGeometry, mountArticulatedTipperRig, applyTipperAngleInScene } from './TrailerTipperRig.js';
import { measureClearDeckEnvelope, auditTractorTrailerMeshPenetration } from './MeshPenetrationGuard.js';
import { buildTrailerSuspensionVisualRig } from './TrailerSuspensionVisualRig.js';
import { buildCoupledTractorSuspensionRig } from './SuspensionBellowsAndLeafRig.js';
import { resolveTractorUniformScale } from '../core/IsoFleetScaleNormalizer.js';
import { sealVehicleSheetMetalAndGlass } from './SolidShellSealer.js';
import { prewarmSpawnedSubtree, notifyAssetSwapTransition } from './AssetSpawnPrewarmAndSpikeGuard.js';
import { stampFleetRigBrandStencils } from './DiegeticBrandPlacementHelper.js';
export { applyTipperAngleInScene, hideStaticTrailerTwistlockMeshes };

const FLEET_GROUP_NAME = 'SafeLiftTransportFleetGroup';

let _layoutCacheKey = '';
let _layoutCache = null;
let _activeFleetRoot = null;

export function getActiveTransportFleetRoot(scene = null) {
  if (_activeFleetRoot?.parent) return _activeFleetRoot;
  const sc = scene || (typeof window !== 'undefined' ? window.sceneRenderer?.scene : null);
  const found = sc?.children?.find?.((c) => c.name === FLEET_GROUP_NAME) || null;
  if (found) _activeFleetRoot = found;
  return found;
}

function isBrowserHttp() { return typeof window !== 'undefined' && /^https?:$/i.test(window.location?.protocol || ''); }
export function syncGroundDunnageVisibilityForTransport(scene, mode = 'none') {
  if (!scene) return;
  const dunnage = scene.getObjectByName?.('Timber_Dunnage');
  if (dunnage) dunnage.visible = !(mode === 'trailer_to_ground' || mode === 'trailer_to_trailer');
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

export function getTransportDeckSupportY(x, z, state = {}, opts = {}) {
  if (!state?.transportMode || state.transportMode === 'none') return 0;
  const layout = getCachedTransferLayout(state);
  if (!layout?.rigs?.length) return 0;
  for (const rig of layout.rigs) {
    const fp = rig.transform?.deckFootprintWorld;
    if (!fp) continue;
    if (x >= fp.minX && x <= fp.maxX && z >= fp.minZ && z <= fp.maxZ) {
      const baseSeatY = resolveTrailerCargoSeatY(rig.trailer, rig.transform.deckY);
      if (opts?.includeLiveSuspension === false || (typeof window !== 'undefined' && window.SafeLiftUnifiedPhysics?.isControlling?.())) {
        return baseSeatY;
      }
      const sc = opts?.scene || (typeof window !== 'undefined' ? window.sceneRenderer?.scene : null);
      const susp = getActiveTransportFleetRoot(sc)?.userData?.suspensionRigs?.[rig.rigId];
      return susp?.getLiveSeatY ? susp.getLiveSeatY(baseSeatY) : baseSeatY;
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
  const g = new THREE.Group(); g.name = `RigPlaceholder_${rig.rigId}`;
  const tDims = rig.trailer?.dimsM || { L: 12.2, W: 2.5, H: 1.4 };
  const deck = new THREE.Mesh(new THREE.BoxGeometry(tDims.W * 0.9, 0.25, tDims.L * 0.92), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.4 }));
  deck.position.set(0, rig.transform.deckY - 0.125, 0); g.add(deck);
  return g;
}

export function clearTransportFleetGroup(scene) {
  _activeFleetRoot = null;
  if (!scene) return;
  const prev = scene.children?.find?.((c) => c.name === FLEET_GROUP_NAME) || scene.getObjectByName?.(FLEET_GROUP_NAME);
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
  const existing = getActiveTransportFleetRoot(scene);
  if (existing && existing.userData?._transportStamp === stamp && existing.userData?.transportLoaded) {
    _activeFleetRoot = existing;
    onLoaded?.(layout);
    return layout;
  }
  clearTransportFleetGroup(scene);

  const root = new THREE.Group(); root.name = FLEET_GROUP_NAME;
  root.userData._transportStamp = stamp;
  root.userData._loadedRigCount = 0;
  scene.add(root);
  _activeFleetRoot = root;

  if (layout.dropTarget && layout.mode === 'trailer_to_ground') {
    const dt = layout.dropTarget;
    root.add(buildLaneOutline(THREE, dt.x, dt.z, Math.max(6.2, Number(state?.L) || 6.058), Math.max(2.6, (Number(state?.W) || 2.438) + 0.3), 0x22c55e));
  }

  const rigJobs = [];
  for (const rig of layout.rigs) {
    const tf = rig.transform;
    const rigGroup = new THREE.Group(); rigGroup.name = `TransportRig_${rig.rigId}`; rigGroup.userData.trailerId = rig.trailer?.id || '';
    rigGroup.position.set(tf.rigPos[0], tf.rigPos[1], tf.rigPos[2]); rigGroup.rotation.y = tf.rigYawRad; root.add(rigGroup);
    const trailerBody = new THREE.Group(); trailerBody.name = `TransportTrailerBody_${rig.rigId}`;
    const tractorBody = new THREE.Group(); tractorBody.name = `TransportTractorBody_${rig.rigId}`;
    rigGroup.add(trailerBody, tractorBody); trailerBody.add(buildRigPlaceholder(THREE, rig));
    const ph = trailerBody.children[0];

    if (isBrowserHttp()) {
      const safeLoad = (url, kind, deckY) => loadTransportVehicleGlb(url, kind, deckY).catch((err) => { console.error(`❌ [TRANSPORT_RIG - LOAD_${kind.toUpperCase()}]: Không nạp được ${url}`, err); return null; });
      const loadPromise = Promise.all([safeLoad(rig.trailer?.url, 'trailer', Number(rig.trailer?.deckY) || tf.deckY), safeLoad(rig.tractor?.url, 'tractor'), rig.adapter?.url ? safeLoad(rig.adapter.url, 'tractor') : Promise.resolve(null)]);
      rigJobs.push({ rig, tf, rigGroup, trailerBody, tractorBody, ph, loadPromise });
    }
  }

  if (rigJobs.length) {
    Promise.all(rigJobs.map((j) => j.loadPromise)).then((allLoaded) => {
      if (!root.parent || root.userData._transportStamp !== stamp) {
        allLoaded.forEach(([tr, tc, ad]) => { disposeTransportObjectTree(tr); disposeTransportObjectTree(tc); disposeTransportObjectTree(ad); });
        return;
      }
      const mountSingleRig = ({ rig, tf, rigGroup, trailerBody, tractorBody, ph }, [trailerObj, tractorObj, adapterObj]) => {
        trailerBody.remove(ph); disposeTransportObjectTree(ph);
        if (trailerObj) {
          trailerObj.position.set(...tf.trailerLocal);
          trailerBody.add(trailerObj);
          rigGroup.updateMatrixWorld(true);
          hideStaticTrailerTwistlockMeshes(THREE, trailerObj, Number(rig.trailer?.deckY) || tf.deckY, rig.trailer);
          if (rig.trailer?.id === 'CONTAINER_TIPPER_40FT') {
            stripFrozenTipperGeometry(THREE, trailerObj, tf.deckY);
            root.userData.tipperRigs = root.userData.tipperRigs || {};
            root.userData.tipperRigs[rig.rigId] = mountArticulatedTipperRig(THREE, trailerObj, { deckY: tf.deckY, angleDeg: Number(state?.transportTipperAngleDeg) || 0 });
          }
          trailerObj.userData.clearDeckEnvelope = measureClearDeckEnvelope(THREE, trailerObj, { deckY: tf.deckY, trailerSpec: rig.trailer });
          const nominalWeightT = Math.max(1.0, Number(state?.weight) || 24);
          root.userData.suspensionRigs = root.userData.suspensionRigs || {};
          const suspRig = buildTrailerSuspensionVisualRig(THREE, trailerObj, {
            slotId: rig.rigId, initialLoadT: rig.role === 'source' ? nominalWeightT : 0, referenceLoadT: nominalWeightT, datum: 'relative',
            ...COUPLED_FLEET_SUSPENSION_PROFILE, trailerSpec: rig.trailer, deckY: tf.deckY, rigYawRad: tf.rigYawRad,
            baseSupportY: resolveTrailerCargoSeatY(rig.trailer, tf.deckY), deckFootprintWorld: tf.deckFootprintWorld,
            bolsterCenterWorld: [tf.rigPos[0], tf.rigPos[2]], trailerLengthM: rig.trailer?.dimsM?.L || 12.2, trailerWidthM: rig.trailer?.dimsM?.W || 2.438
          });
          twistlockVisuals?.resnapToLoadedTrailer?.({ THREE, parentGroup: root, layout, state, rigId: rig.rigId, trailerObj });
          root.userData.suspensionRigs[rig.rigId] = suspRig;
        }
        if (adapterObj && tf.adapterLocal) { adapterObj.name = `TransportAdapter_${rig.rigId}`; adapterObj.position.set(...tf.adapterLocal); sealVehicleSheetMetalAndGlass(THREE, adapterObj); trailerBody.add(adapterObj); }
        if (tractorObj) {
          const tScale = tf.tractorUniformScale ?? resolveTractorUniformScale(rig.tractor);
          tractorObj.scale.setScalar(tScale);
          tractorObj.position.set(...tf.tractorLocal); tractorBody.add(tractorObj);
          const fwWorldY = Number(tf.anchorWorldInRig?.[1]) || 1.18;
          const rearDiaCap = (!tf.couplingCheck?.isPpuCoupling && !tf.couplingCheck?.isRoro3Piece && fwWorldY < 1.10) ? Math.max(0.88, fwWorldY - 0.025) : Infinity;
          const tractorSusp = buildCoupledTractorSuspensionRig(THREE, tractorObj, { tractorSpec: rig.tractor, uniformScale: tScale, rearMaxWorldDiaCapM: rearDiaCap });
          root.userData.tractorSuspensionRigs = root.userData.tractorSuspensionRigs || {};
          root.userData.tractorSuspensionRigs[rig.rigId] = tractorSusp;
          root.userData.suspensionRigs?.[rig.rigId]?.bindCoupledTractorRig?.(tractorSusp);
          if (trailerObj && !tf.couplingCheck?.isPpuCoupling && !tf.couplingCheck?.isRoro3Piece) {
            rigGroup.updateMatrixWorld(true);
            const audit = auditTractorTrailerMeshPenetration(THREE, { tractorObj, trailerObj, maxAllowedOverlapM: 0.005, rigYawRad: tf.rigYawRad, cacheKey: `${rig.tractor?.id || ''}|${rig.trailer?.id || ''}|${(tf.swingClearance?.slideOffsetZ || 0).toFixed(3)}` });
            const susp = root.userData.suspensionRigs?.[rig.rigId];
            if (susp?.setFrontClearanceCap) {
              const kpZ = Number(rig.trailer?.kp?.[2]) || 5.0;
              const lgZ = Number.isFinite(rig.trailer?.landingGearFrontZ) ? rig.trailer.landingGearFrontZ : (kpZ - 1.8);
              const rubGapM = Number.isFinite(tf.couplingCheck?.deckRubClearanceM) ? tf.couplingCheck.deckRubClearanceM : 0.015;
              susp.setFrontClearanceCap(Math.min(0.012, Math.max(0, rubGapM - 0.002)), Math.max(1.2, lgZ + 0.05));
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
            const tcSusp = root.userData.tractorSuspensionRigs?.[rig.rigId];
            if (tcSusp?.sprungGroup?.attach) { rigGroup.updateMatrixWorld(true); tcSusp.sprungGroup.attach(saddle); }
          }
        }
        if (trailerObj && tractorObj) root.userData._loadedRigCount += 1;
        stampFleetRigBrandStencils(THREE, { tractorObj, trailerObj, rig });
      };
      for (let i = 0; i < rigJobs.length; i++) mountSingleRig(rigJobs[i], allLoaded[i]);
      root.userData.transportLoaded = root.userData._loadedRigCount >= layout.rigs.length;
      syncGroundDunnageVisibilityForTransport(scene, layout.mode);
      const sr = typeof window !== 'undefined' ? window.sceneRenderer : null;
      prewarmSpawnedSubtree(root, { renderer: sr?.renderer, camera: sr?.camera, scene, skipCompile: true });
      notifyAssetSwapTransition(2); sr?.requestWakeRender?.(2);
    });
  }

  twistlockVisuals?.syncFromLayout?.({ THREE, parentGroup: root, layout, state });
  onLoaded?.(layout);
  return layout;
}
