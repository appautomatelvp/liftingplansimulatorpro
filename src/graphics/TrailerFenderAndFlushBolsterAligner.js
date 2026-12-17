// @purpose: Nong vòm chắn bùn ôm ngoài lốp >= 32mm (0mm cấn lốp khi nhún 0..45t) & chỉnh mặt trên dầm bolster rơ-moóc khít phẳng 0.0mm dưới đáy Container
import { dequantizeGeometryToFloat32 } from './WheelAssemblyIslandExtractor.js';
import { STANDARD_FLEET_TIRE_DIA_M } from './FleetWheelAndAxleStandardizer.js';

const FENDER_MAT_RE = /palettematerial002|fender|mudguard|wheel_arch|arch_trim/i;
const SKIP_BOLSTER_RE = /fender|mudguard|mudflap|taillight|bumper|sign_|ece_chevron|wheelchock|tire|tyre|wheel|rim|hub|axle|bogie|twistlock|landing/i;

/**
 * Expands curved fender arches in `chassisSprungGroup` radially outside the standardized tire envelope
 * (`tireR + squatAllowance + clearance >= 82mm` unloaded) so tires NEVER clip through fenders at 0..45t squat.
 */
export function conformVehicleFendersToTireEnvelope(THREE, {
  vehicleRoot,
  chassisSprungGroup,
  axles = [],
  uniformScale = 1.0,
  deckY = 1.45,
  kind = 'trailer'
} = {}) {
  if (!THREE || !vehicleRoot || !chassisSprungGroup || !axles.length) return { adjustedVerts: 0 };
  const uScale = Math.max(0.25, Number(uniformScale) || 1.0), invS = 1 / uScale;
  const maxDeckLocalY = kind === 'trailer' ? (Number(deckY) - 0.025) * invS : Infinity;
  const squatMarginLocal = (kind === 'trailer' ? 0.088 : 0.070) * invS;

  chassisSprungGroup.updateMatrixWorld(true);
  const invVeh = new THREE.Matrix4().copy(vehicleRoot.matrixWorld).invert();
  const toVeh = new THREE.Matrix4(), invMesh = new THREE.Matrix4(), v = new THREE.Vector3(), box = new THREE.Box3();
  const axleBounds = axles.map((ax) => {
    const tireDiaLocal = (ax.worldDiameterM || STANDARD_FLEET_TIRE_DIA_M) * invS;
    const tireR = tireDiaLocal * 0.5;
    return {
      centerZ: ax.centerZ,
      centerY: tireR,
      tireR,
      reqR: tireR + squatMarginLocal,
      searchR: tireR + 0.26 * invS,
      minLatX: Math.max(0.58 * invS, (ax.innerAbsX || 0.68 * invS) - 0.09 * invS),
      maxLatX: (ax.outerAbsX || 1.24 * invS) + 0.14 * invS
    };
  });

  let adjustedVerts = 0;
  chassisSprungGroup.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position || mesh.userData?.isSuspensionDetail || mesh.userData?.isTipperRig) return;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const sig = `${mesh.name || ''} ${mat?.name || ''}`;
    if (/taillight|license|sign_|ece_|gladhand|suspension/i.test(sig)) return;
    const isMudflap = /mudflap/i.test(sig);
    const isFender = FENDER_MAT_RE.test(sig);
    if (!isFender && !isMudflap && kind === 'tractor') return;

    toVeh.multiplyMatrices(invVeh, mesh.matrixWorld);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    if (mesh.geometry.boundingBox && box.copy(mesh.geometry.boundingBox).applyMatrix4(toVeh).min.y > 1.38 * invS) return;
    invMesh.copy(toVeh).invert();

    let touched = false;
    let pos = mesh.geometry.attributes.position;
    const getPos = () => {
      if (touched) return pos;
      if (mesh.userData?.isSharedTransportCache) { mesh.geometry = mesh.geometry.clone(); mesh.userData.isSharedTransportCache = false; }
      dequantizeGeometryToFloat32(THREE, mesh.geometry);
      pos = mesh.geometry.attributes.position;
      touched = true;
      return pos;
    };

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toVeh);
      const axAbs = Math.abs(v.x);
      if (v.y < 0.08 * invS || v.y > maxDeckLocalY) continue;
      for (let k = 0; k < axleBounds.length; k++) {
        const ab = axleBounds[k];
        if (axAbs < ab.minLatX || axAbs > ab.maxLatX) continue;
        const dy = v.y - ab.centerY, dz = v.z - ab.centerZ;
        if (Math.abs(dz) > ab.searchR || dy < -ab.tireR * 0.38) continue;
        if (dy < 0 && Math.abs(dz) < 0.18 * invS) continue;
        const r = Math.hypot(dy, dz);
        if (r < 0.06 * invS || r >= ab.reqR) continue;
        let newY = v.y, newZ = v.z;
        if (dy >= 0) {
          const scaleR = ab.reqR / r;
          newY = Math.min(maxDeckLocalY, ab.centerY + dy * scaleR);
          newZ = ab.centerZ + dz * scaleR;
        } else {
          // Below axle hub: push horizontally in Z only so lower tips never plunge toward Y<=0
          const reqDz = Math.sqrt(Math.max(0, ab.reqR * ab.reqR - dy * dy));
          newZ = ab.centerZ + (dz >= 0 ? reqDz : -reqDz);
        }
        if (isMudflap && dz < 0) newZ = Math.min(newZ, ab.centerZ - ab.reqR);
        const out = getPos();
        v.set(v.x, newY, newZ).applyMatrix4(invMesh);
        out.setXYZ(i, v.x, v.y, v.z);
        adjustedVerts++;
        break;
      }
    }
    if (touched) {
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
  });
  return { adjustedVerts };
}

