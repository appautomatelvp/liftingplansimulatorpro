// @purpose: Đồng bộ 1:1 Compound Collider đa vật thể trong CÙNG 1 thế giới Rapier3D (H-Beam 3 thanh, Flat Rack U-frame + OOG, STS/OHF/Modular/Basket, Trailer/Tractor A/B & Timber Dunnage) qua registerDynamicEntity + collectBodyContactPairs (0 chạm [LOCK-01])
import * as THREE from 'three';
import { getTransportDeckSupportY, getCachedTransferLayout } from '../graphics/TransportRigBuilder.js';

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

export function syncUniversalSolidColliders({ bridge, state, phy, scene } = {}) {
  if (!bridge?.ready || !state || !phy) return { supportY: 0, contactImpacts: [], maxCrushForceN: 0 };
  registerLiveDunnageIntoBridge(bridge, scene);
  registerTransportIndexIntoBridge(bridge);
  ensureHBeamThreeBarColliders(bridge, state);

  const L = Number(state.L) || 6.0, W = Number(state.W) || 2.4, H = Number(state.H) || 2.4;
  const cTf = bridge.bodyIds.has('cargo') ? bridge.getTransform('cargo') : null;
  const cargoBox = cTf ? measureLiveCargoWorldBox(scene, cTf) : null;
  const { supportY, supportSource } = computeSupportEnvelopeY(scene, state, cTf?.position || phy.cargoPos, cargoBox, L, W);

  const isIsoCargo = Boolean(state.isoCode || /^(iso|reefer|opentop|flatrack|platform|tank|bulk|hardtop|halfheight|openside|doubledoor)/i.test(String(state.cargoType || '')));
  const hasLockedTw = isIsoCargo && (typeof window !== 'undefined' && (window.__SAFELIFT_TWISTLOCK_INTERLOCK__?.getLockedCount?.('A') || 0) > 0)
    && state.transportMode && state.transportMode !== 'none';

  if (cTf && (cTf.linvel?.y || 0) > 2.2) {
    bridge.backend.setBodyVelocity?.('cargo', { x: cTf.linvel.x, y: 1.5, z: cTf.linvel.z });
  }
  if (cTf && cargoBox && supportY > 0.01 && !hasLockedTw && cargoBox.min.y < supportY - 0.002) {
    const lift = Math.min(0.32, (supportY - cargoBox.min.y) + 0.006);
    bridge.backend.setBodyTranslation?.('cargo', { x: cTf.position.x, y: cTf.position.y + lift, z: cTf.position.z });
    if ((cTf.linvel?.y || 0) < 0) {
      bridge.backend.setBodyVelocity?.('cargo', { x: (cTf.linvel?.x || 0) * 0.72, y: 0, z: (cTf.linvel?.z || 0) * 0.72 });
    }
  }

  const cAfter = bridge.bodyIds.has('cargo') ? bridge.getTransform('cargo') : null;
  if (cAfter && phy._v80PrevCargoPos && phy._v80PrevBridge === bridge) {
    const dx = cAfter.position.x - phy._v80PrevCargoPos.x, dy = cAfter.position.y - phy._v80PrevCargoPos.y, dz = cAfter.position.z - phy._v80PrevCargoPos.z;
    const d = Math.hypot(dx, dy, dz);
    if (d > 0.34 && d < 4.0) {
      const k = 0.34 / d;
      bridge.backend.setBodyTranslation?.('cargo', { x: phy._v80PrevCargoPos.x + dx * k, y: phy._v80PrevCargoPos.y + dy * k, z: phy._v80PrevCargoPos.z + dz * k });
    }
  }
  const cFinal = bridge.bodyIds.has('cargo') ? bridge.getTransform('cargo') : null;
  if (cFinal) { phy._v80PrevCargoPos = { x: cFinal.position.x, y: cFinal.position.y, z: cFinal.position.z }; phy._v80PrevBridge = bridge; }

  if (cFinal) {
    const cargoTopY = cFinal.position.y + H * 0.5;
    for (const bId of bridge.beamBodyIds || []) {
      if (!bridge.bodyIds.has(bId)) continue;
      const bTf = bridge.getTransform(bId), bMeta = bridge.bodyMeta.get(bId), bh = (bMeta?.dims?.h || 0.44) * 0.5;
      const inFootX = Math.abs(bTf.position.x - cFinal.position.x) < (L * 0.5 + (bMeta?.dims?.l || 2) * 0.45);
      const inFootZ = Math.abs(bTf.position.z - cFinal.position.z) < (W * 0.5 + (bMeta?.dims?.w || 0.5) * 0.45);
      if (inFootX && inFootZ && bTf.position.y - bh < cargoTopY + 0.003 && bTf.position.y > cFinal.position.y) {
        const push = Math.min(0.40, (cargoTopY + bh + 0.004) - bTf.position.y);
        bridge.backend.setBodyTranslation?.(bId, { x: bTf.position.x, y: bTf.position.y + push, z: bTf.position.z });
        if ((bTf.linvel?.y || 0) < 0) bridge.backend.setBodyVelocity?.(bId, { x: bTf.linvel.x * 0.7, y: 0, z: bTf.linvel.z * 0.7 });
      }
    }
  }

  const rawPairs = bridge.collectBodyContactPairs?.('cargo') || [];
  const contactImpacts = [];
  let maxCrushForceN = 0;
  for (let i = 0; i < rawPairs.length; i++) {
    const p = rawPairs[i], pt = p.worldPoint || cFinal?.position || { x: 0, y: 0, z: 0 };
    const nx = (cFinal?.position?.x || 0) - pt.x, ny = (cFinal?.position?.y || 0) - pt.y, nz = (cFinal?.position?.z || 0) - pt.z;
    const len = Math.hypot(nx, ny, nz) || 1, fN = Number(p.normalForceN) || 0;
    if (fN > maxCrushForceN) maxCrushForceN = fN;
    contactImpacts.push({ ...p, contactPoint: pt, contactNormal: { x: nx / len, y: ny / len, z: nz / len } });
  }
  phy._v80SupportY = supportY; phy._v80SupportSource = supportSource; phy._v80ContactImpacts = contactImpacts;
  return { supportY, supportSource, contactImpacts, maxCrushForceN };
}
