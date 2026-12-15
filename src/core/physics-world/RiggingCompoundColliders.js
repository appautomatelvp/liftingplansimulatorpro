// @purpose: Xây dựng Compound Colliders chuẩn hình học trong Rapier3D (thuần SI, không DOM/Three.js) cho Flat Rack chữ U (sàn + 2 vách đầu), kiện gỗ OOG độc lập và dầm Spreader/H-Beam để va chạm rắn & chồng đè thật
export const DEFAULT_STEEL_WOOD_FRICTION = 0.55;
export const DEFAULT_STEEL_RESTITUTION = 0.04;

export function rotateVecByQuatSI(v, q = { x: 0, y: 0, z: 0, w: 1 }) {
  const qx = q.x || 0, qy = q.y || 0, qz = q.z || 0, qw = q.w !== undefined ? q.w : 1;
  const ix = qw * v.x + qy * v.z - qz * v.y;
  const iy = qw * v.y + qz * v.x - qx * v.z;
  const iz = qw * v.z + qx * v.y - qy * v.x;
  const iw = -qx * v.x - qy * v.y - qz * v.z;
  return {
    x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
    y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
    z: iz * qw + iw * -qz + ix * -qy - iy * -qx
  };
}

/**
 * Builds a true U-shaped 3-part Compound Collider for an ISO Flat Rack container:
 * 1 bottom steel deck slab + 2 vertical red end bulkheads (-X and +X).
 */
export function buildFlatRackColliders({
  L = 12.192, W = 2.438, H = 2.591, deckThickness = 0.42, deckTopLocalY = null, wallThickness = 0.28,
  friction = DEFAULT_STEEL_WOOD_FRICTION, restitution = DEFAULT_STEEL_RESTITUTION
} = {}) {
  const safeL = Math.max(2.0, L), safeW = Math.max(1.2, W), safeH = Math.max(0.8, H);
  const deckH = Math.min(safeH * 0.45, Math.max(0.35, deckThickness));
  const wallT = Math.min(safeL * 0.14, Math.max(0.25, wallThickness));
  const resolvedDeckTop = Number.isFinite(deckTopLocalY) ? deckTopLocalY : (-safeH * 0.5 + deckH);
  const wallH = Math.max(0.35, safeH * 0.5 - resolvedDeckTop);
  const wallCenterY = resolvedDeckTop + wallH * 0.5;
  return [
    { name: 'flatrack_deck', type: 'box', hx: safeL * 0.5, hy: deckH * 0.5, hz: safeW * 0.5, offset: { x: 0, y: resolvedDeckTop - deckH * 0.5, z: 0 }, friction, restitution },
    { name: 'flatrack_wall_neg_x', type: 'box', hx: wallT * 0.5, hy: wallH * 0.5, hz: safeW * 0.5, offset: { x: -safeL * 0.5 + wallT * 0.5, y: wallCenterY, z: 0 }, friction, restitution },
    { name: 'flatrack_wall_pos_x', type: 'box', hx: wallT * 0.5, hy: wallH * 0.5, hz: safeW * 0.5, offset: { x: safeL * 0.5 - wallT * 0.5, y: wallCenterY, z: 0 }, friction, restitution }
  ];
}

/**
 * Builds solid geometric collider(s) matching the Spreader, Basket bar (axis Z), or H-Style Lifting Beam.
 */
export function buildSpreaderColliders({
  type = 'spreader',
  L = 6.0,
  W = 0.45,
  H = 0.45,
  axis = 'x',
  friction = 0.48,
  restitution = DEFAULT_STEEL_RESTITUTION
} = {}) {
  const isBasket = type === 'basket';
  const safeL = Math.max(1.0, L) * (isBasket ? 1.0 : 1.04);
  const minCross = isBasket ? 0.24 : 0.40;
  const safeW = Math.max(minCross, W) * (isBasket ? 1.0 : 1.04);
  const safeH = Math.max(isBasket ? 0.24 : 0.42, H);

  if (type === 'lifting_beam' || type === 'h_beam') {
    const spineHz = Math.min(0.28, Math.max(0.20, safeW * 0.24));
    const crossHx = Math.min(0.32, Math.max(0.24, safeL * 0.11));
    const endX = Math.max(0.2, safeL * 0.5 - crossHx);
    return [
      {
        name: 'hbeam_spine',
        type: 'box',
        hx: safeL * 0.5,
        hy: safeH * 0.5,
        hz: spineHz,
        offset: { x: 0, y: 0, z: 0 },
        friction,
        restitution
      },
      {
        name: 'hbeam_cross_neg_x',
        type: 'box',
        hx: crossHx,
        hy: safeH * 0.5,
        hz: safeW * 0.5,
        offset: { x: -endX, y: 0, z: 0 },
        friction,
        restitution
      },
      {
        name: 'hbeam_cross_pos_x',
        type: 'box',
        hx: crossHx,
        hy: safeH * 0.5,
        hz: safeW * 0.5,
        offset: { x: endX, y: 0, z: 0 },
        friction,
        restitution
      }
    ];
  }

  const alongZ = axis === 'z';
  return [
    {
      name: 'spreader_main_beam',
      type: 'box',
      hx: (alongZ ? safeW : safeL) * 0.5,
      hy: safeH * 0.5,
      hz: (alongZ ? safeL : safeW) * 0.5,
      offset: { x: 0, y: 0, z: 0 },
      friction,
      restitution
    }
  ];
}

