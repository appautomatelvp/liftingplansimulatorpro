// @purpose: Tự động nhận diện & gắn thẻ độ bền kết cấu (gương ô tô, sứ máy biến áp, cổ ống bồn áp lực, lan can tàu, khối CAD tự vẽ) cho từng mesh con trên kiện hàng 3D
import * as THREE from 'three';
import { normalizeStructuralSpec } from '../core/StructuralContactEngine.js';

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function stampPart(obj, specRaw) {
  const spec = normalizeStructuralSpec(specRaw);
  obj.userData = obj.userData || {};
  obj.userData.structuralPart = spec;
  if (!obj.userData.origTransform) {
    obj.userData.origTransform = {
      pos: obj.position.clone(),
      quat: obj.quaternion.clone(),
      scale: obj.scale.clone()
    };
  }
  obj.userData.structuralBroken = false;
  obj.userData.structuralCrushed = 0;
  return spec;
}

function classifyBuiltInMesh(mesh, cargoType, dims, localCenter, localSize, idx) {
  const L = Math.max(0.5, dims?.L || 4);
  const W = Math.max(0.5, dims?.W || 2);
  const H = Math.max(0.5, dims?.H || 2);
  const vol = localSize.x * localSize.y * localSize.z;
  const name = String(mesh.name || '').toLowerCase();

  if (cargoType === 'car') {
    // Protruding side mirrors (exact boxes at z ≈ ±W*0.45, small volume)
    const isMirror = /mirror/.test(name) || (Math.abs(localCenter.z) >= W * 0.36 && localSize.x < 0.35 && localSize.y < 0.35 && localSize.z < 0.35 && localCenter.y > -H * 0.1);
    if (isMirror) {
      const side = localCenter.z >= 0 ? 'L' : 'R';
      return {
        partId: `car_mirror_${side}_${idx}`,
        labelVi: side === 'L' ? 'Gương chiếu hậu trái' : 'Gương chiếu hậu phải',
        labelEn: side === 'L' ? 'Left Side Mirror' : 'Right Side Mirror',
        grade: 'fragile', breakForceT: 0.08, mode: 'detach', massKg: 2.5
      };
    }
    const isRoofRail = localCenter.y > H * 0.25 && localSize.y < 0.22 && localSize.z < 0.22 && localSize.x > L * 0.25;
    if (isRoofRail) {
      return {
        partId: `car_roofrail_${idx}`,
        labelVi: 'Thanh giá nóc ô tô', labelEn: 'Car Roof Rail',
        grade: 'fragile', breakForceT: 0.22, mode: 'detach', massKg: 6
      };
    }
    const isCabRoof = localCenter.y > H * 0.14 && vol > 0.15 && localSize.y < H * 0.55;
    if (isCabRoof) {
      return {
        partId: `car_cabin_${idx}`,
        labelVi: 'Nóc / Kính cabin ô tô', labelEn: 'Vehicle Cabin Roof / Glass',
        grade: 'thin_shell', breakForceT: 0.75, mode: 'crush', massKg: 45
      };
    }
    return null;
  }

  if (cargoType === 'transformer') {
    const isBushing = /bushing|insulator/.test(name) || (localCenter.y > H * 0.22 && Math.max(localSize.x, localSize.z) < 0.45 && localSize.y > 0.25);
    if (isBushing) {
      return {
        partId: `tx_bushing_${idx}`,
        labelVi: 'Trụ sứ cách điện cao áp', labelEn: 'HV Ceramic Bushing',
        grade: 'fragile', breakForceT: 0.25, mode: 'detach', massKg: 18
      };
    }
    const isRadiator = /radiator|fin/.test(name) || (Math.abs(localCenter.z) > W * 0.30 && localSize.z < W * 0.35 && localSize.y > H * 0.25);
    if (isRadiator) {
      return {
        partId: `tx_radiator_${idx}`,
        labelVi: 'Cánh tản nhiệt máy biến áp', labelEn: 'Transformer Radiator Fin',
        grade: 'thin_shell', breakForceT: 0.95, mode: 'crush', massKg: 110
      };
    }
    return null;
  }

  if (cargoType === 'vessel') {
    const isNozzle = /nozzle|valve|manway/.test(name) || (localCenter.y > H * 0.24 && Math.max(localSize.x, localSize.z) < 0.65 && vol < 0.6);
    if (isNozzle) {
      return {
        partId: `vessel_nozzle_${idx}`,
        labelVi: 'Cổ ống / Van áp lực', labelEn: 'Vessel Nozzle / Valve',
        grade: 'fragile', breakForceT: 0.40, mode: 'detach', massKg: 28
      };
    }
    return null;
  }

  if (cargoType === 'boat') {
    if (localCenter.y > H * 0.15 && vol < 1.2) {
      return {
        partId: `boat_rail_${idx}`,
        labelVi: 'Lan can / Kính lái tàu', labelEn: 'Boat Railing / Windshield',
        grade: 'fragile', breakForceT: 0.22, mode: 'detach', massKg: 12
      };
    }
  }

  if (cargoType === 'excavator') {
    if (localCenter.y > H * 0.2 && vol < 0.45) {
      return {
        partId: `exc_acc_${idx}`,
        labelVi: 'Ống xả / Phụ kiện cabin máy xúc', labelEn: 'Excavator Exhaust / Cab Trim',
        grade: 'fragile', breakForceT: 0.28, mode: 'detach', massKg: 15
      };
    }
  }

  if (cargoType === 'crate' && localSize.y > H * 0.5 && localSize.x > L * 0.5) {
    return {
      partId: `crate_wall_${idx}`,
      labelVi: 'Thành kiện gỗ xuất khẩu', labelEn: 'Export Wooden Crate Wall',
      grade: 'thin_shell', breakForceT: 1.5, mode: 'crush', massKg: 60
    };
  }
  return null;
}

