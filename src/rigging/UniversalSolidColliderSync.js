// @purpose: Đồng bộ 1:1 Compound Collider đa vật thể trong CÙNG 1 thế giới Rapier3D (H-Beam 3 thanh, Flat Rack U-frame + OOG, STS/OHF/Modular/Basket, Trailer/Tractor A/B & Timber Dunnage) qua registerDynamicEntity + collectBodyContactPairs (0 chạm [LOCK-01])
import * as THREE from 'three';
import { getTransportDeckSupportY, getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';
import { getIsoContainerContract } from './PhysicsContractLoader.js';

const _box = new THREE.Box3(), _mBox = new THREE.Box3(), _sz = new THREE.Vector3(), _ctr = new THREE.Vector3();

function measureLiveCargoWorldBox(scene, cTf) {
  const root = scene?.getObjectByName?.('Cargo_Payload_Root');
  if (!root || !root.visible) return null;
  if (cTf) {
    root.position.set(cTf.position.x, cTf.position.y, cTf.position.z);
    root.quaternion.set(cTf.quaternion.x, cTf.quaternion.y, cTf.quaternion.z, cTf.quaternion.w);
  }
  root.updateMatrixWorld(true);
  _box.makeEmpty();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry) return;
    if (/Center_of_Gravity|Tension_Force|Pad_Eye|Shackle_Hardware|MaritimeTag|decal_|Placard|dynamicTarpCanopy/i.test(o.name || '')) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.geometry.boundingBox) _box.union(_mBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  return _box.isEmpty() ? null : _box.clone();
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
        const trY = getTransportDeckSupportY(0.5 * (fp.minX + fp.maxX), 0.5 * (fp.minZ + fp.maxZ), state);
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
  const L = Math.max(2.0, meta.dims?.l || state.L || 6.0);
  const W = Math.max(1.2, meta.dims?.w || state.W || 2.4);
  const crossCols = [
    { type: 'box', hx: 0.12, hy: 0.12, hz: W * 0.5, offset: { x: -L * 0.48, y: 0, z: 0 }, friction: 0.5, restitution: 0.08 },
    { type: 'box', hx: 0.12, hy: 0.12, hz: W * 0.5, offset: { x: L * 0.48, y: 0, z: 0 }, friction: 0.5, restitution: 0.08 }
  ];
  for (const c of crossCols) { bridge.backend.addCollider('spreader_beam', c); meta.colliders.push(c); }
  meta._v80HBeamUpgraded = true;
}

function ensurePipeCradleCollider(bridge, state) {
  if (!bridge?.ready || !bridge.bodyIds.has('cargo')) return;
  const ct = String(state?.cargoType || '').toLowerCase();
  if (ct !== 'pipe' && ct !== 'steel_pipe') return;
  const meta = bridge.bodyMeta.get('cargo');
  if (!meta || meta._v81PipeCradleAdded) return;
  const L = Number(state.L || meta.dims?.l) || 11.8, W = Number(state.W || meta.dims?.w) || 2.2, H = Number(state.H || meta.dims?.h) || 2.2;
  const rad = Math.max(0.28, Math.min(W, H) * 0.39), collarR = rad * 1.07, cH = Math.max(0.16, H - rad * 2);
  const cy = -H * 0.5 + cH + rad;
  const cols = [
    { name: 'pipe_cradle_base', type: 'box', hx: L * 0.5, hy: cH * 0.5, hz: W * 0.48, offset: { x: 0, y: -H * 0.5 + cH * 0.5, z: 0 }, friction: 0.55, restitution: 0.08 },
    { name: 'pipe_flange_shell', type: 'box', hx: L * 0.5, hy: collarR, hz: collarR, offset: { x: 0, y: cy, z: 0 }, friction: 0.55, restitution: 0.08 }
  ];
  for (const col of cols) { bridge.backend.addCollider('cargo', col); meta.colliders.push(col); }
  meta._v81PipeCradleAdded = true;
}

function ensureIsoBakedBottomCollider(bridge, state) {
  if (!bridge?.ready || !bridge.bodyIds.has('cargo') || !state?.isoCode) return;
  const meta = bridge.bodyMeta.get('cargo');
  if (!meta || meta._v81IsoBottomSynced) return;
  const c = getIsoContainerContract(state.isoCode);
  const H = Number(meta.dims?.h || state.H) || 2.591, L = Number(meta.dims?.l || state.L) || 6.058, W = Number(meta.dims?.w || state.W) || 2.438;
  let minBakedY = -H * 0.5;
  for (const p of c?.colliderParts || []) {
    if (p.role === 'base_frame' || p.role === 'corner_castings') {
      const bot = p.center[1] - p.halfExtents[1];
      if (bot < minBakedY) minBakedY = bot;
    }
  }
  if (minBakedY < -H * 0.5 - 0.001) {
    const pad = { name: 'iso_baked_base_pad', type: 'box', hx: L * 0.5, hy: 0.04, hz: W * 0.5, offset: { x: 0, y: +(minBakedY + 0.04).toFixed(4), z: 0 }, friction: 0.55, restitution: 0.08 };
    bridge.backend.addCollider('cargo', pad);
    meta.colliders.push(pad);
  }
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
    const deckTopY = getTransportDeckSupportY(0.5 * (fp.minX + fp.maxX), 0.5 * (fp.minZ + fp.maxZ), state);
    if (!(deckTopY > 0.3 && deckTopY < 2.2)) continue;
    const deckCol = {
      name: 'trailer_visual_deck_guard', type: 'box',
      hx: Math.max(2.0, (fp.maxX - fp.minX) * 0.5), hy: 0.08, hz: Math.max(1.1, (fp.maxZ - fp.minZ) * 0.48),
      offset: { x: +(0.5 * (fp.minX + fp.maxX) - trTf.position.x).toFixed(4), y: +(deckTopY - 0.08 - trTf.position.y).toFixed(4), z: +(0.5 * (fp.minZ + fp.maxZ) - trTf.position.z).toFixed(4) },
      friction: 0.72, restitution: 0.06
    };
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

  const L = Number(state.L) || 6.0, W = Number(state.W) || 2.4;
  const cTf = bridge.bodyIds.has('cargo') ? bridge.getTransform('cargo') : null;
  const cargoBox = cTf ? measureLiveCargoWorldBox(scene, cTf) : null;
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