/**
 * Raises the top bolster flanges of container-carrying trailers flush up to `targetSeatY - 0.001 m`
 * (keeping undercarriage/apron/bumper/lights 100% untouched) so the ISO container sits with 0.0mm air gap.
 */
export function alignTrailerBolsterTopFlushToCargoSeat(THREE, {
  trailerObj,
  chassisSprungGroup,
  trailerSpec = null,
  targetSeatY = null,
  axles = []
} = {}) {
  if (!THREE || !trailerObj || !chassisSprungGroup || !trailerSpec) return { adjustedVerts: 0 };
  if ((Number(trailerSpec.twCount) || 0) < 4 || trailerSpec.id === 'CONTAINER_TIPPER_40FT') return { adjustedVerts: 0 };
  const seatY = Number(targetSeatY);
  const rawDeckY = Number(trailerSpec.deckY) || 1.45;
  if (!Number.isFinite(seatY) || seatY < 0.5) return { adjustedVerts: 0 };

  const flushTopY = +(seatY - 0.001).toFixed(4);
  const apronGuardY = Number.isFinite(trailerSpec.apronUndersideY)
    ? Math.max(trailerSpec.apronUndersideY + 0.05, rawDeckY - 0.14)
    : (rawDeckY - 0.14);
  const minBandY = Math.min(apronGuardY, flushTopY - 0.14);
  const maxBandY = flushTopY + 0.06;

  chassisSprungGroup.updateMatrixWorld(true);
  const invTr = new THREE.Matrix4().copy(trailerObj.matrixWorld).invert();
  const toTr = new THREE.Matrix4(), invMesh = new THREE.Matrix4(), v = new THREE.Vector3(), box = new THREE.Box3();
  const maxZoneX = Math.max(1.24, (Number(trailerSpec.halfW) || 1.33) + 0.02);

  let adjustedVerts = 0;
  chassisSprungGroup.traverse((mesh) => {
    if (!mesh.isMesh || !mesh.visible || !mesh.geometry?.attributes?.position) return;
    if (mesh.userData?.isSuspensionDetail || mesh.userData?.isHiddenStaticTwistlock || mesh.userData?.isTwistlockHardware) return;
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const sig = `${mesh.name || ''} ${mat?.name || ''}`;
    if (SKIP_BOLSTER_RE.test(sig)) return;

    toTr.multiplyMatrices(invTr, mesh.matrixWorld);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    if (!mesh.geometry.boundingBox) return;
    box.copy(mesh.geometry.boundingBox).applyMatrix4(toTr);
    if (box.max.y < minBandY || box.min.y > maxBandY) return;
    // Preserve tall stanchions / gooseneck aprons protruding well above cargo deck
    if (box.max.y > flushTopY + 0.25 && trailerSpec.id !== 'ISO_TANK_20FT_DROPFRAME') return;

    // Measure this structural mesh's actual top surface within the bolster zone (excluding wheel fender arches)
    const isFenderArch = (px, py, pz) => Math.abs(px) > 0.72 && py < flushTopY - 0.14 && axles.some((a) => Math.abs(pz - a.centerZ) <= 0.85);
    const pos = mesh.geometry.attributes.position;
    let localTopY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toTr);
      if (Math.abs(v.x) <= maxZoneX && v.y >= minBandY && v.y <= flushTopY + 0.14 && !isFenderArch(v.x, v.y, v.z) && v.y > localTopY) {
        localTopY = v.y;
      }
    }
    if (!Number.isFinite(localTopY)) return;
    const deltaY = flushTopY - localTopY;
    if (Math.abs(deltaY) < 0.003 || Math.abs(deltaY) > 0.24) return;

    invMesh.copy(toTr).invert();
    if (mesh.userData?.isSharedTransportCache) { mesh.geometry = mesh.geometry.clone(); mesh.userData.isSharedTransportCache = false; }
    dequantizeGeometryToFloat32(THREE, mesh.geometry);
    const out = mesh.geometry.attributes.position;
    const liftFloorY = localTopY - 0.12;
    let changed = false;
    for (let i = 0; i < out.count; i++) {
      v.fromBufferAttribute(out, i).applyMatrix4(toTr);
      if (Math.abs(v.x) <= maxZoneX && v.y >= liftFloorY && v.y <= localTopY + 0.04 && !isFenderArch(v.x, v.y, v.z)) {
        const w = Math.max(0, Math.min(1, (v.y - liftFloorY) / Math.max(0.02, localTopY - liftFloorY)));
        v.y = Math.min(flushTopY, v.y + deltaY * w);
        v.applyMatrix4(invMesh);
        out.setXYZ(i, v.x, v.y, v.z);
        adjustedVerts++;
        changed = true;
      }
    }
    if (changed) {
      out.needsUpdate = true;
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
    }
  });
  return { adjustedVerts, flushTopY };
}

