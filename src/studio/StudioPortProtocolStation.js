// @purpose: Trạm 4 Xưởng /studio/ — Gắn cổng nối Lego PORT_* (MALE/FEMALE, pullAxis, bearingRadiusMm, pinDiaMm/holeDiaMm, wllT) & kiểm tra ghép 0mm xuyên qua PortCompatibilityEngine

import * as THREE from 'three';
import { PORT_TYPES, PORT_GENDERS } from '../core/AssetManifestSchema.js';
import { evaluatePortConnection } from '../core/PortCompatibilityEngine.js';

export function renderPortVisuals(portGroup, manifest) {
  while (portGroup.children.length) {
    const ch = portGroup.children.pop();
    ch.geometry?.dispose?.();
    ch.material?.dispose?.();
  }
  (manifest.ports || []).forEach((p) => {
    const color = p.gender === 'MALE' ? 0xf59e0b : (p.gender === 'FEMALE' ? 0x10b981 : 0x38bdf8);
    const radius = Math.max(0.035, ((p.bearingRadiusMm || 25) / 1000) * 1.4);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, radius * 0.25, 10, 20),
      new THREE.MeshBasicMaterial({ color })
    );
    ring.name = p.id;
    ring.position.set(p.position[0] || 0, p.position[1] || 0, p.position[2] || 0);
    portGroup.add(ring);
  });
}

export function renderStation4Ports(container, ctx) {
  const m = ctx.manifest;
  container.innerHTML = `
    <div class="studio-card">
      <h3>4A. Thêm cổng nối Lego PORT_*</h3>
      <div class="studio-grid-2">
        <label>Mã cổng <input id="st4-id" type="text" value="PORT_LP${m.ports.length + 1}" /></label>
        <label>WLL (T) <input id="st4-wll" type="number" step="0.5" min="0.5" value="25" /></label>
        <label>Loại khớp
          <select id="st4-type">${PORT_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}</select>
        </label>
        <label>Giới tính (Gender)
          <select id="st4-gender">${PORT_GENDERS.map((g) => `<option value="${g}">${g}</option>`).join('')}</select>
        </label>
        <label>Bán kính tiếp xúc (mm) <input id="st4-rad" type="number" step="0.5" min="1" value="25.5" /></label>
        <label>Ø Chốt/Lỗ (mm) <input id="st4-dia" type="number" step="0.5" min="1" value="58" /></label>
      </div>
      <div class="studio-grid-3">
        <label>X (m) <input id="st4-px" type="number" step="0.05" value="0" /></label>
        <label>Y (m) <input id="st4-py" type="number" step="0.05" value="${(m.dimensionsSI.H || 2).toFixed(2)}" /></label>
        <label>Z (m) <input id="st4-pz" type="number" step="0.05" value="0" /></label>
      </div>
      <div class="studio-row">
        <button type="button" id="st4-add-port" class="studio-btn emerald">+ Gắn PORT_*</button>
        <button type="button" id="st4-test-mate" class="studio-btn amber">🔗 Thử ghép Ma ní 25T</button>
      </div>
      <div id="st4-mate-result" style="font-size:10.5px;color:#cbd5e1;"></div>
    </div>
    <div class="studio-card">
      <h3>4B. Danh sách cổng (${m.ports.length})</h3>
      <div id="st4-port-list" class="studio-kv-grid"></div>
    </div>
  `;

  const listEl = container.querySelector('#st4-port-list');
  const mateResEl = container.querySelector('#st4-mate-result');

  // Enable live 3D Raycast click on mesh surface to pick exact PORT_* coordinates
  ctx.setRaycastPortCallback?.((hit) => {
    const p = hit.point;
    container.querySelector('#st4-px').value = p.x.toFixed(3);
    container.querySelector('#st4-py').value = p.y.toFixed(3);
    container.querySelector('#st4-pz').value = p.z.toFixed(3);
    ctx.setStatus(`🎯 Raycast chọn tọa độ [${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)}] m — bấm "+ Gắn PORT_*"`);
  });

  const renderList = () => {
    renderPortVisuals(ctx.portGroup, m);
    listEl.innerHTML = m.ports.map((p, idx) => `
      <div class="studio-list-item">
        <span><b>${p.id}</b> · ${p.type} (${p.gender}) · ${p.wllT}T</span>
        <button type="button" data-del-port="${idx}" class="studio-btn danger">✕</button>
      </div>
    `).join('');
    listEl.querySelectorAll('[data-del-port]').forEach((b) => {
      b.addEventListener('click', () => {
        if (m.ports.length <= 1) return;
        m.ports.splice(Number(b.dataset.delPort), 1);
        ctx.syncRightPanel();
        renderList();
      });
    });
  };

  container.querySelector('#st4-add-port').addEventListener('click', () => {
    const rawId = container.querySelector('#st4-id').value.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
    const id = rawId.startsWith('PORT_') ? rawId : `PORT_${rawId || m.ports.length + 1}`;
    const gender = container.querySelector('#st4-gender').value;
    const dia = Math.max(1, parseFloat(container.querySelector('#st4-dia').value) || 56);
    const port = {
      id,
      type: container.querySelector('#st4-type').value,
      gender,
      position: [
        parseFloat(container.querySelector('#st4-px').value) || 0,
        parseFloat(container.querySelector('#st4-py').value) || 0,
        parseFloat(container.querySelector('#st4-pz').value) || 0
      ],
      pullAxis: [0, 1, 0],
      bearingRadiusMm: Math.max(0, parseFloat(container.querySelector('#st4-rad').value) || 25),
      ...(gender === 'MALE' ? { pinDiaMm: dia } : { holeDiaMm: dia }),
      wllT: Math.max(0.5, parseFloat(container.querySelector('#st4-wll').value) || 25),
      jointType: 'ball_socket'
    };
    m.ports.push(port);
    container.querySelector('#st4-id').value = `PORT_LP${m.ports.length + 1}`;
    ctx.syncRightPanel();
    renderList();
    ctx.setStatus(`Đã gắn ${port.id}`);
  });

  container.querySelector('#st4-test-mate').addEventListener('click', () => {
    const samplePin25t = { id: 'PORT_REF_PIN', type: 'SHACKLE_PIN', gender: 'MALE', pinDiaMm: 51, bearingRadiusMm: 25.5, wllT: 25 };
    const target = m.ports[0];
    const res = evaluatePortConnection(samplePin25t, target, { expectedLoadT: Math.min(18, (m.massKg || 1000) / 1000) });
    mateResEl.innerHTML = res.compatible
      ? `<span class="studio-ok">✅ KHỚP 0mm XUYÊN:</span> rA+rB = ${(res.contactOffsetM * 1000).toFixed(1)}mm · Khe chốt-lỗ = ${res.clearanceMm ?? '—'}mm`
      : `<span class="studio-err">❌ KHÔNG KHỚP:</span> ${res.reasons.join('; ')}`;
  });

  renderList();
}
