// @purpose: Đồng bộ 1:1 Compound Collider đa vật thể trong CÙNG 1 thế giới Rapier3D (H-Beam 3 thanh, Flat Rack U-frame + OOG, STS/OHF/Modular/Basket, Trailer/Tractor A/B & Timber Dunnage) qua registerDynamicEntity + collectBodyContactPairs (0 chạm [LOCK-01])
import * as THREE from 'three';
import { getTransportDeckSupportY, getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';
import { getIsoContainerContract } from './PhysicsContractLoader.js';
import {
  buildHBeamCrossColliders,
  buildPipeCargoExtraColliders,
  buildTransformerExtraColliders,
  buildIsoCargoExtraColliders,
  buildTrailerDeckGuardCollider
} from '../core/ProductionColliderBuilder.js';

const _box = new THREE.Box3(), _sz = new THREE.Vector3(), _ctr = new THREE.Vector3();
const _qCargo = new THREE.Quaternion(), _mCargo = new THREE.Matrix4();
const _cargoEnvBox = { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };

function measureLiveCargoWorldBox(cTf, L, W, H) {
  if (!cTf?.position) return null;
  const q = cTf.quaternion || { x: 0, y: 0, z: 0, w: 1 };
  _qCargo.set(q.x, q.y, q.z, q.w);
  _mCargo.makeRotationFromQuaternion(_qCargo);
  const e = _mCargo.elements, hx = L * 0.5, hy = H * 0.5, hz = W * 0.5;
  const ex = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz;
  const ey = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
  const ez = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
  _cargoEnvBox.min.x = cTf.position.x - ex; _cargoEnvBox.max.x = cTf.position.x + ex;
  _cargoEnvBox.min.y = cTf.position.y - ey; _cargoEnvBox.max.y = cTf.position.y + ey;
  _cargoEnvBox.min.z = cTf.position.z - ez; _cargoEnvBox.max.z = cTf.position.z + ez;
  return _cargoEnvBox;
}

function computeSupportEnvelopeY(scene, state, cargoPos, cargoBox, L, W) {
  let maxSupportY = 0;
  let supportSource = 'floor';
  const minX = cargoBox ? cargoBox.min.x : ((cargoPos?.x || 0) - L * 0.5);
  const maxX = cargoBox ? cargoBox.max.x : ((cargoPos?.x || 0) + L * 0.5);
  const minZ = cargoBox ? cargoBox.min.z : ((cargoPos?.z || 0) - W * 0.5);
  const maxZ = cargoBox ? cargoBox.max.z : ((cargoPos?.z || 0) + W * 0.5);

  if (state?.transportMode && state.transportMode !== 'none') {
    const layout = getCachedTransferLayout(state);
    for (const rig of layout?.rigs || []) {
      const fp = rig?.transform?.deckFootprintWorld;
      if (!fp) continue;
      if (Math.min(maxX, fp.maxX + 0.25) > Math.max(minX, fp.minX - 0.25)
        && Math.min(maxZ, fp.maxZ + 0.25) > Math.max(minZ, fp.minZ - 0.25)) {
        const trY = getTransportDeckSupportY(0.5 * (fp.minX + fp.maxX), 0.5 * (fp.minZ + fp.maxZ), state, { includeLiveSuspension: false });
        if (trY > maxSupportY && trY <= 1.68) { maxSupportY = trY; supportSource = 'trailer_deck'; }
      }
    }
  }

  const dunnage = scene?.getObjectByName?.('Timber_Dunnage');
  if (dunnage?.visible) {
    dunnage.updateMatrixWorld(true);
    dunnage.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      _box.setFromObject(o);
      if (_box.isEmpty() || _box.max.y >= 0.35 || (_box.max.y - _box.min.y) < 0.07) return;
      if (Math.min(maxX, _box.max.x) > Math.max(minX, _box.min.x) + 0.01
        && Math.min(maxZ, _box.max.z) > Math.max(minZ, _box.min.z) + 0.01) {
        if (_box.max.y + 0.014 > maxSupportY) { maxSupportY = _box.max.y + 0.014; supportSource = 'timber_dunnage'; }
      }
    });
  }
  return { supportY: maxSupportY, supportSource };
}

function registerLiveDunnageIntoBridge(bridge, scene) {
  if (!bridge?.ready || !scene) return 0;
  const dunnage = scene.getObjectByName('Timber_Dunnage');
  if (!dunnage?.visible) return 0;
  const dSig = `${dunnage.children.length}|${dunnage.position.x.toFixed(2)}|${dunnage.position.z.toFixed(2)}`;
  if (bridge._dunnageSyncSig === dSig) return 0;
  dunnage.updateMatrixWorld(true);
  let idx = 0, added = 0;
  dunnage.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    const id = `dunnage_live_${idx++}`;
    if (bridge.bodyIds?.has(id)) return;
    _box.setFromObject(o);
    if (_box.isEmpty()) return;
    _box.getSize(_sz); _box.getCenter(_ctr);
    if (_sz.x < 0.05 || _sz.y < 0.03 || _sz.z < 0.05) return;
    bridge.registerDynamicEntity(
      { id, type: 'fixed', position: { x: _ctr.x, y: _ctr.y, z: _ctr.z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      [{ type: 'box', hx: _sz.x * 0.5, hy: _sz.y * 0.5, hz: _sz.z * 0.5, friction: 0.60, restitution: 0.06 }],
      { x: 0, y: 0, z: 0 }, { l: _sz.x, h: _sz.y, w: _sz.z }
    );
    added++;
  });
  bridge._dunnageSyncSig = dSig;
  return added;
}

