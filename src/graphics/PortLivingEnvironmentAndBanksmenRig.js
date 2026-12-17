// @purpose: Dựng 2 Điều phối viên áo phản quang đứng ngoài vành đai an toàn >= 30m, đàn hải âu bay lượn trên vịnh, ống gió & phao luồng cảng sống động
import { applyGroundHorizonFade } from './GroundHorizonFade.js';

function mergeColoredParts(THREE, parts) {
  let nVerts = 0;
  const prep = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    if (p.rx) g.rotateX(p.rx); if (p.ry) g.rotateY(p.ry); if (p.rz) g.rotateZ(p.rz);
    if (p.sx || p.sy || p.sz) g.scale(p.sx || 1, p.sy || 1, p.sz || 1);
    if (p.tx || p.ty || p.tz) g.translate(p.tx || 0, p.ty || 0, p.tz || 0);
    nVerts += g.attributes.position.count;
    return { g, col: new THREE.Color(p.color) };
  });
  const pos = new Float32Array(nVerts * 3), nrm = new Float32Array(nVerts * 3), col = new Float32Array(nVerts * 3);
  let off = 0;
  for (const { g, col: c } of prep) {
    g.computeVertexNormals();
    const pA = g.attributes.position, nA = g.attributes.normal;
    pos.set(pA.array, off * 3); nrm.set(nA.array, off * 3);
    for (let i = 0; i < pA.count; i++) { const k = (off + i) * 3; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
    off += pA.count; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

function buildBanksmanCoordinator(THREE, mat, { name, vestHex, helmetHex, propKind = 'baton' }) {
  const root = new THREE.Group();
  root.name = name;
  root.userData = { excludeFromGtao: true, noCADEdge: true, isSafetyBanksman: true };

  const legsGeo = mergeColoredParts(THREE, [
    { geo: new THREE.BoxGeometry(0.15, 0.09, 0.23), tx: -0.10, ty: 0.045, tz: 0.03, color: 0x111827 },
    { geo: new THREE.BoxGeometry(0.15, 0.09, 0.23), tx: 0.10, ty: 0.045, tz: 0.03, color: 0x111827 },
    { geo: new THREE.CylinderGeometry(0.085, 0.072, 0.78, 8), tx: -0.10, ty: 0.47, color: 0x1e293b },
    { geo: new THREE.CylinderGeometry(0.085, 0.072, 0.78, 8), tx: 0.10, ty: 0.47, color: 0x1e293b }
  ]);
  const torsoGeo = mergeColoredParts(THREE, [
    { geo: new THREE.BoxGeometry(0.42, 0.56, 0.24), ty: 1.15, color: vestHex },
    { geo: new THREE.BoxGeometry(0.43, 0.055, 0.25), ty: 1.03, color: 0xf1f5f9 },
    { geo: new THREE.BoxGeometry(0.43, 0.055, 0.25), ty: 1.21, color: 0xf1f5f9 },
    { geo: new THREE.BoxGeometry(0.05, 0.12, 0.04), tx: -0.16, ty: 1.38, tz: 0.12, color: 0x0f172a }
  ]);
  const headGeo = mergeColoredParts(THREE, [
    { geo: new THREE.CylinderGeometry(0.06, 0.065, 0.10, 8), ty: 0.03, color: 0xd9a982 },
    { geo: new THREE.SphereGeometry(0.115, 10, 8), ty: 0.14, color: 0xd9a982 },
    { geo: new THREE.SphereGeometry(0.132, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), ty: 0.16, color: helmetHex },
    { geo: new THREE.CylinderGeometry(0.155, 0.155, 0.018, 10), ty: 0.155, tz: 0.025, color: helmetHex }
  ]);
  const rArmParts = [
    { geo: new THREE.CylinderGeometry(0.058, 0.05, 0.48, 8), ty: -0.24, color: 0x1e3a5f },
    { geo: new THREE.SphereGeometry(0.05, 7, 6), ty: -0.50, color: 0xd9a982 }
  ];
  if (propKind === 'baton') {
    rArmParts.push({ geo: new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), rx: Math.PI * 0.5, ty: -0.52, tz: 0.16, color: 0xef4444 });
  }
  const lArmParts = [
    { geo: new THREE.CylinderGeometry(0.058, 0.05, 0.48, 8), ty: -0.24, color: 0x1e3a5f },
    { geo: new THREE.SphereGeometry(0.05, 7, 6), ty: -0.50, color: 0xd9a982 }
  ];
  if (propKind === 'clipboard') {
    lArmParts.push({ geo: new THREE.BoxGeometry(0.24, 0.025, 0.32), ty: -0.51, tz: 0.14, color: 0xe2e8f0 });
  }

  const headPivot = new THREE.Group(); headPivot.position.set(0, 1.44, 0); headPivot.add(new THREE.Mesh(headGeo, mat));
  const rArmPivot = new THREE.Group(); rArmPivot.position.set(-0.27, 1.38, 0); rArmPivot.add(new THREE.Mesh(mergeColoredParts(THREE, rArmParts), mat));
  const lArmPivot = new THREE.Group(); lArmPivot.position.set(0.27, 1.38, 0); lArmPivot.add(new THREE.Mesh(mergeColoredParts(THREE, lArmParts), mat));
  root.add(new THREE.Mesh(legsGeo, mat), new THREE.Mesh(torsoGeo, mat), headPivot, rArmPivot, lArmPivot);
  return { root, headPivot, rArmPivot, lArmPivot };
}

function createCoastalSeagulls(THREE, count = 16) {
  const geo = mergeColoredParts(THREE, [
    { geo: new THREE.ConeGeometry(0.075, 0.62, 6), rx: Math.PI * 0.5, color: 0xf8fafc },
    { geo: new THREE.BoxGeometry(0.68, 0.022, 0.18), tx: -0.34, rz: 0.10, color: 0xf1f5f9 },
    { geo: new THREE.BoxGeometry(0.68, 0.022, 0.18), tx: 0.34, rz: -0.10, color: 0xf1f5f9 },
    { geo: new THREE.BoxGeometry(0.22, 0.018, 0.13), tx: -0.68, rz: -0.04, color: 0x475569 },
    { geo: new THREE.BoxGeometry(0.22, 0.018, 0.13), tx: 0.68, rz: 0.04, color: 0x475569 }
  ]);
  const animData = new Float32Array(count * 3);
  const paths = [];
  for (let i = 0; i < count; i++) {
    const flock = i < 9 ? 0 : 1;
    animData[i * 3] = (i * 1.73) % (Math.PI * 2);
    animData[i * 3 + 1] = 4.6 + (i % 4) * 0.65;
    animData[i * 3 + 2] = 0.24 + (i % 3) * 0.05;
    paths.push({
      cx: flock === 0 ? -26 : 52, cz: flock === 0 ? -74 : -155,
      rx: flock === 0 ? 38 + (i % 4) * 7 : 68 + (i % 4) * 10, rz: flock === 0 ? 28 + (i % 3) * 5 : 48 + (i % 3) * 7,
      baseY: (flock === 0 ? 13.5 : 26) + (i % 5) * 2.1, speed: (flock === 0 ? 0.075 : -0.062) * (0.9 + (i % 3) * 0.08),
      phase: (i / count) * Math.PI * 2, scale: (flock === 0 ? 1.12 : 1.0) + (i % 3) * 0.14
    });
  }
  geo.setAttribute('aBirdAnim', new THREE.InstancedBufferAttribute(animData, 3));
  const uTime = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBirdTime = uTime;
    shader.vertexShader = `uniform float uBirdTime;\nattribute vec3 aBirdAnim;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float spanFrac = clamp(abs(transformed.x) / 0.78, 0.0, 1.0);
       float glideGate = smoothstep(-0.35, 0.45, sin(uBirdTime * 0.42 + aBirdAnim.x));
       transformed.y += sin(uBirdTime * aBirdAnim.y + aBirdAnim.x) * pow(spanFrac, 1.35) * aBirdAnim.z * glideGate;`
    );
  };
  applyGroundHorizonFade(mat, 420, 920);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.name = 'PortCoastalSeagulls';
  inst.frustumCulled = false;
  inst.userData = { noCADEdge: true, noShadow: true };

  const dummy = new THREE.Object3D();
  const update = (tSec = 0) => {
    uTime.value = tSec;
    for (let i = 0; i < count; i++) {
      const p = paths[i], th = p.phase + tSec * p.speed;
      const x = p.cx + Math.cos(th) * p.rx, z = p.cz + Math.sin(th) * p.rz;
      const y = p.baseY + Math.sin(tSec * 0.48 + p.phase) * 2.2;
      const vx = -Math.sin(th) * p.rx * p.speed, vz = Math.cos(th) * p.rz * p.speed;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, Math.atan2(vx, vz), Math.sign(p.speed) * 0.16);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { inst, geo, mat, update };
}