/**
 * Selects compound U-frame colliders for Flat Rack or solid cuboid collider for standard cargo.
 */
export function buildCargoColliders(cargo = {}) {
  const L = Math.max(0.5, cargo.L || 6.0);
  const W = Math.max(0.4, cargo.W || 2.4);
  const H = Math.max(0.4, cargo.H || 2.4);
  const f = cargo.friction ?? DEFAULT_STEEL_WOOD_FRICTION;
  const r = cargo.restitution ?? 0.12;
  const t = String(cargo.cargoType || cargo.shape || 'box').toLowerCase();

  if (cargo.shape === 'flatrack' || t === 'flatrack' || t === 'flatrack20') {
    return buildFlatRackColliders({
      L, W, H,
      deckThickness: cargo.deckThickness || 0.42,
      deckTopLocalY: cargo.deckTopLocalY,
      wallThickness: cargo.wallThickness || 0.28,
      friction: f,
      restitution: cargo.restitution ?? DEFAULT_STEEL_RESTITUTION
    });
  }
  const box = (name, hx, hy, hz, x = 0, y = 0, z = 0) => ({ name, type: 'box', hx, hy, hz, offset: { x, y, z }, friction: f, restitution: r });
  if (t === 'vessel' || t === 'pressure_vessel') {
    const rad = Math.min(W, H) * 0.42, cy = H * 0.06, cL = Math.max(1.2, L - rad * 1.5);
    const sH = (cy + H * 0.5) * 0.65;
    return [
      box('vessel_cyl_h', L * 0.5, rad * 0.72, rad, 0, cy, 0),
      box('vessel_cyl_v', L * 0.5, rad, rad * 0.72, 0, cy, 0),
      box('vessel_nozzles', cL * 0.32, 0.19, 0.32, 0, cy + rad + 0.18, 0),
      box('vessel_sad_l', 0.24, sH * 0.5, W * 0.46, -0.32 * L, -H * 0.5 + sH * 0.5, 0),
      box('vessel_sad_r', 0.24, sH * 0.5, W * 0.46, 0.32 * L, -H * 0.5 + sH * 0.5, 0)
    ];
  }
  if (t === 'pipe' || t === 'steel_pipe') {
    const rad = Math.max(0.28, Math.min(W, H) * 0.39), cH = Math.max(0.16, H - rad * 2), cy = -H * 0.5 + cH + rad;
    return [
      box('pipe_cyl_h', L * 0.5, rad * 0.72, rad, 0, cy, 0),
      box('pipe_cyl_v', L * 0.5, rad, rad * 0.72, 0, cy, 0)
    ];
  }
  if (t === 'transformer') {
    const sk = H * 0.12, tH = H * 0.62, tY = -H * 0.5 + sk + tH * 0.5;
    return [
      box('tx_skid', L * 0.5, sk * 0.5, W * 0.5, 0, -H * 0.5 + sk * 0.5, 0),
      box('tx_tank', L * 0.31, tH * 0.5, W * 0.33 + 0.34, L * 0.08, tY, 0),
      box('tx_bushings', L * 0.32, 0.58, W * 0.36, L * 0.08, tY + tH * 0.5 + 0.56, 0)
    ];
  }
  if (t === 'boat') {
    return [
      box('boat_hull', L * 0.5, H * 0.34, W * 0.5, 0, -H * 0.16, 0),
      box('boat_cabin', L * 0.24, H * 0.33, W * 0.36, -L * 0.06, H * 0.32, 0)
    ];
  }
  if (t === 'excavator') {
    return [
      box('ex_tracks', L * 0.34, H * 0.12, W * 0.5, -L * 0.06, -H * 0.38, 0),
      box('ex_house', L * 0.27, H * 0.19, W * 0.42, -L * 0.12, -H * 0.08, 0),
      box('ex_cab', L * 0.13, H * 0.22, W * 0.18, -L * 0.02, H * 0.22, W * 0.22),
      box('ex_boom', L * 0.26, 0.22, 0.26, L * 0.18, H * 0.16, -W * 0.05)
    ];
  }
  if (t === 'wind_nacelle') {
    return [
      box('nac_body', L * 0.35, H * 0.38, W * 0.44, -L * 0.08, 0, 0),
      box('nac_cooler', L * 0.15, H * 0.11, W * 0.38, -L * 0.22, H * 0.42, 0),
      box('nac_hub', L * 0.16, H * 0.36, H * 0.36, L * 0.34, 0, 0)
    ];
  }
  return [box('cargo_solid_box', L * 0.5, H * 0.5, W * 0.5)];
}

