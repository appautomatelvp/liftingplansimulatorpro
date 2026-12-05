// @purpose: Khay kéo thả điểm nâng (Drag & Drop / Chấm gắn 3D Raycaster) tạo tai cẩu 3D hữu hình 0mm vuông góc bề mặt, kéo trượt TransformControls và nhân 4 góc đối xứng trong /studio/

import * as THREE from 'three';

export const STUDIO_PORT_PALETTE = [
  {
    type: 'PADEYE_HOLE', gender: 'FEMALE', label: 'Tai cẩu hàn', sub: 'PADEYE_HOLE',
    dia: 58, rad: 25.5, wllT: 25,
    svg: '<svg viewBox="0 0 32 32" fill="none"><path d="M7 25V15C7 9.5 11 6 16 6C21 6 25 9.5 25 15V25" fill="#f59e0b" fill-opacity="0.28" stroke="#f59e0b" stroke-width="2.2"/><circle cx="16" cy="14.5" r="4" stroke="#0f172a" stroke-width="2" fill="#e5e9ef"/><line x1="4" y1="25.5" x2="28" y2="25.5" stroke="#64748b" stroke-width="2.6"/></svg>'
  },
  {
    type: 'SHACKLE_PIN', gender: 'MALE', label: 'Chốt Ma ní', sub: 'SHACKLE_PIN',
    dia: 51, rad: 25.5, wllT: 25,
    svg: '<svg viewBox="0 0 32 32" fill="none"><path d="M10 22C7 18.5 7 11 10.5 7.5C13.5 4.8 18.5 4.8 21.5 7.5C25 11 25 18.5 22 22" stroke="#64748b" stroke-width="2.6"/><line x1="6.5" y1="23" x2="25.5" y2="23" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/></svg>'
  },
  {
    type: 'HOOK_SADDLE', gender: 'FEMALE', label: 'Khuyên / Móc đỉnh', sub: 'HOOK_SADDLE',
    dia: 72, rad: 35, wllT: 35,
    svg: '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="8" r="3.6" stroke="#f59e0b" stroke-width="2.2"/><path d="M16 11.8V15C16 16.5 20.5 17.8 20.5 21.8C20.5 25.5 17.8 28 14.5 28C11.5 28 10 25.6 10.6 23" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round"/></svg>'
  },
  {
    type: 'ISO_CORNER_CASTING', gender: 'FEMALE', label: 'Gù góc ISO', sub: 'ISO_CORNER_CASTING',
    dia: 63, rad: 28, wllT: 30,
    svg: '<svg viewBox="0 0 32 32" fill="none"><rect x="6" y="7" width="20" height="18" rx="2.5" fill="#0ea5e9" fill-opacity="0.22" stroke="#0284c7" stroke-width="2.2"/><ellipse cx="16" cy="16" rx="5.5" ry="3.5" fill="#0f172a"/></svg>'
  }
];

const UP_VEC = new THREE.Vector3(0, 1, 0);

export function buildTangiblePortMesh(port, isSelected = false) {
  const group = new THREE.Group();
  group.name = port.id;
  group.userData.portId = port.id;

  const scale = Math.max(0.75, Math.min(1.8, ((port.bearingRadiusMm || 25.5) / 25.5)));
  const accent = isSelected ? 0x22d3ee : (port.gender === 'MALE' ? 0xf97316 : 0xf59e0b);
  const plateMat = new THREE.MeshStandardMaterial({
    color: accent, metalness: 0.55, roughness: 0.32,
    emissive: isSelected ? 0x0891b2 : 0x78350f, emissiveIntensity: isSelected ? 0.35 : 0.12
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.2, roughness: 0.85 });

  // Flush base weld pad seated at y = 0 (0mm penetration)
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.03 * scale, 0.14 * scale), baseMat);
  base.position.y = 0.015 * scale;
  group.add(base);

  // Welded pad-eye ear plate + pin hole
  const ear = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 0.22 * scale, 0.045 * scale), plateMat);
  ear.position.y = 0.13 * scale;
  group.add(ear);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.09 * scale, 0.046 * scale, 18), plateMat);
  cap.rotation.x = Math.PI * 0.5;
  cap.position.y = 0.23 * scale;
  group.add(cap);

  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * scale, 0.042 * scale, 0.056 * scale, 14), holeMat);
  hole.rotation.x = Math.PI * 0.5;
  hole.position.y = 0.23 * scale;
  group.add(hole);

  // Cyan pull-axis direction arrow
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0x14b8a6 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * scale, 0.013 * scale, 0.26 * scale, 8), arrowMat);
  shaft.position.y = 0.43 * scale;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.042 * scale, 0.11 * scale, 10), arrowMat);
  cone.position.y = 0.59 * scale;
  group.add(shaft, cone);

  const ax = Array.isArray(port.pullAxis) && port.pullAxis.length === 3
    ? new THREE.Vector3(port.pullAxis[0], port.pullAxis[1], port.pullAxis[2]).normalize()
    : UP_VEC.clone();
  if (ax.lengthSq() > 0.001) {
    if (ax.dot(UP_VEC) < -0.999) group.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
    else group.quaternion.setFromUnitVectors(UP_VEC, ax);
  }
  group.position.set(port.position[0] || 0, port.position[1] || 0, port.position[2] || 0);
  group.traverse((ch) => { ch.userData.portId = port.id; });
  return group;
}