function attachFusedCadFragileProxies(cargoVisual, cargoType, dims) {
  const L = Math.max(0.5, dims?.L || 4.6);
  const W = Math.max(0.5, dims?.W || 1.9);
  const H = Math.max(0.5, dims?.H || 1.45);
  const added = [];
  const makePart = (geo, color, pos, spec) => {
    const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.35 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.castShadow = true;
    mesh.name = spec.partId;
    cargoVisual.add(mesh);
    stampPart(mesh, spec);
    added.push(mesh);
  };

  if (cargoType === 'car') {
    [-1, 1].forEach((sz) => {
      const side = sz > 0 ? 'L' : 'R';
      makePart(
        new THREE.BoxGeometry(0.13, 0.09, 0.18), 0x1e293b,
        [L * 0.08, H * 0.08, sz * (W * 0.49)],
        {
          partId: `car_mirror_${side}`,
          labelVi: side === 'L' ? 'Gương chiếu hậu trái' : 'Gương chiếu hậu phải',
          labelEn: side === 'L' ? 'Left Side Mirror' : 'Right Side Mirror',
          grade: 'fragile', breakForceT: 0.08, mode: 'detach', massKg: 2.5
        }
      );
    });
  } else if (cargoType === 'transformer') {
    [-1, 0, 1].forEach((ix, k) => {
      makePart(
        new THREE.CylinderGeometry(0.08, 0.11, 0.65, 14), 0x7c2d12,
        [ix * L * 0.18, H * 0.48, 0],
        {
          partId: `tx_bushing_${k + 1}`,
          labelVi: `Trụ sứ cao áp #${k + 1}`, labelEn: `HV Ceramic Bushing #${k + 1}`,
          grade: 'fragile', breakForceT: 0.25, mode: 'detach', massKg: 18
        }
      );
    });
  } else if (cargoType === 'vessel') {
    makePart(
      new THREE.CylinderGeometry(0.16, 0.18, 0.45, 16), 0x94a3b8,
      [L * 0.2, H * 0.48, 0],
      { partId: 'vessel_nozzle_top', labelVi: 'Cổ ống / Van đỉnh bồn', labelEn: 'Top Vessel Nozzle', grade: 'fragile', breakForceT: 0.40, mode: 'detach', massKg: 28 }
    );
  }
  return added;
}

/**
 * Scans a cargo visual hierarchy and stamps `userData.structuralPart` onto every fragile
 * or crushable sub-part (preserving any explicit tags authored in Visual 3D CAD Studio).
 */
export function tagCargoStructuralParts(cargoVisual, cargoType, dims) {
  if (!cargoVisual || typeof cargoVisual.traverse !== 'function') return [];
  cargoVisual.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(cargoVisual.matrixWorld).invert();
  const tagged = [];
  let idx = 0;

  cargoVisual.traverse((obj) => {
    if (obj === cargoVisual) return;
    const ud = obj.userData || {};
    if (ud.noLugWeld || ud.isCADEdge || ud.isHitMesh || ud.dragType) return;

    // 1. Respect explicit CAD Studio structural part tag on part groups
    if (ud.structuralPart && ud.structuralPart.mode && ud.structuralPart.mode !== 'none') {
      stampPart(obj, ud.structuralPart);
      tagged.push(obj);
      return;
    }

    // 2. Auto-classify built-in procedural cargo meshes
    if (!obj.isMesh || !obj.geometry) return;
    if (obj.parent?.userData?.structuralPart) return; // already covered by parent group
    obj.geometry.computeBoundingBox();
    if (!obj.geometry.boundingBox) return;
    _box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld).applyMatrix4(invRoot);
    _box.getCenter(_center);
    _box.getSize(_size);
    const spec = classifyBuiltInMesh(obj, cargoType, dims, _center, _size, ++idx);
    if (spec) {
      stampPart(obj, spec);
      tagged.push(obj);
    }
  });

  if (!tagged.length && cargoType !== 'custom_composed') {
    tagged.push(...attachFusedCadFragileProxies(cargoVisual, cargoType, dims));
  }
  return tagged;
}

export function collectBreakableParts(cargoVisual) {
  const parts = [];
  if (!cargoVisual || typeof cargoVisual.traverse !== 'function') return parts;
  cargoVisual.traverse((obj) => {
    const sp = obj.userData?.structuralPart;
    if (sp && sp.mode && sp.mode !== 'none') parts.push(obj);
  });
  return parts;
}
