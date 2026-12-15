// @purpose: Bộ dựng khối 3D PBR tương tác nhẹ (lazy-import 0 KB lúc tải trang) cho đủ 8 Hàng Dự Án, OOG 5 chiều Flat Rack/Platform & OOG + Bạt động Open Top trong Trình xem 3D Cẩm nang
import { buildOpenTopDynamicTarpGroup } from '../sim/cargo/meshes/OpenTopDynamicTarpMesh.js';

export function measureWoodDeckTopY(THREE, root, fallbackY = 0.368) {
  if (!THREE || !root) return fallbackY;
  root.updateMatrixWorld(true);
  let maxY = -Infinity;
  const bx = new THREE.Box3();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const mn = String(Array.isArray(o.material) ? o.material[0]?.name : o.material?.name || '');
    if (/wood_deck|timber_deck|floor/i.test(`${o.name || ''} ${mn}`)) {
      bx.setFromObject(o);
      if (Number.isFinite(bx.max.y) && bx.max.y > maxY) maxY = bx.max.y;
    }
  });
  return Number.isFinite(maxY) ? +maxY.toFixed(4) : fallbackY;
}

export function buildAcademyDeckOogCrateMesh(THREE, {
  oogL = 8.5, oogW = 2.8, oogH = 2.2, offsetX = 0, offsetZ = 0, deckTopY = 0.62
} = {}) {
  const g = new THREE.Group();
  g.name = 'academyDeckOogCrate';
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.78, metalness: 0.08 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.62, metalness: 0.05 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55, metalness: 0.12 });

  // Seat OOG cargo bottom flush on exact wood_deck (0mm air gap, 0mm penetration!)
  const baseY = deckTopY;
  const bodyH = Math.max(0.3, oogH - 0.08);
  const body = new THREE.Mesh(new THREE.BoxGeometry(oogL, bodyH, oogW), crateMat);
  body.position.set(offsetX, baseY + bodyH * 0.5, offsetZ);
  g.add(body);
  g.userData.oogBottomY = +baseY.toFixed(4);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(oogL + 0.04, 0.08, oogW + 0.04), capMat);
  roof.position.set(offsetX, baseY + bodyH + 0.04, offsetZ);
  g.add(roof);

  const nStraps = Math.max(2, Math.min(6, Math.round(oogL / 2.2)));
  for (let i = 0; i < nStraps; i++) {
    const x = offsetX - oogL * 0.38 + (oogL * 0.76) * (i / Math.max(1, nStraps - 1));
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, oogH + 0.06, oogW + 0.07), strapMat);
    strap.position.set(x, baseY + oogH * 0.5, offsetZ);
    g.add(strap);
  }
  return g;
}

export function buildAcademyOpenTopCargoMesh(THREE, {
  L = 6.058, W = 2.438, H = 2.591, oogL = 4.6, oogW = 1.6, oogH = 2.9, deckTopY = 0.165, withTarp = false
} = {}) {
  const g = new THREE.Group();
  g.name = 'academyOpenTopCargo';
  const cL = Math.max(0.8, Math.min(L - 0.4, oogL));
  const cW = Math.max(0.6, Math.min(W - 0.36, oogW));
  const cH = Math.max(0.5, oogH);
  const dunnH = 0.10;
  const crate = buildAcademyDeckOogCrateMesh(THREE, { oogL: cL, oogW: cW, oogH: cH, deckTopY });
  g.add(crate);

  const cargoTopY = deckTopY + dunnH + cH;
  const overHeight = cargoTopY > (H - 0.06);
  if (withTarp && overHeight) {
    const dynTarp = buildOpenTopDynamicTarpGroup(THREE, {
      L, W, H, cargoL: cL, cargoW: cW, cargoTopY: cargoTopY - H * 0.5, marginM: 0.045
    });
    dynTarp.position.y = H * 0.5;
    g.add(dynTarp);
  }
  return g;
}