function buildWindsockAndBuoys(THREE, mat) {
  const windsockRoot = new THREE.Group();
  windsockRoot.name = 'PortSafetyWindsock';
  windsockRoot.position.set(-24.2, 0, -19.8);
  windsockRoot.add(new THREE.Mesh(mergeColoredParts(THREE, [{ geo: new THREE.CylinderGeometry(0.045, 0.06, 4.8, 8), ty: 2.4, color: 0x64748b }]), mat));
  const sockPivot = new THREE.Group(); sockPivot.position.set(0, 4.72, 0);
  sockPivot.add(new THREE.Mesh(mergeColoredParts(THREE, [
    { geo: new THREE.CylinderGeometry(0.16, 0.20, 0.34, 10), rz: -Math.PI * 0.5, tx: 0.25, color: 0xf97316 },
    { geo: new THREE.CylinderGeometry(0.13, 0.16, 0.32, 10), rz: -Math.PI * 0.5, tx: 0.58, color: 0xf8fafc },
    { geo: new THREE.CylinderGeometry(0.10, 0.13, 0.32, 10), rz: -Math.PI * 0.5, tx: 0.90, color: 0xf97316 },
    { geo: new THREE.CylinderGeometry(0.075, 0.10, 0.30, 10), rz: -Math.PI * 0.5, tx: 1.21, color: 0xf8fafc }
  ]), mat));
  windsockRoot.add(sockPivot);

  const mkBuoy = (name, x, z, bodyHex, topHex) => {
    const b = new THREE.Group(); b.name = name; b.position.set(x, -2.35, z);
    b.add(new THREE.Mesh(mergeColoredParts(THREE, [
      { geo: new THREE.CylinderGeometry(1.15, 1.25, 0.55, 10), ty: 0.22, color: bodyHex },
      { geo: new THREE.CylinderGeometry(0.18, 0.65, 1.95, 8), ty: 1.40, color: bodyHex },
      { geo: new THREE.CylinderGeometry(0.24, 0.24, 0.32, 8), ty: 2.52, color: topHex }
    ]), mat));
    return b;
  };
  const b1 = mkBuoy('PortFairwayBuoy_Starboard', -95, -155, 0x15803d, 0x22c55e);
  const b2 = mkBuoy('PortFairwayBuoy_Port', 115, -210, 0xb91c1c, 0xef4444);
  return { windsockRoot, sockPivot, buoys: [b1, b2] };
}