function registerTransportIndexIntoBridge(bridge) {
  if (!bridge?.ready || !bridge.backend?.bodies) return;
  for (const id of ['trailer_A', 'trailer_B', 'tractor_A', 'tractor_B']) {
    if (bridge.backend.bodies.has(id) && !bridge.bodyIds.has(id)) {
      bridge.bodyIds.add(id);
      if (!bridge.bodyMeta.has(id)) {
        const massKg = id.startsWith('tractor_') ? 8500 : 5800;
        bridge.bodyMeta.set(id, { massKg, type: 'dynamic', dims: { l: 12.2, h: 1.45, w: 2.5 }, comLocal: { x: 0, y: 0, z: 0 }, colliders: [] });
      }
    }
  }
}

function ensureHBeamThreeBarColliders(bridge, state) {
  if (!bridge?.ready || state?.beamType !== 'frame' || !bridge.bodyIds.has('spreader_beam')) return;
  const meta = bridge.bodyMeta.get('spreader_beam');
  if (!meta || meta._v80HBeamUpgraded) return;
  const crossCols = buildHBeamCrossColliders({ L: meta.dims?.l || state.L || 6.0, W: meta.dims?.w || state.W || 2.4 });
  for (const c of crossCols) { bridge.backend.addCollider('spreader_beam', c); meta.colliders.push(c); }
  meta._v80HBeamUpgraded = true;
}

function ensurePipeCradleCollider(bridge, state) {
  if (!bridge?.ready || !bridge.bodyIds.has('cargo')) return;
  const ct = String(state?.cargoType || '').toLowerCase();
  const isPipe = ct === 'pipe' || ct === 'steel_pipe', isTx = ct === 'transformer';
  if (!isPipe && !isTx) return;
  const meta = bridge.bodyMeta.get('cargo');
  if (!meta || meta._v81PipeCradleAdded) return;
  const dims = { L: state.L || meta.dims?.l, W: state.W || meta.dims?.w, H: state.H || meta.dims?.h };
  const cols = isPipe ? buildPipeCargoExtraColliders(dims) : buildTransformerExtraColliders(dims);
  for (const col of cols) { bridge.backend.addCollider('cargo', col); meta.colliders.push(col); }
  meta._v81PipeCradleAdded = true;
}

function ensureIsoBakedBottomCollider(bridge, state) {
  if (!bridge?.ready || !bridge.bodyIds.has('cargo') || !state?.isoCode) return;
  const meta = bridge.bodyMeta.get('cargo');
  if (!meta || meta._v81IsoBottomSynced) return;
  const pads = buildIsoCargoExtraColliders({
    contract: getIsoContainerContract(state.isoCode),
    L: meta.dims?.l || state.L, W: meta.dims?.w || state.W, H: meta.dims?.h || state.H
  });
  for (const pad of pads) { bridge.backend.addCollider('cargo', pad); meta.colliders.push(pad); }
  meta._v81IsoBottomSynced = true;
}

function ensureTrailerVisualDeckCollider(bridge, state) {
  if (!bridge?.ready || !state?.transportMode || state.transportMode === 'none') return;
  const layout = getCachedTransferLayout(state);
  for (const rig of layout?.rigs || []) {
    const tid = `trailer_${rig.rigId}`;
    if (!bridge.bodyIds.has(tid)) continue;
    const meta = bridge.bodyMeta.get(tid);
    if (!meta || meta._v81VisualDeckAdded) continue;
    const fp = rig?.transform?.deckFootprintWorld;
    if (!fp) continue;
    const trTf = bridge.getTransform(tid);
    const deckTopY = getTransportDeckSupportY(0.5 * (fp.minX + fp.maxX), 0.5 * (fp.minZ + fp.maxZ), state, { includeLiveSuspension: false });
    const deckCol = buildTrailerDeckGuardCollider({ deckFootprintWorld: fp, trailerOrigin: trTf.position, deckTopY });
    if (!deckCol) continue;
    bridge.backend.addCollider(tid, deckCol);
    meta.colliders.push(deckCol);
    meta._v81VisualDeckAdded = true;
  }
}

export function syncUniversalSolidColliders({ bridge, state, phy, scene } = {}) {
  if (!bridge?.ready || !state || !phy) return { supportY: 0, contactImpacts: [], maxCrushForceN: 0 };
  registerLiveDunnageIntoBridge(bridge, scene);
  registerTransportIndexIntoBridge(bridge);
  ensureHBeamThreeBarColliders(bridge, state);
  ensurePipeCradleCollider(bridge, state);
  ensureIsoBakedBottomCollider(bridge, state);
  ensureTrailerVisualDeckCollider(bridge, state);

  const L = Number(state.L) || 6.0, W = Number(state.W) || 2.4, H = Number(state.H) || 2.591;
  const cTf = bridge.bodyIds.has('cargo') ? bridge.getTransform('cargo') : null;
  const cargoBox = cTf ? measureLiveCargoWorldBox(cTf, L, W, H) : null;
  const { supportY, supportSource } = computeSupportEnvelopeY(scene, state, cTf?.position || phy.cargoPos, cargoBox, L, W);

  const rawPairs = bridge.collectBodyContactPairs?.('cargo') || [];
  const contactImpacts = [];
  let maxCrushForceN = 0;
  for (let i = 0; i < rawPairs.length; i++) {
    const p = rawPairs[i], pt = p.worldPoint || cTf?.position || { x: 0, y: 0, z: 0 };
    const n = p.normal || { x: 0, y: 1, z: 0 };
    const fN = Number(p.normalForceN) || 0;
    if (fN > maxCrushForceN) maxCrushForceN = fN;
    contactImpacts.push({ ...p, contactPoint: pt, contactNormal: n });
  }
  phy._v80SupportY = supportY; phy._v80SupportSource = supportSource; phy._v80ContactImpacts = contactImpacts;
  return { supportY, supportSource, contactImpacts, maxCrushForceN };
}
