// @purpose: Dựng thước đo góc xoay 360° trên mặt sàn với trục song song/vuông góc ngáng và tay kéo xoay hàng tách từ scene.js

function createAxisRibbonGroup({ THREE, name, R, colorHex, tagLabel, tagColor, makeAxisTagTexture }) {
  const group = new THREE.Group();
  group.name = name;

  const ribbon = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * (R + 0.8), 0.16),
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, depthWrite: false })
  );
  ribbon.rotation.x = -Math.PI / 2;
  ribbon.position.y = 0.003;
  ribbon.userData.noCADEdge = true;
  group.add(ribbon);

  const arrowPos = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.45, 14),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  arrowPos.rotation.z = -Math.PI / 2;
  arrowPos.position.set(R + 0.85, 0.003, 0);
  arrowPos.userData.noCADEdge = true;
  group.add(arrowPos);

  const arrowNeg = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.45, 14),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  arrowNeg.rotation.z = Math.PI / 2;
  arrowNeg.position.set(-(R + 0.85), 0.003, 0);
  arrowNeg.userData.noCADEdge = true;
  group.add(arrowNeg);

  const tagTex = makeAxisTagTexture(tagLabel, tagColor);
  const tagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.38),
    new THREE.MeshBasicMaterial({ map: tagTex, side: THREE.DoubleSide, transparent: true, depthWrite: false })
  );
  tagMesh.rotation.x = -Math.PI / 2;
  tagMesh.position.set(R * 0.58, 0.005, 0.32);
  tagMesh.userData.noCADEdge = true;
  group.add(tagMesh);

  return group;
}

export function buildCargoGroundAngleIndicator3D(deps) {
  const { THREE, scene, state, makeAxisTagTexture, getGroundAngleBadgeTexture, updateCargoGroundAngleIndicator3D } = deps;
  if (deps.cargoGroundAngleGroup) {
    scene.remove(deps.cargoGroundAngleGroup);
    deps.cargoGroundAngleGroup.traverse(o => {
      if (o.geometry && o.geometry.dispose) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
  }

  const cargoGroundAngleGroup = new THREE.Group();
  cargoGroundAngleGroup.name = 'Cargo_Ground_Angle_Indicator';
  cargoGroundAngleGroup.position.set(0, 0.012, 0);

  const R = Math.max(3.8, Math.hypot((state.L || 6) * 0.5, (state.W || 2.4) * 0.5) + 0.95);

  // 1. Concentric Protractor Graduation Rings
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(R - 0.04, R + 0.04, 96),
    new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(R * 0.45 - 0.03, R * 0.45 + 0.03, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(innerRing);

  // 2. 360° Protractor Graduation Ticks
  const tickPositions = [];
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = deg * Math.PI / 180;
    const cosA = Math.cos(rad);
    const sinA = -Math.sin(rad);

    const isCardinal = (deg % 90 === 0);
    const isMajor = (deg % 30 === 0 || deg % 45 === 0);
    const tickLen = isCardinal ? 0.60 : (isMajor ? 0.40 : 0.22);
    const rIn = R - tickLen;
    const rOut = R;

    tickPositions.push(rIn * cosA, 0.002, rIn * sinA);
    tickPositions.push(rOut * cosA, 0.002, rOut * sinA);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));
  const tickMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
  const ticksLine = new THREE.LineSegments(tickGeo, tickMat);
  ticksLine.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(ticksLine);

  // 3. VẠCH VÀNG: SONG SONG VỚI NGÁNG / SPREADER BEAM (PARALLEL AXIS)
  const yellowGroup = createAxisRibbonGroup({
    THREE, name: 'Yellow_Spreader_Parallel_Group', R,
    colorHex: 0xfacc15, tagLabel: '// SONG SONG NGÁNG (0°)', tagColor: '#facc15', makeAxisTagTexture
  });
  cargoGroundAngleGroup.add(yellowGroup);

  // 4. VẠCH ĐỎ: VUÔNG GÓC VỚI NGÁNG / SPREADER BEAM (PERPENDICULAR AXIS)
  const redGroup = createAxisRibbonGroup({
    THREE, name: 'Red_Spreader_Perpendicular_Group', R,
    colorHex: 0xef4444, tagLabel: '⊥ VUÔNG GÓC NGÁNG (90°)', tagColor: '#ef4444', makeAxisTagTexture
  });
  cargoGroundAngleGroup.add(redGroup);

  // 5. Dynamic Cargo Heading Axis (Local +X of Cargo)
  const headingGroup = new THREE.Group();
  headingGroup.name = 'Cargo_Heading_Group';

  const headingRibbon = new THREE.Mesh(
    new THREE.PlaneGeometry(R + 0.65, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, depthWrite: false })
  );
  headingRibbon.rotation.x = -Math.PI / 2;
  headingRibbon.position.set((R + 0.65) * 0.5, 0.004, 0);
  headingRibbon.userData.noCADEdge = true;
  headingGroup.add(headingRibbon);

  const headingArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.20, 0.50, 14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  headingArrow.rotation.z = -Math.PI / 2;
  headingArrow.position.set(R + 0.70, 0.004, 0);
  headingArrow.userData.noCADEdge = true;
  headingGroup.add(headingArrow);

  // Interactive 3D Rotation Handle Ring for direct mouse drag
  const handleMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.06, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.5, roughness: 0.3 })
  );
  handleMesh.rotation.x = Math.PI / 2;
  handleMesh.position.set(R + 0.70, 0.018, 0);
  handleMesh.userData.dragType = 'cargoYaw';
  handleMesh.userData.noCADEdge = true;
  deps.cargoYawGizmoHandle = handleMesh;
  headingGroup.add(handleMesh);

  cargoGroundAngleGroup.add(headingGroup);

  // 6. Dynamic Swept Angle Arc & Shaded Sector
  const sectorMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthWrite: false })
  );
  sectorMesh.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(sectorMesh);

  const arcLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
  );
  arcLine.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(arcLine);

  // 7. Rotated Cargo Ground Footprint Rectangle Outline
  const footprintGeo = new THREE.BufferGeometry();
  const footprintMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
  const footprintLine = new THREE.Line(footprintGeo, footprintMat);
  footprintLine.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(footprintLine);

  // 8. Large Dynamic 3D Ground Angle Readout Badge (Numbers Only, Placed Outside Footprint)
  const badgeTex = getGroundAngleBadgeTexture(state.cargoYawDeg || 0);
  const badgeMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 1.0),
    new THREE.MeshBasicMaterial({ map: badgeTex, side: THREE.DoubleSide, transparent: true, opacity: 0.98, depthWrite: false })
  );
  badgeMesh.rotation.x = -Math.PI / 2;
  badgeMesh.position.set(R + 1.25, 0.007, 0);
  badgeMesh.userData.noCADEdge = true;
  cargoGroundAngleGroup.add(badgeMesh);

  // Cache parts for rapid dynamic updates
  deps.groundAngleParts = {
    R,
    outerRing,
    innerRing,
    ticksLine,
    yellowGroup,
    redGroup,
    headingGroup,
    sectorMesh,
    arcLine,
    footprintLine,
    badgeMesh,
    handleMesh
  };

  deps.cargoGroundAngleGroup = cargoGroundAngleGroup;
  scene.add(cargoGroundAngleGroup);
  updateCargoGroundAngleIndicator3D();
}
