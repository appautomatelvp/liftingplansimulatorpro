// @purpose: Dựng lưới Three.js PBR cho 10+ loại khối CAD & khối đùn 2D Extrude, viền chọn CAD sắc nét, quả cầu CoG, tai cẩu định hướng theo pháp tuyến và xuất file .GLB/.OBJ/.STL
import { computeCadSolidStats, normalizeCadSolidDef } from '../core/CadSolidSchema.js';
import { normalizeStructuralSpec } from '../core/StructuralContactEngine.js';
import { applyBalancedIndustrialFinish } from './pbr/StudioFinishUpgrader.js';

function createCadMaterial(THREE, block, { pbrFactory = null, xray = false } = {}) {
  const m = block.material || 'painted_steel';
  if (pbrFactory && !xray) {
    if (m === 'wood' && pbrFactory.createTimberWoodMaterial) return pbrFactory.createTimberWoodMaterial(block.color || '#8b5a2b');
    if (m === 'concrete' && pbrFactory.createQuayConcreteMaterial) return pbrFactory.createQuayConcreteMaterial();
    if (m === 'painted_steel' && pbrFactory.createPaintedSteelBeamMaterial) return pbrFactory.createPaintedSteelBeamMaterial(block.color || '#3b82f6');
  }
  const metalMap = { stainless: 0.9, aluminum: 0.82, painted_steel: 0.42, wood: 0.05, concrete: 0.05, rubber: 0.08 };
  const roughMap = { stainless: 0.22, aluminum: 0.3, painted_steel: 0.42, wood: 0.78, concrete: 0.88, rubber: 0.85 };
  const mat = new THREE.MeshPhysicalMaterial({
    color: block.color || '#3b82f6',
    metalness: metalMap[m] ?? 0.42,
    roughness: roughMap[m] ?? 0.44,
    clearcoat: m === 'stainless' ? 0.35 : 0.14,
    transparent: Boolean(xray),
    opacity: xray ? 0.38 : 1.0,
    depthWrite: !xray
  });
  return xray ? mat : applyBalancedIndustrialFinish(mat, m === 'stainless' || m === 'aluminum' ? 'forged_hardware' : 'painted_steel');
}

function buildWedgeGeometry(THREE, l, w, h) {
  const shape = new THREE.Shape();
  shape.moveTo(-l * 0.5, -h * 0.5);
  shape.lineTo(l * 0.5, -h * 0.5);
  shape.lineTo(-l * 0.5, h * 0.5);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  geo.translate(0, 0, -w * 0.5);
  return geo;
}

function buildExtrude2DGeometry(THREE, block) {
  const pts = Array.isArray(block.profile2d) && block.profile2d.length >= 3
    ? block.profile2d
    : [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 1 }];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, pts[i].y);
  shape.closePath();
  const depth = Math.max(0.08, block.depth || block.dims.h || 1.0);
  const bevel = Math.max(0, Math.min(0.2, block.bevel ?? 0.03));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0.002, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

export function buildCadBlockObject(THREE, block, opts = {}) {
  const grp = new THREE.Group();
  grp.name = `CadPart_${block.id}`;
  grp.userData.cadBlockId = block.id;
  if (block.structuralGrade && block.structuralGrade !== 'structural') {
    grp.userData.structuralPart = normalizeStructuralSpec({
      partId: block.id, labelVi: block.name, labelEn: block.name,
      grade: block.structuralGrade, breakForceT: block.breakForceT
    });
  }
  const mat = createCadMaterial(THREE, block, opts);
  const { l, w, h } = block.dims;
  const edgeMat = opts.selected
    ? new THREE.LineBasicMaterial({ color: 0xfacc15 })
    : (opts.showEdges ? new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.35 }) : null);

  const addPart = (geo, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.cadBlockId = block.id;
    grp.add(mesh);
    if (edgeMat) {
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), edgeMat);
      edges.userData.isCADEdge = true;
      edges.userData.noLugWeld = true;
      mesh.add(edges);
    }
    return mesh;
  };

  switch (block.shape) {
    case 'cylinder':
      addPart(new THREE.CylinderGeometry(Math.min(w, h) * 0.5, Math.min(w, h) * 0.5, l, 32), 0, 0, 0, 0, 0, Math.PI / 2);
      break;
    case 'pipe_hollow': {
      const rOut = Math.min(w, h) * 0.5;
      const rIn = Math.max(0.05, rOut * 0.72);
      const ring = new THREE.Shape();
      ring.absarc(0, 0, rOut, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
      ring.holes.push(hole);
      const geo = new THREE.ExtrudeGeometry(ring, { depth: l, bevelEnabled: false, curveSegments: 28 });
      geo.rotateY(Math.PI / 2);
      geo.center();
      addPart(geo);
      break;
    }
    case 'sphere': {
      const m = addPart(new THREE.SphereGeometry(0.5, 28, 20));
      m.scale.set(l, h, w);
      break;
    }
    case 'frustum':
      addPart(new THREE.CylinderGeometry(Math.min(l, w) * 0.25, Math.min(l, w) * 0.5, h, 28));
      break;
    case 'torus': {
      const rMaj = Math.max(0.15, Math.min(l, w) * 0.38);
      const rTube = Math.max(0.05, Math.min(h * 0.45, rMaj * 0.45));
      addPart(new THREE.TorusGeometry(rMaj, rTube, 16, 36), 0, 0, 0, Math.PI / 2, 0, 0);
      break;
    }
    case 'ibeam': {
      const tf = Math.max(0.05, h * 0.16);
      const tw = Math.max(0.05, w * 0.18);
      addPart(new THREE.BoxGeometry(l, tf, w), 0, (h - tf) * 0.5, 0);
      addPart(new THREE.BoxGeometry(l, tf, w), 0, -(h - tf) * 0.5, 0);
      addPart(new THREE.BoxGeometry(l, Math.max(0.04, h - tf * 2), tw), 0, 0, 0);
      break;
    }
    case 'skid': {
      const railW = Math.max(0.14, w * 0.14);
      const halfZ = Math.max(0.08, (w - railW) * 0.5);
      addPart(new THREE.BoxGeometry(l, h, railW), 0, 0, -halfZ);
      addPart(new THREE.BoxGeometry(l, h, railW), 0, 0, halfZ);
      const nCross = Math.max(2, Math.min(6, Math.round(l / 1.5)));
      for (let i = 0; i < nCross; i++) {
        const cx = (-0.5 + i / (nCross - 1)) * (l - 0.28);
        addPart(new THREE.BoxGeometry(0.16, h * 0.82, w * 0.96), cx, 0, 0);
      }
      break;
    }
    case 'wedge':
      addPart(buildWedgeGeometry(THREE, l, w, h));
      break;
    case 'extrude_2d':
      addPart(buildExtrude2DGeometry(THREE, block));
      break;
    default:
      addPart(new THREE.BoxGeometry(l, h, w));
  }

  grp.position.set(block.pos.x, block.pos.y, block.pos.z);
  grp.rotation.set(
    (block.rotDeg.x * Math.PI) / 180,
    (block.rotDeg.y * Math.PI) / 180,
    (block.rotDeg.z * Math.PI) / 180
  );
  grp.visible = block.visible !== false;
  return grp;
}

