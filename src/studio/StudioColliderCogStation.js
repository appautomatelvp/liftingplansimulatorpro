// @purpose: Trạm 3 Xưởng /studio/ — Tự động gợi ý khối va chạm ghép COLLIDER_* (Box/Cylinder/Capsule) bán trong suốt, chỉnh khối lượng SI & đặt quả cầu CoG 3 trục

import * as THREE from 'three';

export function renderColliderVisuals(colliderGroup, manifest) {
  while (colliderGroup.children.length) {
    const ch = colliderGroup.children.pop();
    ch.geometry?.dispose?.();
    ch.material?.dispose?.();
  }
  const mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.72
  });
  (manifest.colliders || []).forEach((c) => {
    let geo;
    if (c.shape === 'cylinder') {
      geo = new THREE.CylinderGeometry(c.size[0] || 0.3, c.size[0] || 0.3, c.size[1] || 1.0, 16);
    } else if (c.shape === 'capsule') {
      geo = new THREE.CapsuleGeometry(c.size[0] || 0.25, Math.max(0.05, (c.size[1] || 0.8) - (c.size[0] || 0.25) * 2), 6, 12);
    } else {
      geo = new THREE.BoxGeometry(c.size[0] || 1, c.size[1] || 1, c.size[2] || 1);
    }
    const mesh = new THREE.Mesh(geo, mat.clone());
    mesh.name = c.id;
    mesh.position.set(c.center[0] || 0, c.center[1] || 0, c.center[2] || 0);
    if (Array.isArray(c.rotationEuler)) {
      mesh.rotation.set(c.rotationEuler[0] || 0, c.rotationEuler[1] || 0, c.rotationEuler[2] || 0);
    }
    colliderGroup.add(mesh);
  });
}

