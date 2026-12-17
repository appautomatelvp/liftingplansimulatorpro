// @purpose: Dựng đà gỗ kê + đai chằng cam lashing khít 0.0mm trên mặt sàn & rãnh sườn Flat Rack / Platform (0 lơ lửng)
function markLocalProcedural(grp) {
  grp.traverse((o) => { o.userData.isLocalProcedural = true; });
  return grp;
}

export function measureExactFlatRackDeckTopY(THREE, root, fallbackY = 0.648) {
  if (!THREE || !root) return fallbackY;
  root.updateMatrixWorld(true);
  const rootWorldPos = new THREE.Vector3();
  root.getWorldPosition(rootWorldPos);
  const bx = new THREE.Box3();
  let woodMaxY = -Infinity;
  let frameDeckMaxY = -Infinity;

  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mn = String(Array.isArray(o.material) ? o.material[0]?.name : o.material?.name || '');
    const id = `${o.name || ''} ${mn}`;
    bx.setFromObject(o);
    const localMaxY = bx.max.y - rootWorldPos.y;
    const spanX = bx.max.x - bx.min.x;
    if (!Number.isFinite(localMaxY) || localMaxY < 0.15 || localMaxY > 1.05) return;
    if (/wood_deck|timber_deck|floor|plank/i.test(id) && localMaxY > woodMaxY) woodMaxY = localMaxY;
    else if (/base_frame|deck|bed|bolster/i.test(id) && spanX > 2.5 && localMaxY > frameDeckMaxY) frameDeckMaxY = localMaxY;
  });

  const resolved = Number.isFinite(woodMaxY) ? woodMaxY : frameDeckMaxY;
  return Number.isFinite(resolved) ? +resolved.toFixed(4) : fallbackY;
}

function addAngledStrapSegment(THREE, parent, mat, pA, pB, width = 0.068, thick = 0.018) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  if (len < 0.02) return;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, len, thick), mat);
  mesh.position.copy(pA).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
}

export function buildDeckOogDunnageAndLashingGroup(THREE, {
  deckLenM = 12.192,
  deckWidthM = 2.438,
  deckTopY = 0.648,
  oogL = 8.5,
  oogW = 2.2,
  oogH = 2.2,
  offsetX = 0,
  offsetZ = 0,
  crateColor = 0xb47b44,
  withCap = true
} = {}) {
  const g = new THREE.Group();
  g.name = 'academyDeckOogCrate';

  const dunnageH = 0.11;
  const dunnageLenZ = Math.min(Math.max(deckWidthM - 0.08, 1.9), Math.max(oogW * 0.94, Math.min(deckWidthM - 0.08, 2.28)));
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88, metalness: 0.04 });
  const crateMat = new THREE.MeshStandardMaterial({ color: crateColor, roughness: 0.76, metalness: 0.08 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.60, metalness: 0.05 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.52, metalness: 0.12 });
  const ratchetMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.36, metalness: 0.78 });
  const railAnchorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.72 });

  const safeSpan = Math.max(1.2, Math.min(deckLenM - 1.1, oogL * 0.84));
  const nSkids = Math.max(3, Math.min(6, Math.round(oogL / 2.1)));
  for (let i = 0; i < nSkids; i++) {
    const t = nSkids > 1 ? i / (nSkids - 1) - 0.5 : 0;
    const x = offsetX + t * safeSpan;
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.16, dunnageH, dunnageLenZ), timberMat);
    skid.position.set(x, deckTopY + dunnageH * 0.5, offsetZ);
    skid.castShadow = true;
    skid.receiveShadow = true;
    g.add(skid);
  }

  const crateBottomY = deckTopY + dunnageH;
  const capH = withCap ? 0.08 : 0;
  const bodyH = Math.max(0.28, oogH - capH);
  const body = new THREE.Mesh(new THREE.BoxGeometry(oogL, bodyH, oogW), crateMat);
  body.position.set(offsetX, crateBottomY + bodyH * 0.5, offsetZ);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  if (withCap) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(oogL + 0.04, capH, oogW + 0.04), capMat);
    roof.position.set(offsetX, crateBottomY + bodyH + capH * 0.5, offsetZ);
    roof.castShadow = true;
    g.add(roof);
  }

  const crateTopY = crateBottomY + bodyH + capH;
  const railZ = deckWidthM * 0.5 - 0.035;
  const railAnchorY = deckTopY - 0.042;
  const nLash = Math.max(3, Math.min(6, Math.round(oogL / 2.2)));
  const maxLashX = Math.max(0.8, deckLenM * 0.5 - 0.55);

  for (let i = 0; i < nLash; i++) {
    const t = nLash > 1 ? i / (nLash - 1) - 0.5 : 0;
    const rawX = offsetX + t * oogL * 0.80;
    const anchorX = Math.max(-maxLashX, Math.min(maxLashX, rawX));

    const topStrap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.022, oogW + 0.055), strapMat);
    topStrap.position.set(anchorX, crateTopY + 0.011, offsetZ);
    topStrap.castShadow = true;
    g.add(topStrap);

    for (const sz of [-1, 1]) {
      const topShoulder = new THREE.Vector3(anchorX, crateTopY + 0.008, offsetZ + sz * (oogW * 0.5 + 0.018));
      const railPocket = new THREE.Vector3(anchorX, railAnchorY, sz * railZ);
      const pocketMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.055), railAnchorMat);
      pocketMesh.position.copy(railPocket);
      g.add(pocketMesh);

      addAngledStrapSegment(THREE, g, strapMat, topShoulder, railPocket, 0.068, 0.018);

      const ratchet = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.045), ratchetMat);
      ratchet.position.lerpVectors(topShoulder, railPocket, 0.72);
      g.add(ratchet);
    }
  }

  g.userData.oogBottomY = +deckTopY.toFixed(4);
  g.userData.crateBottomY = +crateBottomY.toFixed(4);
  return markLocalProcedural(g);
}