export function buildCadPadeyeMesh(THREE, padeye, { selected = false } = {}) {
  const g = new THREE.Group();
  g.name = `CadPadeye_${padeye.id}`;
  g.userData.cadPadeyeId = padeye.id;
  g.userData.noLugWeld = true;
  const mat = new THREE.MeshStandardMaterial({
    color: selected ? 0x38bdf8 : 0xf5c518, metalness: 0.55, roughness: 0.32
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.16), mat);
  const ear = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 12, 24), mat);
  ear.position.y = 0.09;
  base.castShadow = ear.castShadow = true;
  base.userData.cadPadeyeId = ear.userData.cadPadeyeId = padeye.id;
  g.add(base, ear);
  const n = new THREE.Vector3(padeye.normal?.x ?? 0, padeye.normal?.y ?? 1, padeye.normal?.z ?? 0);
  if (n.lengthSq() > 0.01) {
    n.normalize();
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  }
  return g;
}

export function buildCogIndicatorMesh(THREE) {
  const g = new THREE.Group();
  g.name = 'CadCogIndicator';
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, depthTest: false })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.02, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, depthTest: false })
  );
  ring.rotation.x = Math.PI / 2;
  g.renderOrder = 999;
  g.add(ball, ring);
  return g;
}

export function buildCadSolidGroup(THREE, rawDef, { pbrFactory = null, centered = true, selectedId = null, xray = false, showEdges = false } = {}) {
  const def = normalizeCadSolidDef(rawDef);
  const stats = computeCadSolidStats(def);
  const root = new THREE.Group();
  root.name = 'CadSolidAssembly';
  const ox = centered ? stats.center.x : 0;
  const oy = centered ? stats.center.y : 0;
  const oz = centered ? stats.center.z : 0;
  const blockObjects = new Map();

  for (const b of def.blocks) {
    if (centered && !b.visible) continue;
    const obj = buildCadBlockObject(THREE, b, { pbrFactory, selected: b.id === selectedId, xray, showEdges });
    obj.position.set(b.pos.x - ox, b.pos.y - oy, b.pos.z - oz);
    root.add(obj);
    blockObjects.set(b.id, obj);
  }

  const lugLocals = def.padeyes.map((p) => {
    const lx = p.pos.x - ox, ly = p.pos.y - oy, lz = p.pos.z - oz;
    const mesh = buildCadPadeyeMesh(THREE, p, { selected: p.id === selectedId });
    mesh.position.set(lx, ly, lz);
    root.add(mesh);
    return { id: p.id, x: lx, y: ly + 0.09, z: lz };
  });

  return { group: root, def, stats, lugLocals, blockObjects };
}

export async function exportCadAssemblyFile(THREE, rawDef, format = 'glb') {
  const { group, def } = buildCadSolidGroup(THREE, rawDef, { centered: true, showEdges: false });
  const slug = String(def.name || 'safelift3d-model').replace(/[^a-z0-9-_]+/gi, '-').toLowerCase().slice(0, 50) || 'safelift3d-model';
  if (format === 'obj') {
    const { OBJExporter } = await import('three/examples/jsm/exporters/OBJExporter.js');
    const text = new OBJExporter().parse(group);
    return { blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), filename: `${slug}.obj` };
  }
  if (format === 'stl') {
    const { STLExporter } = await import('three/examples/jsm/exporters/STLExporter.js');
    const data = new STLExporter().parse(group, { binary: true });
    return { blob: new Blob([data], { type: 'model/stl' }), filename: `${slug}.stl` };
  }
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const buf = await new Promise((resolve, reject) => {
    new GLTFExporter().parse(group, resolve, reject, { binary: true });
  });
  return { blob: new Blob([buf], { type: 'model/gltf-binary' }), filename: `${slug}.glb` };
}