export function renderStation3Colliders(container, ctx) {
  const m = ctx.manifest;
  container.innerHTML = `
    <div class="studio-card">
      <h3>3A. Khối lượng &amp; Trọng tâm CoG (SI)</h3>
      <div class="studio-grid-2">
        <label>Khối lượng (kg) <input id="st3-mass" type="number" step="10" min="0.1" value="${m.massKg}" /></label>
        <label>WLL (T, nếu phụ kiện) <input id="st3-wll" type="number" step="0.5" min="0" value="${m.wllT || 0}" /></label>
      </div>
      <div class="studio-grid-3">
        <label>CoG X (m) <input id="st3-cog-x" type="number" step="0.05" value="${m.cogLocal[0]}" /></label>
        <label>CoG Y (m) <input id="st3-cog-y" type="number" step="0.05" value="${m.cogLocal[1]}" /></label>
        <label>CoG Z (m) <input id="st3-cog-z" type="number" step="0.05" value="${m.cogLocal[2]}" /></label>
      </div>
    </div>
    <div class="studio-card">
      <h3>3B. Khối va chạm ghép COLLIDER_*</h3>
      <div class="studio-row">
        <button type="button" id="st3-auto-col" class="studio-btn amber">⚡ Tự bọc theo Mesh</button>
        <button type="button" id="st3-add-box" class="studio-btn">+ Box</button>
        <button type="button" id="st3-add-cyl" class="studio-btn">+ Cylinder</button>
      </div>
      <div id="st3-col-list" class="studio-kv-grid"></div>
    </div>
  `;

  const syncCog = () => {
    m.massKg = Math.max(0.1, parseFloat(container.querySelector('#st3-mass').value) || m.massKg);
    const wll = parseFloat(container.querySelector('#st3-wll').value);
    if (Number.isFinite(wll) && wll > 0) m.wllT = wll;
    else delete m.wllT;
    m.cogLocal = [
      parseFloat(container.querySelector('#st3-cog-x').value) || 0,
      parseFloat(container.querySelector('#st3-cog-y').value) || 0,
      parseFloat(container.querySelector('#st3-cog-z').value) || 0
    ];
    ctx.syncCogMarker();
    ctx.syncRightPanel();
  };

  ['#st3-mass', '#st3-wll', '#st3-cog-x', '#st3-cog-y', '#st3-cog-z'].forEach((sel) => {
    container.querySelector(sel).addEventListener('input', syncCog);
  });

  const listEl = container.querySelector('#st3-col-list');
  const renderList = () => {
    renderColliderVisuals(ctx.colliderGroup, m);
    listEl.innerHTML = m.colliders.map((c, idx) => `
      <div class="studio-list-item">
        <span><b>${c.id}</b> · ${c.shape} (${c.size.map((v) => Number(v).toFixed(2)).join('×')}m)</span>
        <div class="studio-row">
          <button type="button" data-gizmo-col="${idx}" class="studio-btn amber" title="Kéo bằng TransformControls">🎯</button>
          <button type="button" data-del-col="${idx}" class="studio-btn danger">✕</button>
        </div>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-gizmo-col]').forEach((b) => {
      b.addEventListener('click', () => {
        const idx = Number(b.dataset.gizmoCol);
        const mesh = ctx.colliderGroup.children[idx];
        const col = m.colliders[idx];
        if (!mesh || !col || !ctx.attachTransform) return;
        ctx.attachTransform(mesh, 'translate', () => {
          col.center = [Number(mesh.position.x.toFixed(3)), Number(mesh.position.y.toFixed(3)), Number(mesh.position.z.toFixed(3))];
          ctx.syncRightPanel();
        });
        ctx.setStatus(`Đang kéo ${col.id} bằng TransformControls`);
      });
    });
    listEl.querySelectorAll('[data-del-col]').forEach((b) => {
      b.addEventListener('click', () => {
        if (m.colliders.length <= 1) return;
        ctx.detachTransform?.();
        m.colliders.splice(Number(b.dataset.delCol), 1);
        ctx.syncRightPanel();
        renderList();
      });
    });
  };

  container.querySelector('#st3-auto-col').addEventListener('click', () => {
    const root = ctx.getAssetRoot();
    if (!root) return;
    const box = new THREE.Box3().setFromObject(root);
    const sz = new THREE.Vector3();
    const ctr = new THREE.Vector3();
    box.getSize(sz);
    box.getCenter(ctr);
    m.colliders = [{
      id: 'COLLIDER_AUTO_MAIN',
      shape: 'box',
      center: [Number(ctr.x.toFixed(3)), Number(ctr.y.toFixed(3)), Number(ctr.z.toFixed(3))],
      rotationEuler: [0, 0, 0],
      size: [Math.max(0.05, Number(sz.x.toFixed(3))), Math.max(0.05, Number(sz.y.toFixed(3))), Math.max(0.05, Number(sz.z.toFixed(3)))],
      materialClass: 'forged_steel'
    }];
    ctx.syncRightPanel();
    renderList();
    ctx.setStatus('Đã tự động tạo COLLIDER_AUTO_MAIN theo biên 3D');
  });

  container.querySelector('#st3-add-box').addEventListener('click', () => {
    m.colliders.push({
      id: `COLLIDER_BOX_${m.colliders.length + 1}`,
      shape: 'box',
      center: [0, m.dimensionsSI.H * 0.5, 0],
      rotationEuler: [0, 0, 0],
      size: [1.0, 1.0, 1.0],
      materialClass: 'sheet_steel'
    });
    ctx.syncRightPanel();
    renderList();
  });

  container.querySelector('#st3-add-cyl').addEventListener('click', () => {
    m.colliders.push({
      id: `COLLIDER_CYL_${m.colliders.length + 1}`,
      shape: 'cylinder',
      center: [0, m.dimensionsSI.H * 0.75, 0],
      rotationEuler: [0, 0, Math.PI / 2],
      size: [0.4, 2.0],
      materialClass: 'sheet_steel'
    });
    ctx.syncRightPanel();
    renderList();
  });

  renderList();
}
