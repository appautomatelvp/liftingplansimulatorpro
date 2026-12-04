// @purpose: Cập nhật góc nghiêng nền dốc mượt 60 FPS trực tiếp bằng transform kèm khối nêm nền 3D động (Zero-Rebuild, hiện khối 3D đầy đủ tức thì từ khung hình 1)
import * as THREE from 'three';

function ensureDynamicSlopeWedge(dunnageGroup) {
  let wedge = dunnageGroup.getObjectByName?.('DynamicSlopeWedge3D');
  if (wedge) return wedge;
  // Unit triangular prism: x in [-0.5, +0.5], z in [-0.5, +0.5], y=0 at bottom, y=1 at -0.5, y=0 at +0.5
  const verts = new Float32Array([
    // Sloped top face (-x high -> +x low)
    -0.5, 1, -0.5,  -0.5, 1,  0.5,   0.5, 0,  0.5,
    -0.5, 1, -0.5,   0.5, 0,  0.5,   0.5, 0, -0.5,
    // Back vertical face (x = -0.5)
    -0.5, 0, -0.5,  -0.5, 0,  0.5,  -0.5, 1,  0.5,
    -0.5, 0, -0.5,  -0.5, 1,  0.5,  -0.5, 1, -0.5,
    // Side +Z triangle
    -0.5, 0,  0.5,   0.5, 0,  0.5,  -0.5, 1,  0.5,
    // Side -Z triangle
    -0.5, 0, -0.5,  -0.5, 1, -0.5,   0.5, 0, -0.5,
    // Bottom face (y = 0)
    -0.5, 0, -0.5,   0.5, 0, -0.5,   0.5, 0,  0.5,
    -0.5, 0, -0.5,   0.5, 0,  0.5,  -0.5, 0,  0.5
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x475569, roughness: 0.88, metalness: 0.12, side: THREE.DoubleSide
  });
  wedge = new THREE.Mesh(geo, mat);
  wedge.name = 'DynamicSlopeWedge3D';
  wedge.receiveShadow = true;
  wedge.castShadow = true;
  wedge.userData = { isDynamicSlopeWedge: true, noCADEdge: true };
  dunnageGroup.add(wedge);
  return wedge;
}

export function setGroundSlopeVisualSmooth(angleDeg, opts = {}) {
  const { dunnageGroup = null, state = null, applyLockedPose = null, syncUi = false } = opts;
  const rawDeg = Number.isFinite(Number(angleDeg)) ? Number(angleDeg) : 0;
  const safeDeg = Math.max(-15, Math.min(15, rawDeg));
  const slopeRad = (safeDeg * Math.PI) / 180;

  if (state) state.groundSlopeDeg = safeDeg;

  let slopeLiftY = 0;
  let applied = false;

  if (dunnageGroup) {
    const children = Array.isArray(dunnageGroup.children) ? dunnageGroup.children : [];
    let siteContainer = null;
    for (let i = 0; i < children.length; i++) {
      if (children[i]?.name === 'DunnageSiteAssembly') { siteContainer = children[i]; break; }
    }

    const profile = dunnageGroup.userData?.siteProfile || null;
    const padHalfL = Number(profile?.padHalfL) || Math.max(((Number(state?.L) || 6) + 3.2) * 0.5, 3.2);
    const padHalfW = Number(profile?.padHalfW) || Math.max(((Number(state?.W) || 2.4) + 2.6) * 0.5, 2.2);
    const padH = dunnageGroup.userData?.lastSiteConfig?.groundId === 'soil' ? 0.08 : 0.045;
    slopeLiftY = Math.abs(slopeRad) > 1e-4 ? (Math.sin(Math.abs(slopeRad)) * padHalfL + padH * 0.5) : 0;

    if (siteContainer) {
      siteContainer.rotation.z = -slopeRad;
      siteContainer.position.y = slopeLiftY;
      applied = true;
    }

    // Hide any discrete static wedge built at another angle, and show our 60 FPS solid 3D DynamicSlopeWedge3D!
    const builtDeg = Number(dunnageGroup.userData?.lastSiteConfig?.slopeDeg) || 0;
    const hideStaleWedge = Math.abs(safeDeg - builtDeg) > 0.08 || Math.abs(safeDeg) <= 0.05;
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (ch && ch !== siteContainer && ch.isMesh && !ch.userData?.isDynamicSlopeWedge) {
        ch.visible = !hideStaleWedge;
      }
    }

    if (typeof dunnageGroup.add === 'function') {
      const wedge = ensureDynamicSlopeWedge(dunnageGroup);
      const showDyn = Math.abs(safeDeg) > 0.05 && hideStaleWedge;
      wedge.visible = showDyn;
      if (showDyn) {
        const riseH = Math.max(0.02, Math.sin(Math.abs(slopeRad)) * padHalfL * 2);
        const spanL = Math.max(2.0, Math.cos(Math.abs(slopeRad)) * padHalfL * 2);
        wedge.scale.set(spanL, riseH, padHalfW * 2);
        wedge.rotation.y = safeDeg >= 0 ? 0 : Math.PI;
        wedge.position.set(0, 0.002, 0);
      }
    }

    if (profile) { profile.slopeRad = slopeRad; profile.slopeLiftY = slopeLiftY; }
  }

  if (state?.poseLock && typeof applyLockedPose === 'function') applyLockedPose();
  if (typeof window !== 'undefined' && typeof window.updateCargoGroundAngleIndicator3D === 'function') {
    window.updateCargoGroundAngleIndicator3D();
  }
  if (syncUi && typeof document !== 'undefined') {
    const rngSlope = document.getElementById('rng-ground-slope');
    if (rngSlope) rngSlope.value = String(Math.round(safeDeg * 10) / 10);
    const valSlope = document.getElementById('val-ground-slope');
    if (valSlope) valSlope.textContent = `${safeDeg.toFixed(1)}°`;
  }

  return { applied, angleDeg: safeDeg, slopeRad, slopeLiftY, rebuiltGeometry: false };
}
