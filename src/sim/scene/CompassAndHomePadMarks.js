// @purpose: La bàn 3D chỉ hướng kéo trên sàn và 4 dấu góc chữ L màu vàng định vị chân container tách từ scene.js

// Builds a 3D Compass Rose & Pulling Vector Arrow around the Cargo so users see exact Rotation & Pull Direction
export function buildPullDirectionCompass3D(deps) {
  const { THREE, scene } = deps;
  const pullCompassGroup = new THREE.Group();
  pullCompassGroup.position.set(0, 0.02, 0);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.30, 64),
    new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.userData.noCADEdge = true;
  pullCompassGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 2.85, 48),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.userData.noCADEdge = true;
  pullCompassGroup.add(innerRing);

  const pullDirectionArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0.12, 0),
    3.5,
    0x10b981,
    0.55,
    0.32
  );
  pullDirectionArrow.visible = false;
  pullCompassGroup.add(pullDirectionArrow);

  scene.add(pullCompassGroup);
  deps.pullCompassGroup = pullCompassGroup;
  deps.pullDirectionArrow = pullDirectionArrow;
}

/** ISO / container-family cargo — yellow home-pad L marks apply. */
export function isContainerFamilyCargo(type, state) {
  const t = String(type || state.cargoType || '').toLowerCase();
  if (!t || t === 'excavator') return false;
  return /container|iso|opentop|flatrack|platform|reefer|isotank|halfheight|drybulk/.test(t);
}

/** Clear frozen home pad so the next grounded pose becomes the new reference. */
export function invalidateContainerHomePad(deps) {
  const { phy, containerHomePadGroup } = deps;
  if (phy) phy.containerHomePad = null;
  if (containerHomePadGroup) containerHomePadGroup.visible = false;
}

export function ensureContainerHomePadGroup(deps) {
  const { THREE, scene } = deps;
  let containerHomePadGroup = deps.containerHomePadGroup;
  if (containerHomePadGroup && containerHomePadGroup.parent && containerHomePadGroup.userData.thickLegs) {
    return containerHomePadGroup;
  }
  if (containerHomePadGroup && containerHomePadGroup.parent) {
    scene.remove(containerHomePadGroup);
  }
  containerHomePadGroup = new THREE.Group();
  containerHomePadGroup.name = 'ContainerHomePadMarks';
  const mat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false
  });
  // 4 corners × 2 legs — solid ribbons (~20 cm thick), not hairline GL lines
  const legs = [];
  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 28;
    mesh.userData.noCADEdge = true;
    containerHomePadGroup.add(mesh);
    legs.push(mesh);
  }
  containerHomePadGroup.userData.thickLegs = legs;
  scene.add(containerHomePadGroup);
  deps.containerHomePadGroup = containerHomePadGroup;
  return containerHomePadGroup;
}

/**
 * Yellow L chalk marks at the four ground corners of a container, offset 30 cm
 * outside each corner, ~20 cm stroke thickness. Stamped while seated; frozen on
 * first lift so set-down drift from wind/rain is visible against the original pad.
 */
export function updateContainerHomePadMarks(deps) {
  const { THREE, scene, phy, state } = deps;
  if (!scene || !phy) return;
  const tMode = state?.transportMode || 'none';
  if (!isContainerFamilyCargo(state.cargoType, state) || tMode === 'trailer_to_trailer') {
    if (deps.containerHomePadGroup) deps.containerHomePadGroup.visible = false;
    return;
  }
  const g = ensureContainerHomePadGroup(deps);
  const grounded = !!(state.poseLock || (phy.groundClearance || 0) < 0.08);
  let pad = phy.containerHomePad;

  if (tMode === 'trailer_to_ground') {
    const laneZ = Math.max(5.2, (Number(state.W) || 2.438) + 2.8);
    pad = {
      frozen: true,
      x: 0,
      z: laneZ,
      yaw: 0,
      L: Math.max(0.5, state.L || 6),
      W: Math.max(0.5, state.W || 2.4)
    };
  } else {
    if ((!pad || !pad.frozen) && grounded && phy.cargoPos) {
      const yaw = THREE.MathUtils.degToRad(state.cargoYawDeg || 0);
      pad = phy.containerHomePad = {
        frozen: false,
        x: phy.cargoPos.x,
        z: phy.cargoPos.z,
        yaw,
        L: Math.max(0.5, state.L || 6),
        W: Math.max(0.5, state.W || 2.4)
      };
    }
    if (pad && !pad.frozen && !grounded) {
      pad.frozen = true;
    }
  }
  if (!pad) {
    g.visible = false;
    return;
  }

  const OFF = 0.30;   // inner edge of L is 30 cm outside container corner
  const THICK = 0.20; // ~20 cm chalk stroke width
  const ARM = 0.85;   // L leg length along each edge (excludes corner block)
  const HGT = 0.025;
  const y = HGT * 0.5;
  const halfL = pad.L * 0.5;
  const halfW = pad.W * 0.5;
  const cy = Math.cos(pad.yaw);
  const sy = Math.sin(pad.yaw);
  const toWorld = (lx, lz) => ({
    x: pad.x + lx * cy + lz * sy,
    z: pad.z - lx * sy + lz * cy
  });

  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const legs = g.userData.thickLegs;
  for (let c = 0; c < 4; c++) {
    const sx = corners[c][0];
    const sz = corners[c][1];
    // Both legs include the THICK×THICK corner block so the outer
    // corner meets as a clean square (no stepped / broken notch).
    // Along-L: x ∈ [halfL+OFF-ARM, halfL+OFF+THICK], z ∈ [halfW+OFF, halfW+OFF+THICK]
    const alongL = legs[c * 2];
    const lx0 = sx * (halfL + OFF + (THICK - ARM) * 0.5);
    const lz0 = sz * (halfW + OFF + THICK * 0.5);
    const w0 = toWorld(lx0, lz0);
    alongL.position.set(w0.x, y, w0.z);
    alongL.rotation.set(0, pad.yaw, 0);
    alongL.scale.set(ARM + THICK, HGT, THICK);

    // Along-W: x ∈ [halfL+OFF, halfL+OFF+THICK], z ∈ [halfW+OFF-ARM, halfW+OFF+THICK]
    const alongW = legs[c * 2 + 1];
    const lx1 = sx * (halfL + OFF + THICK * 0.5);
    const lz1 = sz * (halfW + OFF + (THICK - ARM) * 0.5);
    const w1 = toWorld(lx1, lz1);
    alongW.position.set(w1.x, y, w1.z);
    alongW.rotation.set(0, pad.yaw, 0);
    alongW.scale.set(THICK, HGT, ARM + THICK);
  }
  g.visible = true;
}
