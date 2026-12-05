// @purpose: Bước 2 Xưởng /studio/ — Khay kéo thả Điểm nâng PORT_* trực quan (SVG), tai cẩu 3D hữu hình, TransformControls trượt 3D, đối xứng 4 góc và kiểm tra khớp 0mm xuyên

import { PORT_TYPES, PORT_GENDERS } from '../core/AssetManifestSchema.js';
import { evaluatePortConnection } from '../core/PortCompatibilityEngine.js';
import {
  STUDIO_PORT_PALETTE,
  buildTangiblePortMesh,
  bindStudioPortDragAttach
} from './StudioPortDragAttach.js';

function disposeObjectTree(obj) {
  obj.traverse((ch) => {
    ch.geometry?.dispose?.();
    if (Array.isArray(ch.material)) ch.material.forEach((m) => m?.dispose?.());
    else ch.material?.dispose?.();
  });
}

export function renderPortVisuals(portGroup, manifest, selectedIndex = -1) {
  while (portGroup.children.length) {
    disposeObjectTree(portGroup.children.pop());
  }
  (manifest.ports || []).forEach((p, idx) => {
    const mesh = buildTangiblePortMesh(p, idx === selectedIndex);
    portGroup.add(mesh);
  });
}

export function renderStation4Ports(container, ctx) {
  const m = ctx.manifest;
  let selectedIdx = m.ports.length > 0 ? 0 : -1;

  container.innerHTML = `
    <div class="studio-card">
      <h3>Khay Điểm Nâng Trực Quan (Kéo thả lên 3D)</h3>
      <div class="studio-palette-grid">
        ${STUDIO_PORT_PALETTE.map((tpl) => `
          <div class="studio-palette-card" draggable="true" data-palette-type="${tpl.type}" title="Kéo thả lên khối 3D hoặc bấm Chấm gắn">
            <span class="studio-palette-svg">${tpl.svg}</span>
            <span class="studio-palette-txt">
              <strong>${tpl.label}</strong>
              <small>${tpl.sub}</small>
            </span>
          </div>
        `).join('')}
      </div>
      <div class="studio-row">
        <button type="button" id="st-port-stamp-toggle" class="studio-btn">📍 Chấm gắn trên mặt 3D</button>
      </div>
      <div class="studio-row">
        <button type="button" id="st-sym-x" class="studio-btn">↔ Đối xứng X</button>
        <button type="button" id="st-sym-z" class="studio-btn">↕ Đối xứng Z</button>
        <button type="button" id="st-sym-4" class="studio-btn amber">❖ Nhân 4 góc đối xứng</button>
      </div>
    </div>

    <div class="studio-card">
      <h3>Thông số &amp; Thêm thủ công PORT_*</h3>
      <div class="studio-grid-2">
        <label>Mã cổng <input id="st4-id" type="text" value="PORT_LP${m.ports.length + 1}" /></label>
        <label>WLL (T) <input id="st4-wll" type="number" step="0.5" min="0.5" value="25" /></label>
      </div>
      <div class="studio-kv-grid">
        <label>Loại khớp
          <select id="st4-type">${PORT_TYPES.map((t) => `<option value="${t}">${t}</option>`).join('')}</select>
        </label>
        <label>Giới tính (Gender)
          <select id="st4-gender">${PORT_GENDERS.map((g) => `<option value="${g}">${g}</option>`).join('')}</select>
        </label>
      </div>
      <div class="studio-grid-2">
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
      <div id="st4-mate-result" class="studio-mate-result"></div>
    </div>

    <div class="studio-card">
      <h3 id="st4-port-list-title">Danh sách điểm nâng (${m.ports.length})</h3>
      <div id="st4-port-list" class="studio-kv-grid"></div>
    </div>
  `;

  const listEl = container.querySelector('#st4-port-list');
  const titleEl = container.querySelector('#st4-port-list-title');
  const mateResEl = container.querySelector('#st4-mate-result');

  const attachGizmoToSelected = () => {
    if (selectedIdx < 0 || selectedIdx >= m.ports.length) {
      ctx.detachTransform();
      return;
    }
    const targetPort = m.ports[selectedIdx];
    const mesh = ctx.portGroup.children.find((ch) => ch.userData?.portId === targetPort.id);
    if (!mesh) return;
    ctx.attachTransform(mesh, 'translate', () => {
      targetPort.position = [
        Number(mesh.position.x.toFixed(3)),
        Number(mesh.position.y.toFixed(3)),
        Number(mesh.position.z.toFixed(3))
      ];
      ctx.syncRightPanel();
      const rowSpan = listEl.querySelector(`[data-port-pos="${selectedIdx}"]`);
      if (rowSpan) rowSpan.textContent = `[${targetPort.position.map((v) => v.toFixed(2)).join(', ')}]`;
    });
  };

  const renderList = (statusMsg = '') => {
    if (selectedIdx >= m.ports.length) selectedIdx = m.ports.length - 1;
    renderPortVisuals(ctx.portGroup, m, selectedIdx);
    if (titleEl) titleEl.textContent = `Danh sách điểm nâng (${m.ports.length})`;
    listEl.innerHTML = m.ports.map((p, idx) => `
      <div class="studio-list-item ${idx === selectedIdx ? 'is-selected' : ''}" data-select-port="${idx}">
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;">
          <b>${p.id}</b> · ${p.type} · ${p.wllT}T
          <small data-port-pos="${idx}" style="display:block;color:var(--st-muted);">[${(p.position || [0, 0, 0]).map((v) => Number(v).toFixed(2)).join(', ')}]</small>
        </span>
        <button type="button" data-del-port="${idx}" class="studio-btn danger">✕</button>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-select-port]').forEach((row) => {
      row.addEventListener('click', (ev) => {
        if (ev.target.closest('[data-del-port]')) return;
        selectedIdx = Number(row.dataset.selectPort);
        renderList(`🎯 Đang chọn ${m.ports[selectedIdx]?.id || ''} — kéo trục 3D để chỉnh`);
      });
    });
    listEl.querySelectorAll('[data-del-port]').forEach((b) => {
      b.addEventListener('click', () => {
        if (m.ports.length <= 1) return;
        m.ports.splice(Number(b.dataset.delPort), 1);
        ctx.syncRightPanel();
        renderList('Đã xóa điểm nâng');
      });
    });
    attachGizmoToSelected();
    ctx.syncRightPanel();
    if (statusMsg) ctx.setStatus(statusMsg);
  };

  const dragApi = bindStudioPortDragAttach(container, ctx, {
    getSelectedIndex: () => selectedIdx,
    setSelectedIndex: (i) => { selectedIdx = i; },
    onPortsChanged: (msg) => renderList(msg)
  });
  ctx.registerStepCleanup?.(dragApi.cleanup);

  container.querySelector('#st4-add-port').addEventListener('click', () => {
    const rawId = container.querySelector('#st4-id').value.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
    const id = rawId.startsWith('PORT_') ? rawId : `PORT_${rawId || m.ports.length + 1}`;
    const gender = container.querySelector('#st4-gender').value;
    const dia = Math.max(1, parseFloat(container.querySelector('#st4-dia').value) || 58);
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
      bearingRadiusMm: Math.max(0, parseFloat(container.querySelector('#st4-rad').value) || 25.5),
      ...(gender === 'MALE' ? { pinDiaMm: dia } : { holeDiaMm: dia }),
      wllT: Math.max(0.5, parseFloat(container.querySelector('#st4-wll').value) || 25),
      jointType: 'ball_socket'
    };
    m.ports.push(port);
    selectedIdx = m.ports.length - 1;
    container.querySelector('#st4-id').value = `PORT_LP${m.ports.length + 1}`;
    renderList(`Đã gắn ${port.id}`);
  });

  container.querySelector('#st4-test-mate').addEventListener('click', () => {
    const samplePin25t = { id: 'PORT_REF_PIN', type: 'SHACKLE_PIN', gender: 'MALE', pinDiaMm: 51, bearingRadiusMm: 25.5, wllT: 25 };
    const target = m.ports[Math.max(0, selectedIdx)] || m.ports[0];
    const res = evaluatePortConnection(samplePin25t, target, { expectedLoadT: Math.min(18, (m.massKg || 1000) / 1000) });
    mateResEl.innerHTML = res.compatible
      ? `<span class="studio-ok">✅ KHỚP 0mm XUYÊN:</span> rA+rB = ${(res.contactOffsetM * 1000).toFixed(1)}mm · Khe chốt-lỗ = ${res.clearanceMm ?? '—'}mm`
      : `<span class="studio-err">❌ KHÔNG KHỚP:</span> ${res.reasons.join('; ')}`;
  });

  renderList();
}
