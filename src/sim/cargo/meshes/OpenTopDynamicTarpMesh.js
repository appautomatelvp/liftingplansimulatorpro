// @purpose: Dựng lưới bạt PVC động (40×18 phân đoạn) cho Container Open Top (22U1/42U1/45U1) tự trùm mượt lên bề mặt hàng OOG nhô cao (0mm xuyên bạt)

/**
 * Pure SI height function for each vertex (x, z) of the dynamic Open Top tarpaulin.
 * Guarantees y_tarp(x, z) >= max(y_roofBow(x, z), y_cargoEnvelope(x, z) + 0.045m).
 * Local container coordinate convention: Y in [-H/2 .. +H/2], top rail at +H/2.
 */
export function computeDynamicTarpVertexY(x, z, spec = {}) {
  const L = Math.max(2.0, Number(spec.L) || 6.058);
  const W = Math.max(1.2, Number(spec.W) || 2.438);
  const H = Math.max(1.2, Number(spec.H) || 2.591);
  const halfL = L * 0.5;
  const halfW = W * 0.5;
  const topRailY = halfHOf(H);

  // Natural roof-bow crown (~3.5cm arch at center, tapering cleanly to top rail at ±W/2)
  const zn = Math.min(1, Math.abs(z) / Math.max(0.1, halfW));
  const xn = Math.min(1, Math.abs(x) / Math.max(0.1, halfL));
  const yRoofBow = topRailY + 0.036 * (1 - zn * zn) * (1 - 0.15 * xn * xn);

  const cargoTopY = Number(spec.cargoTopY);
  const marginM = Math.max(0.045, Number(spec.marginM) || 0.045);
  if (!Number.isFinite(cargoTopY) || cargoTopY <= topRailY - 0.04) {
    return yRoofBow;
  }

  const cL = Math.max(0.4, Number(spec.cargoL) || L * 0.72);
  const cW = Math.max(0.4, Number(spec.cargoW) || W * 0.80);
  const cx = Number(spec.cargoOffsetX) || 0;
  const cz = Number(spec.cargoOffsetZ) || 0;
  const cHalfL = cL * 0.5 + 0.04;
  const cHalfW = cW * 0.5 + 0.04;

  // Distance outside cargo top rectangle (0 inside footprint, >0 outside)
  const dx = Math.max(0, Math.abs(x - cx) - cHalfL);
  const dz = Math.max(0, Math.abs(z - cz) - cHalfW);

  // Available horizontal run from cargo edge to container outer rail
  const runX = Math.max(0.28, halfL - Math.abs(cx) - cHalfL + 0.08);
  const runZ = Math.max(0.18, halfW - Math.abs(cz) - cHalfW + 0.06);

  const tx = Math.min(1, dx / runX);
  const tz = Math.min(1, dz / runZ);
  const t = Math.min(1, Math.hypot(tx, tz));
  // Smooth tent falloff: 1.0 over entire cargo top, smoothly descending to 0.0 at rails
  const tentWeight = t <= 0 ? 1 : (1 - t * t * (3 - 2 * t));

  const peakY = cargoTopY + marginM;
  const yCargoDrape = yRoofBow + Math.max(0, peakY - yRoofBow) * tentWeight;
  return Math.max(yRoofBow, yCargoDrape);
}

function halfHOf(H) {
  return H * 0.5;
}

/**
 * Builds the 40×18 subdivided dynamic PVC tarpaulin + side skirts + TIR lashing cord.
 */
export function buildOpenTopDynamicTarpGroup(THREE, spec = {}) {
  const L = Math.max(2.0, Number(spec.L) || 6.058);
  const W = Math.max(1.2, Number(spec.W) || 2.438);
  const H = Math.max(1.2, Number(spec.H) || 2.591);
  const segX = 40;
  const segZ = 18;
  const overhangX = 0.035;
  const overhangZ = 0.035;
  const skirtDrop = 0.16;

  const group = new THREE.Group();
  group.name = 'openTopTarpaulin';
  group.userData.isDynamicTarp = true;

  const tarpMat = new THREE.MeshStandardMaterial({
    color: spec.tarpColorHex || 0x1e3a5f,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide
  });

  // 1. Subdivided 40×18 top draped canopy
  const topGeo = new THREE.PlaneGeometry(L + overhangX * 2, W + overhangZ * 2, segX, segZ);
  topGeo.rotateX(-Math.PI / 2);
  const pos = topGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    pos.setY(i, computeDynamicTarpVertexY(vx, vz, spec));
  }
  pos.needsUpdate = true;
  topGeo.computeVertexNormals();

  const canopy = new THREE.Mesh(topGeo, tarpMat);
  canopy.name = 'dynamicTarpCanopy';
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  // 2. Outer draped PVC side skirts & end flaps hugging top rails
  const railY = H * 0.5;
  const sideGeo = new THREE.PlaneGeometry(L + overhangX * 2, skirtDrop, segX, 1);
  [-1, 1].forEach((sideSign) => {
    const skirt = new THREE.Mesh(sideGeo.clone(), tarpMat);
    const sPos = skirt.geometry.attributes.position;
    const zEdge = sideSign * (W * 0.5 + overhangZ);
    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const isTop = sPos.getY(i) > 0;
      const edgeTopY = computeDynamicTarpVertexY(vx, zEdge, spec);
      sPos.setY(i, isTop ? edgeTopY : (railY - skirtDrop));
    }
    sPos.needsUpdate = true;
    skirt.geometry.computeVertexNormals();
    skirt.position.z = zEdge;
    skirt.castShadow = true;
    group.add(skirt);
  });

  // 3. External TIR customs cable + steel grommet accents
  const cordMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.55 });
  const cordY = railY - skirtDrop * 0.72;
  [-1, 1].forEach((sideSign) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, L + 0.04, 8), cordMat);
    cord.rotation.z = Math.PI / 2;
    cord.position.set(0, cordY, sideSign * (W * 0.5 + overhangZ + 0.006));
    group.add(cord);
  });

  group.userData.dynamicTarpSpec = { L, W, H, cargoTopY: spec.cargoTopY, segX, segZ };
  return group;
}