export function createPortFromPalette(type, point, normal, existingPorts = []) {
  const tpl = STUDIO_PORT_PALETTE.find((p) => p.type === type) || STUDIO_PORT_PALETTE[0];
  const n = normal && normal.lengthSq?.() > 0.001 ? normal.clone().normalize() : UP_VEC.clone();
  const nextNum = existingPorts.length + 1;
  let id = `PORT_LP${nextNum}`;
  while (existingPorts.some((p) => p.id === id)) id = `PORT_LP${existingPorts.length + Math.floor(Math.random() * 90 + 10)}`;
  return {
    id,
    type: tpl.type,
    gender: tpl.gender,
    position: [Number(point.x.toFixed(3)), Number(point.y.toFixed(3)), Number(point.z.toFixed(3))],
    pullAxis: [Number(n.x.toFixed(3)), Number(n.y.toFixed(3)), Number(n.z.toFixed(3))],
    bearingRadiusMm: tpl.rad,
    ...(tpl.gender === 'MALE' ? { pinDiaMm: tpl.dia } : { holeDiaMm: tpl.dia }),
    wllT: tpl.wllT,
    jointType: 'ball_socket'
  };
}

export function mirrorPortsByMode(manifest, sourceIdx, mode) {
  const src = manifest.ports?.[sourceIdx];
  if (!src) return 0;
  const cx = Number(manifest.cogLocal?.[0]) || 0;
  const cz = Number(manifest.cogLocal?.[2]) || 0;
  const dx = (src.position[0] || 0) - cx;
  const dy = src.position[1] || 0;
  const dz = (src.position[2] || 0) - cz;
  const ax = src.pullAxis || [0, 1, 0];

  const targets = mode === 'x'
    ? [[cx - dx, dy, cz + dz, -ax[0], ax[1], ax[2]]]
    : mode === 'z'
      ? [[cx + dx, dy, cz - dz, ax[0], ax[1], -ax[2]]]
      : [
          [cx - dx, dy, cz + dz, -ax[0], ax[1], ax[2]],
          [cx + dx, dy, cz - dz, ax[0], ax[1], -ax[2]],
          [cx - dx, dy, cz - dz, -ax[0], ax[1], -ax[2]]
        ];

  let added = 0;
  targets.forEach(([x, y, z, nx, ny, nz]) => {
    const rx = Number(x.toFixed(3)), ry = Number(y.toFixed(3)), rz = Number(z.toFixed(3));
    const dup = manifest.ports.some((p) =>
      Math.hypot((p.position[0] || 0) - rx, (p.position[1] || 0) - ry, (p.position[2] || 0) - rz) < 0.05
    );
    if (dup) return;
    let idx = manifest.ports.length + 1;
    let id = `PORT_LP${idx}`;
    while (manifest.ports.some((p) => p.id === id)) { idx++; id = `PORT_LP${idx}`; }
    manifest.ports.push({
      ...JSON.parse(JSON.stringify(src)),
      id,
      position: [rx, ry, rz],
      pullAxis: [Number(nx.toFixed(3)), Number(ny.toFixed(3)), Number(nz.toFixed(3))]
    });
    added++;
  });
  return added;
}