export function buildAcademyProjectCargoMesh(THREE, cargoId, { L = 5.0, W = 2.8, H = 2.8 } = {}) {
  const g = new THREE.Group();
  g.name = `AcademyProject_${cargoId}`;
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const steelMid = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.6 });
  const steelLight = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.72 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.3 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.25 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 });

  if (cargoId === 'transformer') {
    const skidH = H * 0.12;
    const skid = new THREE.Mesh(new THREE.BoxGeometry(L, skidH, W), yellow);
    skid.position.y = skidH * 0.5;
    const tankH = H * 0.58;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(L * 0.62, tankH, W * 0.66), steelMid);
    tank.position.set(L * 0.06, skidH + tankH * 0.5, 0);
    g.add(skid, tank);
    [-1, 1].forEach((sz) => {
      const rad = new THREE.Mesh(new THREE.BoxGeometry(L * 0.48, tankH * 0.76, W * 0.14), steelDark);
      rad.position.set(L * 0.06, skidH + tankH * 0.48, sz * (W * 0.4));
      g.add(rad);
    });
    const consR = Math.min(W, H) * 0.13;
    const cons = new THREE.Mesh(new THREE.CylinderGeometry(consR, consR, L * 0.52, 20), steelLight);
    cons.rotation.z = Math.PI / 2;
    cons.position.set(L * 0.06, skidH + tankH + consR * 1.15, 0);
    g.add(cons);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.35, metalness: 0.15 });
    [-0.18, 0.06, 0.30].forEach((xf) => {
      const bH = H * 0.28;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, bH, 14), bushMat);
      b.position.set(L * xf, skidH + tankH + bH * 0.5, W * 0.18);
      g.add(b);
    });
    return g;
  }

  if (cargoId === 'vessel' || cargoId === 'pipe') {
    const r = Math.min(W, H) * (cargoId === 'pipe' ? 0.40 : 0.42);
    const cradleH = Math.max(0.2, H - r * 2);
    const cy = cradleH + r;
    const cylLen = cargoId === 'pipe' ? L : Math.max(1.2, L - r * 1.6);
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, cylLen, 32),
      cargoId === 'pipe' ? steelMid : steelLight
    );
    shell.rotation.z = Math.PI / 2;
    shell.position.y = cy;
    g.add(shell);
    if (cargoId === 'vessel') {
      [-1, 1].forEach((sx) => {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), steelLight);
        cap.scale.set(0.62, 1, 1);
        cap.position.set(sx * cylLen * 0.5, cy, 0);
        g.add(cap);
      });
      [-0.26, 0, 0.26].forEach((xf, idx) => {
        const nr = idx === 1 ? r * 0.22 : r * 0.14;
        const noz = new THREE.Mesh(new THREE.CylinderGeometry(nr, nr, 0.34, 16), steelDark);
        noz.position.set(xf * cylLen, cy + r + 0.15, 0);
        g.add(noz);
      });
    }
    [-0.3, 0.3].forEach((xf) => {
      const sad = new THREE.Mesh(new THREE.BoxGeometry(0.28, cradleH + r * 0.45, W * 0.88), orange);
      sad.position.set(xf * L, (cradleH + r * 0.45) * 0.5, 0);
      g.add(sad);
    });
    return g;
  }

  if (cargoId === 'wind_nacelle') {
    const white = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.2 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.3 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(L * 0.72, H * 0.72, W * 0.86), white);
    body.position.set(-L * 0.08, H * 0.42, 0);
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(L * 0.34, H * 0.22, W * 0.72), blue);
    cooler.position.set(-L * 0.22, H * 0.88, 0);
    const hub = new THREE.Mesh(new THREE.ConeGeometry(Math.min(W, H) * 0.38, L * 0.30, 24), white);
    hub.rotation.z = -Math.PI / 2;
    hub.position.set(L * 0.40, H * 0.44, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(L * 0.66, H * 0.12, W * 0.76), steelDark);
    base.position.set(-L * 0.08, H * 0.06, 0);
    g.add(base, body, cooler, hub);
    return g;
  }

  if (cargoId === 'excavator') {
    [-1, 1].forEach((sz) => {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(L * 0.62, H * 0.24, W * 0.24), steelDark);
      tr.position.set(-L * 0.08, H * 0.12, sz * W * 0.36);
      g.add(tr);
    });
    const house = new THREE.Mesh(new THREE.BoxGeometry(L * 0.50, H * 0.34, W * 0.82), yellow);
    house.position.set(-L * 0.14, H * 0.43, 0);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(L * 0.24, H * 0.38, W * 0.34), glass);
    cab.position.set(-L * 0.02, H * 0.76, W * 0.20);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(L * 0.56, H * 0.15, W * 0.16), yellow);
    boom.rotation.z = 0.34;
    boom.position.set(L * 0.20, H * 0.66, -W * 0.06);
    const bucket = new THREE.Mesh(new THREE.BoxGeometry(L * 0.18, H * 0.24, W * 0.32), steelDark);
    bucket.position.set(L * 0.45, H * 0.32, -W * 0.06);
    g.add(house, cab, boom, bucket);
    return g;
  }

  if (cargoId === 'boat') {
    const navy = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.35, metalness: 0.25 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.15 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(L * 0.84, H * 0.44, W * 0.92), navy);
    hull.position.set(-L * 0.05, H * 0.24, 0);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(W * 0.48, L * 0.24, 4), navy);
    bow.rotation.set(0, Math.PI / 4, -Math.PI / 2);
    bow.position.set(L * 0.46, H * 0.26, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(L * 0.34, H * 0.42, W * 0.66), white);
    cabin.position.set(-L * 0.06, H * 0.66, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, H * 0.28, 10), steelLight);
    mast.position.set(-L * 0.06, H * 0.96, 0);
    g.add(hull, bow, cabin, mast);
    return g;
  }

  if (cargoId === 'car') {
    const busPaint = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.35 });
    const wheelR = Math.min(0.52, H * 0.19);
    const bodyH = H - wheelR * 1.15;
    const body = new THREE.Mesh(new THREE.BoxGeometry(L, bodyH, W), busPaint);
    body.position.y = wheelR * 0.9 + bodyH * 0.5;
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(L * 0.94, bodyH * 0.42, W + 0.03), glass);
    winBand.position.y = wheelR * 0.9 + bodyH * 0.66;
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(L * 0.38, 0.18, W * 0.62), steelLight);
    hvac.position.y = H + 0.05;
    g.add(body, winBand, hvac);
    [-0.31, 0.31].forEach((xf) => [-1, 1].forEach((sz) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.28, 20), glass);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(xf * L, wheelR, sz * (W * 0.48));
      g.add(wh);
    }));
    return g;
  }

  // Default: Heavy Lift / OOG Crate
  const wood = new THREE.MeshStandardMaterial({ color: 0xb47b44, roughness: 0.78, metalness: 0.08 });
  const skid = new THREE.Mesh(new THREE.BoxGeometry(L, H * 0.10, W), steelDark);
  skid.position.y = H * 0.05;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(L * 0.96, H * 0.88, W * 0.96), wood);
  crate.position.y = H * 0.10 + H * 0.44;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(L, H * 0.06, W), yellow);
  frame.position.y = H * 0.97;
  g.add(skid, crate, frame);
  return g;
}