/**
 * Mounts flush forged-steel I-beam bolster crossbeams across full container width (2.40 m)
 * directly inside `chassisSprungGroup` at each twistlock bolster Z plane where skeleton rails sit below `targetSeatY`,
 * eliminating any air gap / daylight beneath containers on skeleton & container chassis trailers.
 */
export function mountFlushSteelBolsterCrossbeams(THREE, { chassisSprungGroup, targetSeatY, twistlockNodes = [] } = {}) {
  const seatY = Number(targetSeatY);
  if (!THREE || !chassisSprungGroup || !Number.isFinite(seatY) || seatY < 0.5) return 0;
  const old = chassisSprungGroup.getObjectByName?.('FlushSteelBolsterCrossbeams');
  if (old) {
    old.parent?.remove(old);
    old.traverse?.((o) => { if (o.isMesh) { o.geometry?.dispose?.(); o.material?.dispose?.(); } });
  }
  chassisSprungGroup.updateMatrixWorld?.(true);
  const invCh = new THREE.Matrix4().copy(chassisSprungGroup.matrixWorld).invert();
  const zPlanes = [];
  const p = new THREE.Vector3();
  for (const host of twistlockNodes) {
    const kids = host?.children?.length ? host.children : [host];
    for (const k of kids) {
      if (!k?.isObject3D) continue;
      k.updateWorldMatrix?.(true, false);
      p.setFromMatrixPosition(k.matrixWorld).applyMatrix4(invCh);
      if (!zPlanes.some((z) => Math.abs(z - p.z) < 0.25)) zPlanes.push(p.z);
    }
  }
  if (!zPlanes.length) return 0;
  const flushTopY = +(seatY - 0.001).toFixed(4);
  const beamH = 0.165;
  const grp = new THREE.Group();
  grp.name = 'FlushSteelBolsterCrossbeams';
  const mat = new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.48, metalness: 0.72 });
  const geo = new THREE.BoxGeometry(2.41, beamH, 0.23);
  for (const zc of zPlanes) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, flushTopY - beamH * 0.5, zc);
    m.castShadow = true; m.receiveShadow = true;
    m.userData.isClosedSolidPrimitive = true;
    grp.add(m);
  }
  chassisSprungGroup.add(grp);
  return zPlanes.length;
}