export function bindStudioPortDragAttach(container, ctx, { getSelectedIndex, setSelectedIndex, onPortsChanged }) {
  let stampMode = false;
  let activeType = STUDIO_PORT_PALETTE[0].type;

  const syncPaletteUi = () => {
    container.querySelectorAll('[data-palette-type]').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.paletteType === activeType);
    });
    const btnStamp = container.querySelector('#st-port-stamp-toggle');
    if (btnStamp) {
      btnStamp.classList.toggle('amber', stampMode);
      btnStamp.textContent = stampMode ? '📍 Đang chấm gắn 3D (Bấm để tắt)' : '📍 Chấm gắn trên mặt 3D';
    }
  };

  const attachAtHit = (type, hit) => {
    if (!hit?.point) return null;
    let normal = UP_VEC.clone();
    if (hit.face?.normal && hit.object) {
      const nMat = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
      normal = hit.face.normal.clone().applyMatrix3(nMat).normalize();
    }
    const port = createPortFromPalette(type, hit.point, normal, ctx.manifest.ports);
    ctx.manifest.ports.push(port);
    setSelectedIndex(ctx.manifest.ports.length - 1);
    onPortsChanged(`✅ Đã gắn ${port.id} (${type}) khít 0mm tại [${port.position.join(', ')}] m`);
    return port;
  };

  container.querySelectorAll('[data-palette-type]').forEach((card) => {
    card.addEventListener('click', () => { activeType = card.dataset.paletteType; syncPaletteUi(); });
    card.addEventListener('dragstart', (ev) => {
      activeType = card.dataset.paletteType;
      syncPaletteUi();
      ev.dataTransfer?.setData('text/plain', activeType);
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy';
    });
  });

  container.querySelector('#st-port-stamp-toggle')?.addEventListener('click', () => {
    stampMode = !stampMode;
    syncPaletteUi();
    ctx.setStatus(stampMode ? `📍 Click lên bề mặt 3D để gắn ${activeType}` : 'Đã tắt chế độ chấm gắn 3D');
  });

  const bindSym = (id, mode, label) => {
    container.querySelector(id)?.addEventListener('click', () => {
      const added = mirrorPortsByMode(ctx.manifest, getSelectedIndex(), mode);
      onPortsChanged(added > 0 ? `❖ ${label}: đã nhân thêm ${added} điểm đối xứng` : `Các vị trí ${label} đã có điểm nâng`);
    });
  };
  bindSym('#st-sym-x', 'x', 'Đối xứng X');
  bindSym('#st-sym-z', 'z', 'Đối xứng Z');
  bindSym('#st-sym-4', 'quad', 'Nhân 4 góc đối xứng');

  // Wire canvas Drag-and-Drop + Click-to-Stamp / Click-to-Select-Port
  const canvas = ctx.rendererDomElement;
  const onDragOver = (ev) => { ev.preventDefault(); if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy'; };
  const onDrop = (ev) => {
    ev.preventDefault();
    const dropType = ev.dataTransfer?.getData('text/plain') || activeType;
    const hit = ctx.raycastSurface?.(ev.clientX, ev.clientY);
    if (hit) attachAtHit(dropType, hit);
  };
  if (canvas) {
    canvas.addEventListener('dragover', onDragOver);
    canvas.addEventListener('drop', onDrop);
  }

  ctx.setRaycastPortCallback?.((ev) => {
    if (stampMode) {
      const hit = ctx.raycastSurface?.(ev.clientX, ev.clientY);
      if (hit) attachAtHit(activeType, hit);
      return;
    }
    const portHit = ctx.raycastPorts?.(ev.clientX, ev.clientY);
    if (portHit) {
      const idx = ctx.manifest.ports.findIndex((p) => p.id === portHit);
      if (idx >= 0) {
        setSelectedIndex(idx);
        onPortsChanged(`🎯 Đang chọn ${portHit} — kéo trục 3D để trượt chỉnh vị trí`);
      }
    }
  });

  syncPaletteUi();
  return {
    cleanup: () => {
      if (canvas) { canvas.removeEventListener('dragover', onDragOver); canvas.removeEventListener('drop', onDrop); }
    },
    attachAtHit
  };
}
