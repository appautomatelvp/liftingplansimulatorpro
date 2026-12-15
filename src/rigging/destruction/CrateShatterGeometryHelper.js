// @purpose: Hình học PBR tách gọn cho hiệu ứng vỡ thùng gỗ: hạt bụi mùn cưa mềm radial-gradient, ván gãy chéo ExtrudeGeometry và cụm máy bơm-mô-tơ công nghiệp trên đế thép skid (SafeLift3D v7.3B)
import * as THREE from 'three';

export function createSoftDustTexture() {
  if (typeof document === 'undefined') return null;
  const cvs = document.createElement('canvas'); cvs.width = 64; cvs.height = 64;
  const ctx = cvs.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(205, 175, 132, 0.90)');
  g.addColorStop(0.5, 'rgba(195, 172, 142, 0.45)');
  g.addColorStop(1, 'rgba(185, 168, 148, 0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cvs); tex.needsUpdate = true;
  return tex;
}

export function createJaggedPlankGeo(len, thick, width, skewA, skewB) {
  const sh = new THREE.Shape();
  const hl = len * 0.5, hw = width * 0.5;
  sh.moveTo(-hl, -hw);
  sh.lineTo(hl - skewA, -hw);
  sh.lineTo(hl, -hw * 0.15);
  sh.lineTo(hl - skewB, hw);
  sh.lineTo(-hl + skewB * 0.7, hw);
  sh.lineTo(-hl, hw * 0.2);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false });
  geo.rotateX(-Math.PI * 0.5);
  geo.center();
  return geo;
}

export function buildInternalPumpMotorSkid(L, W, H) {
  const g = new THREE.Group(); g.name = 'CrateInternalMachinery';
  const iL = Math.max(1.4, L * 0.72), iW = Math.max(1.0, W * 0.66), iH = Math.max(0.95, H * 0.66);
  const skidMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.78 });
  const motorMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.68 });
  const pumpMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.44, metalness: 0.74 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.92 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.48, metalness: 0.62 });

  const skidH = iH * 0.14, baseY = -iH * 0.5 + skidH * 0.5;
  const skid = new THREE.Mesh(new THREE.BoxGeometry(iL, skidH, iW), skidMat);
  skid.position.y = baseY; skid.castShadow = true; skid.receiveShadow = true; g.add(skid);

  // Ribbed industrial electric motor body (left half)
  const motorR = Math.min(iH * 0.34, iW * 0.34), motorLen = iL * 0.46, axisY = baseY + skidH * 0.5 + motorR + 0.04;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(motorR, motorR, motorLen, 24), motorMat);
  motor.rotation.z = Math.PI * 0.5; motor.position.set(-iL * 0.18, axisY, 0); motor.castShadow = true; g.add(motor);
  for (let f = 0; f < 7; f++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(motorLen * 0.86, motorR * 2.12, 0.025), motorMat);
    fin.position.set(-iL * 0.18, axisY, 0); fin.rotation.x = (f / 7) * Math.PI; g.add(fin);
  }
  const jBox = new THREE.Mesh(new THREE.BoxGeometry(motorLen * 0.36, motorR * 0.52, motorR * 0.62), boxMat);
  jBox.position.set(-iL * 0.18, axisY + motorR + motorR * 0.22, 0); jBox.castShadow = true; g.add(jBox);

  // Coupling shaft + centrifugal pump volute & bolted flange (right half)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(motorR * 0.26, motorR * 0.26, iL * 0.22, 16), steelMat);
  shaft.rotation.z = Math.PI * 0.5; shaft.position.set(iL * 0.10, axisY, 0); g.add(shaft);
  const volute = new THREE.Mesh(new THREE.CylinderGeometry(motorR * 0.92, motorR * 0.92, iL * 0.24, 24), pumpMat);
  volute.rotation.z = Math.PI * 0.5; volute.position.set(iL * 0.28, axisY, 0); volute.castShadow = true; g.add(volute);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(motorR * 0.62, motorR * 0.62, 0.07, 20), steelMat);
  flange.rotation.z = Math.PI * 0.5; flange.position.set(iL * 0.42, axisY, 0); g.add(flange);
  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 6), steelMat);
    bolt.rotation.z = Math.PI * 0.5;
    bolt.position.set(iL * 0.425, axisY + Math.cos(ang) * motorR * 0.46, Math.sin(ang) * motorR * 0.46);
    g.add(bolt);
  }
  const disch = new THREE.Mesh(new THREE.CylinderGeometry(motorR * 0.28, motorR * 0.32, motorR * 0.85, 16), pumpMat);
  disch.position.set(iL * 0.28, axisY + motorR * 0.92, 0); g.add(disch);
  g.userData.halfY = iH * 0.5;
  return g;
}