/** Creates 2 safe-zone high-vis Banksmen (R >= 30.2m), 16 animated coastal seagulls, windsock & fairway buoys. */
export function createPortLivingEnvironmentRig(THREE) {
  const group = new THREE.Group();
  group.name = 'PortLivingEnvironmentRig';
  group.userData = { excludeFromGtao: true, noCADEdge: true, noShadow: true };

  const sharedMat = applyGroundHorizonFade(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.08 }), 420, 920);
  const c1 = buildBanksmanCoordinator(THREE, sharedMat, { name: 'BanksmanCoordinator_1', vestHex: 0xbef264, helmetHex: 0xf59e0b, propKind: 'baton' });
  c1.root.position.set(-18.6, 0, 23.8); c1.root.rotation.y = Math.atan2(18.6, -23.8);
  const c2 = buildBanksmanCoordinator(THREE, sharedMat, { name: 'BanksmanCoordinator_2', vestHex: 0xf97316, helmetHex: 0xf8fafc, propKind: 'clipboard' });
  c2.root.position.set(21.4, 0, -21.8); c2.root.rotation.y = Math.atan2(-21.4, 21.8);

  const gulls = createCoastalSeagulls(THREE, 16);
  const extras = buildWindsockAndBuoys(THREE, sharedMat);
  group.add(c1.root, c2.root, gulls.inst, extras.windsockRoot, ...extras.buoys);

  const update = (timeSec = 0, { windMps = 3.5 } = {}) => {
    const t = Number.isFinite(timeSec) ? timeSec : 0;
    c1.headPivot.rotation.set(-0.14 + Math.sin(t * 0.55) * 0.05, Math.sin(t * 0.72) * 0.24, 0);
    c1.rArmPivot.rotation.set(-0.55 + Math.sin(t * 1.45) * 0.18, 0, -0.18);
    c1.lArmPivot.rotation.set(-0.12 + Math.cos(t * 0.85) * 0.05, 0, 0.08);
    c2.headPivot.rotation.set(-0.12 + Math.cos(t * 0.48) * 0.05, Math.sin(t * 0.62 + 1.4) * 0.22, 0);
    c2.lArmPivot.rotation.set(-0.82 + Math.sin(t * 0.75) * 0.04, 0, 0.12);
    c2.rArmPivot.rotation.set(-0.35 + Math.sin(t * 1.1 + 0.8) * 0.12, 0, -0.14);
    gulls.update(t);
    const wNorm = Math.min(1, Math.max(0.15, (Number(windMps) || 3.5) / 14.0));
    extras.sockPivot.rotation.y = 0.55 + Math.sin(t * 1.6) * 0.14;
    extras.sockPivot.rotation.z = -0.58 * (1 - wNorm * 0.85) + Math.sin(t * 3.8) * 0.04;
    extras.buoys[0].rotation.set(Math.sin(t * 1.1) * 0.05, 0, Math.cos(t * 0.9) * 0.04);
    extras.buoys[1].rotation.set(Math.cos(t * 0.95) * 0.05, 0, Math.sin(t * 1.05) * 0.04);
  };
  const syncVisibility = ({ presetId = 'industrial_daylight', sceneId = 'studio', is2dCad = false, groundId = 'flat' } = {}) => {
    const hide = presetId === 'dark_studio' || presetId === 'print_plan' || sceneId === 'sheet' || Boolean(is2dCad) || groundId === 'rough';
    group.visible = !hide;
    return group.visible;
  };
  update(0);
  return {
    group, personnelCoords: [[-18.6, 23.8], [21.4, -21.8]], windsockCoords: [-24.2, -19.8],
    seagullMesh: gulls.inst, update, syncVisibility,
    dispose() {
      group.traverse((o) => { if (o.isMesh) o.geometry?.dispose?.(); });
      gulls.geo.dispose(); gulls.mat.dispose(); sharedMat.dispose();
    }
  };
}
