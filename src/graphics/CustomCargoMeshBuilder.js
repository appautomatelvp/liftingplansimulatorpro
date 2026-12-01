// @purpose: Dựng nhóm lưới Three.js sắc nét chuẩn PBR (có castShadow, underside shading, padeye 3D) từ bản vẽ JSON của CustomCargoSchema
import { computeCustomCargoMassAndCoG, validateCustomCargoDef } from '../core/CustomCargoSchema.js';
import { applyBalancedIndustrialFinish } from './pbr/StudioFinishUpgrader.js';
import { buildCadSolidGroup } from './CadViewportBuilder.js';

function resolveBlockMaterial(THREE, block, pbrFactory) {
  if (pbrFactory) {
    if (block.material === 'timber' && pbrFactory.createTimberWoodMaterial) {
      return pbrFactory.createTimberWoodMaterial(block.color || '#8b5a2b');
    }
    if (block.material === 'concrete' && pbrFactory.createQuayConcreteMaterial) {
      return pbrFactory.createQuayConcreteMaterial();
    }
    if (block.material === 'painted_steel' && pbrFactory.createPaintedSteelBeamMaterial) {
      return pbrFactory.createPaintedSteelBeamMaterial(block.color || '#0369a1');
    }
  }
  const isStainless = block.material === 'stainless_steel';
  const mat = new THREE.MeshPhysicalMaterial({
    color: block.color || (isStainless ? '#cbd5e1' : '#0369a1'),
    metalness: isStainless ? 0.88 : (block.material === 'concrete' ? 0.06 : 0.42),
    roughness: isStainless ? 0.24 : (block.material === 'concrete' ? 0.88 : 0.44),
    clearcoat: isStainless ? 0.35 : 0.14,
    clearcoatRoughness: isStainless ? 0.2 : 0.45
  });
  return applyBalancedIndustrialFinish(mat, isStainless ? 'forged_hardware' : 'painted_steel');
}

function buildPrimitiveObject(THREE, b, mat) {
  const grp = new THREE.Group();
  grp.name = `CustomBlock_${b.id}`;

  const addMesh = (geo, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    grp.add(m);
    return m;
  };

  if (b.kind === 'cylinder') {
    const r = Math.min(b.sy, b.sz) * 0.5;
    addMesh(new THREE.CylinderGeometry(r, r, b.sx, 32), 0, 0, 0, 0, 0, Math.PI / 2);
  } else if (b.kind === 'frustum') {
    const rTop = Math.min(b.sx, b.sz) * 0.30;
    const rBot = Math.min(b.sx, b.sz) * 0.50;
    addMesh(new THREE.CylinderGeometry(rTop, rBot, b.sy, 28));
  } else if (b.kind === 'ibeam') {
    const tf = Math.max(0.06, b.sy * 0.14);
    const tw = Math.max(0.06, b.sz * 0.16);
    addMesh(new THREE.BoxGeometry(b.sx, tf, b.sz), 0, (b.sy - tf) * 0.5, 0);
    addMesh(new THREE.BoxGeometry(b.sx, tf, b.sz), 0, -(b.sy - tf) * 0.5, 0);
    addMesh(new THREE.BoxGeometry(b.sx, Math.max(0.05, b.sy - tf * 2), tw), 0, 0, 0);
  } else if (b.kind === 'skid') {
    const railW = Math.max(0.14, b.sz * 0.14);
    const halfZ = Math.max(0.1, (b.sz - railW) * 0.5);
    addMesh(new THREE.BoxGeometry(b.sx, b.sy, railW), 0, 0, -halfZ);
    addMesh(new THREE.BoxGeometry(b.sx, b.sy, railW), 0, 0, halfZ);
    const crossCount = Math.max(2, Math.min(5, Math.round(b.sx / 1.6)));
    for (let i = 0; i < crossCount; i++) {
      const cx = crossCount === 1 ? 0 : (-0.5 + i / (crossCount - 1)) * (b.sx - 0.3);
      addMesh(new THREE.BoxGeometry(0.18, b.sy * 0.82, b.sz * 0.96), cx, 0, 0);
    }
  } else {
    addMesh(new THREE.BoxGeometry(b.sx, b.sy, b.sz));
  }

  return grp;
}

function buildPadeyeVisual(THREE, lugMat) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.16), lugMat);
  base.castShadow = true;
  const ear = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 12, 24), lugMat);
  ear.position.y = 0.09;
  ear.castShadow = true;
  g.add(base, ear);
  return g;
}

/**
 * Builds a complete, centered Three.js Group and normalized lug coordinates
 * ready to drop directly into SafeLift3D's cargoRootGroup & XPBD physics solver.
 */
export function buildCustomCargoGroup(THREE, rawDef, pbrFactory = null) {
  if (rawDef && (rawDef.schemaVersion === 2 || (Array.isArray(rawDef.blocks) && rawDef.blocks[0]?.dims))) {
    return buildCadSolidGroup(THREE, rawDef, { pbrFactory, centered: true, showEdges: false });
  }
  const def = validateCustomCargoDef(rawDef);
  const stats = computeCustomCargoMassAndCoG(def);
  const root = new THREE.Group();
  root.name = 'CustomComposedCargo';

  for (const b of def.blocks) {
    const mat = resolveBlockMaterial(THREE, b, pbrFactory);
    const obj = buildPrimitiveObject(THREE, b, mat);
    obj.position.set(b.x - stats.centerX, b.y - stats.centerY, b.z - stats.centerZ);
    obj.rotation.y = (b.rotYDeg * Math.PI) / 180;
    root.add(obj);
  }

  const lugMat = pbrFactory?.createPaintedSteelBeamMaterial
    ? pbrFactory.createPaintedSteelBeamMaterial('#f5c518')
    : new THREE.MeshStandardMaterial({ color: 0xf5c518, metalness: 0.55, roughness: 0.35 });

  const lugLocals = def.lugs.map((l) => {
    const lx = l.x - stats.centerX;
    const ly = l.y - stats.centerY;
    const lz = l.z - stats.centerZ;
    const padeye = buildPadeyeVisual(THREE, lugMat);
    padeye.position.set(lx, ly, lz);
    padeye.name = `CustomPadeye_${l.id}`;
    padeye.userData.noLugWeld = true;
    root.add(padeye);
    return { id: l.id, x: lx, y: ly + 0.09, z: lz };
  });

  return { group: root, def, stats, lugLocals };
}