/**
 * Computes exact non-penetrating placement for an independent OOG wooden crate on a Flat Rack deck.
 */
export function buildOogPayloadBodySpec({ cargo, oog }) {
  const cL = Math.max(2.0, cargo.L || 12.192);
  const cH = Math.max(0.8, cargo.H || 2.591);
  const deckH = Math.min(cH * 0.45, Math.max(0.35, cargo.deckThickness || 0.42));
  const wallT = Math.min(cL * 0.14, Math.max(0.25, cargo.wallThickness || 0.28));
  const innerSpanX = Math.max(0.8, cL - wallT * 2 - 0.12);

  const pL = Math.max(0.6, oog.L || Math.min(innerSpanX, cL * 0.65));
  const pW = Math.max(0.5, oog.W || (cargo.W || 2.4) * 0.85);
  const pH = Math.max(0.4, oog.H || 1.6);

  const deckTopLocalY = Number.isFinite(cargo.deckTopLocalY) ? cargo.deckTopLocalY : (-cH * 0.5 + deckH);
  const minCenterY = deckTopLocalY + pH * 0.5 + 0.015;
  const reqCenter = oog.localCenter || { x: 0, y: minCenterY, z: 0 };
  const maxShiftX = Math.max(0, (innerSpanX - pL) * 0.5), clampedX = Math.max(-maxShiftX, Math.min(maxShiftX, reqCenter.x || 0));
  const localCenter = { x: clampedX, y: Math.max(minCenterY, reqCenter.y ?? minCenterY), z: reqCenter.z || 0 };

  const cPos = cargo.pos || { x: 0, y: cH * 0.5 + 0.01, z: 0 };
  const cQuat = cargo.rotation || { x: 0, y: 0, z: 0, w: 1 };
  const rotated = rotateVecByQuatSI(localCenter, cQuat);

  return {
    id: oog.id || 'oog_payload',
    massKg: Math.max(100, oog.massKg || 12000),
    dims: { l: pL, h: pH, w: pW },
    localCenter,
    worldPos: { x: cPos.x + rotated.x, y: cPos.y + rotated.y, z: cPos.z + rotated.z },
    rotation: cQuat,
    collider: {
      name: 'oog_crate_box',
      type: 'box',
      hx: pL * 0.5,
      hy: pH * 0.5,
      hz: pW * 0.5,
      offset: { x: 0, y: 0, z: 0 },
      friction: oog.friction ?? DEFAULT_STEEL_WOOD_FRICTION,
      restitution: oog.restitution ?? DEFAULT_STEEL_RESTITUTION
    },
    lashSecured: Boolean(oog.lashSecured),
    lashingBreakForceN: Math.max(5000, oog.lashingBreakForceN || (oog.massKg || 12000) * 9.81 * 0.42)
  };
}

export function buildCollidersFromAssetManifest(manifest) {
  if (!manifest || !Array.isArray(manifest.colliders)) return [];
  return manifest.colliders.map((c, idx) => {
    const [cx = 0, cy = 0, cz = 0] = Array.isArray(c.center) ? c.center : [];
    const [s0 = 1, s1 = 1, s2 = 1] = Array.isArray(c.size) ? c.size : [];
    const base = {
      name: c.id || `manifest_col_${idx}`,
      offset: { x: cx, y: cy, z: cz },
      rotationEuler: c.rotationEuler || [0, 0, 0],
      materialClass: c.materialClass || 'forged_steel',
      friction: DEFAULT_STEEL_WOOD_FRICTION,
      restitution: DEFAULT_STEEL_RESTITUTION
    };
    if (c.shape === 'cylinder' || c.shape === 'capsule') {
      return { ...base, type: c.shape, radius: Math.max(0.02, s0), halfHeight: Math.max(0.02, s1 * 0.5) };
    }
    return { ...base, type: 'box', hx: Math.max(0.02, s0 * 0.5), hy: Math.max(0.02, s1 * 0.5), hz: Math.max(0.02, s2 * 0.5) };
  });
}
