// @purpose: Dựng hình học cần ống lồng thủy lực 4 đốt và cần giàn không gian Lattice 3D tách từ scene.js

// Helper: Builds a 4-section Nested Octagonal Telescopic Hydraulic Boom along local +Y from 0 to boomLen
export function createTelescopicBoomMesh(boomLen, mat, deps) {
  const { THREE, MATS } = deps;
  const group = new THREE.Group();
  const sections = 4;
  const secLen = (boomLen * 1.08) / sections;

  for (let s = 0; s < sections; s++) {
    const frac = s / sections;
    const rBot = 0.56 - s * 0.085;
    const rTop = rBot - 0.015;
    const yStart = frac * (boomLen - secLen * 0.35);
    const actualLen = s === sections - 1 ? (boomLen - yStart) : secLen;

    const tube = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, actualLen, 8), s === 0 ? mat : MATS.forgedAlloy);
    tube.rotation.y = Math.PI / 8;
    tube.scale.set(0.88, 1, 1.06); // Authentic Liebherr Oviform oval-octagonal cross section
    tube.position.set(0, yStart + actualLen / 2, 0);
    tube.castShadow = true;
    group.add(tube);

    if (s < sections - 1) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(rTop + 0.035, rTop + 0.035, 0.28, 8), MATS.darkSteel);
      collar.rotation.y = Math.PI / 8;
      collar.scale.set(0.88, 1, 1.06);
      collar.position.set(0, yStart + actualLen - 0.1, 0);
      group.add(collar);
    }
  }

  // Luffing Cylinder Upper Pin Boss on Base Section (at y = 6.2m)
  const lugBoss = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.45), MATS.darkSteel);
  lugBoss.position.set(0, 6.2, 0.42);
  group.add(lugBoss);

  // Boom Nose Multi-Sheave Headblock Assembly at y = boomLen
  const headCheek = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.05, 0.86), MATS.darkSteel);
  headCheek.position.set(0, boomLen - 0.1, 0.18);
  headCheek.castShadow = true;
  group.add(headCheek);

  [-0.18, 0.18].forEach(sx => {
    const sheave = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24), MATS.craneYellow);
    sheave.rotation.z = Math.PI / 2;
    sheave.position.set(sx, boomLen + 0.02, 0.36);
    group.add(sheave);
  });

  return group;
}

// Helper to generate a realistic 3D Lattice Crane Boom / Truss along local +Y axis from 0 to boomLen
export function createLatticeBoomMesh(boomLen, width, mat, deps) {
  const { THREE, MATS } = deps;
  const group = new THREE.Group();
  const halfW = width / 2;
  const chordMat = mat || MATS.yellowHazard;
  // Unique geometries per chord so deformation / UV never share torn buffers
  const makeChord = (cx, cz) => {
    const chord = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, boomLen, 10), chordMat);
    chord.position.set(cx, boomLen / 2, cz);
    chord.castShadow = true;
    chord.receiveShadow = true;
    group.add(chord);
  };
  makeChord(-halfW, -halfW);
  makeChord(halfW, -halfW);
  makeChord(-halfW, halfW);
  makeChord(halfW, halfW);

  const numBays = Math.max(6, Math.round(boomLen / 1.4));
  const bayH = boomLen / numBays;
  const strutLen = Math.hypot(width, bayH);

  for (let i = 0; i < numBays; i++) {
    const yMid = (i + 0.5) * bayH;
    // Bay frames (box) + diagonal lacing — full 3D volume, not a flat X
    [[-halfW, -halfW, halfW, -halfW], [-halfW, halfW, halfW, halfW],
      [-halfW, -halfW, -halfW, halfW], [halfW, -halfW, halfW, halfW]].forEach(([x0, z0, x1, z1]) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 0.01;
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 6), chordMat);
      rail.position.set((x0 + x1) * 0.5, yMid, (z0 + z1) * 0.5);
      rail.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, 0, dz).normalize()
      );
      rail.castShadow = true;
      group.add(rail);
    });
    [-halfW, halfW].forEach(fz => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, strutLen, 6), chordMat);
      s.position.set(0, yMid, fz);
      s.rotation.z = Math.atan2(width, bayH) * (i % 2 === 0 ? 1 : -1);
      s.castShadow = true;
      group.add(s);
    });
    [-halfW, halfW].forEach(fx => {
      const sSide = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, strutLen, 6), chordMat);
      sSide.position.set(fx, yMid, 0);
      sSide.rotation.x = Math.atan2(width, bayH) * (i % 2 === 0 ? -1 : 1);
      sSide.castShadow = true;
      group.add(sSide);
    });
  }

  // End plates at both tips so the lattice reads as a closed compression beam
  [0, boomLen].forEach(yTip => {
    const tipHead = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.08, 0.10, width + 0.08),
      MATS.yellowHazard || chordMat
    );
    tipHead.position.set(0, yTip, 0);
    tipHead.castShadow = true;
    group.add(tipHead);
  });

  return group;
}
