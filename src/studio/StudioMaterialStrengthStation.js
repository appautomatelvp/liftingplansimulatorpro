// @purpose: Trạm 2 Xưởng /studio/ — Gán thẻ vật liệu cơ học PBR & độ bền (forged_steel, sheet_steel/dent_*, brittle_part/fragile_*, wood, rubber, webbing)

import { MATERIAL_CLASSES } from '../core/AssetManifestSchema.js';

const MATERIAL_PRESETS = {
  forged_steel: { yieldStrengthMPa: 450, deformable: false, detachable: false, color: 0x94a3b8, metalness: 0.78, roughness: 0.30 },
  sheet_steel: { yieldStrengthMPa: 180, deformable: true, detachable: false, color: 0x64748b, metalness: 0.55, roughness: 0.42 },
  brittle_part: { yieldStrengthMPa: 45, breakForceT: 0.25, deformable: false, detachable: true, color: 0xd97706, metalness: 0.1, roughness: 0.25 },
  wood: { yieldStrengthMPa: 60, deformable: true, detachable: false, color: 0xa16207, metalness: 0.0, roughness: 0.82 },
  rubber: { yieldStrengthMPa: 25, deformable: true, detachable: false, color: 0x1e293b, metalness: 0.0, roughness: 0.90 },
  webbing: { yieldStrengthMPa: 80, deformable: false, detachable: false, color: 0x10b981, metalness: 0.0, roughness: 0.85 },
  concrete: { yieldStrengthMPa: 260, deformable: false, detachable: false, color: 0x9ca3af, metalness: 0.0, roughness: 0.88 }
};

export function renderStation2Materials(container, ctx) {
  const meshes = [];
  const root = ctx.getAssetRoot();
  if (root) {
    root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  }

  container.innerHTML = `
    <div class="studio-card">
      <h3>2A. Chọn lưới con (Sub-Mesh)</h3>
      <label>Mesh đang gán thẻ
        <select id="st2-mesh-sel">
          ${meshes.map((m, i) => `<option value="${i}">${m.name || `mesh_${i}`}</option>`).join('') || '<option value="-1">(Chưa có mesh)</option>'}
        </select>
      </label>
      <label>Nhóm vật liệu kỹ thuật
        <select id="st2-mat-class">
          ${MATERIAL_CLASSES.map((c) => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </label>
      <div class="studio-grid-2">
        <label>Giới hạn chảy σy (MPa) <input id="st2-yield" type="number" min="1" value="450" /></label>
        <label>Lực gãy F_break (T) <input id="st2-break" type="number" step="0.05" min="0" value="0" /></label>
      </div>
      <div class="studio-row">
        <button type="button" id="st2-apply-mat" class="studio-btn amber">🎨 Gán vật liệu &amp; độ bền</button>
      </div>
    </div>
    <div class="studio-card">
      <h3>2B. Danh sách thẻ đã gán (${ctx.manifest.materialOverrides.length})</h3>
      <div id="st2-override-list" class="studio-kv-grid"></div>
    </div>
  `;

  const classSel = container.querySelector('#st2-mat-class');
  const yieldInp = container.querySelector('#st2-yield');
  const breakInp = container.querySelector('#st2-break');
  const listEl = container.querySelector('#st2-override-list');

  const syncPresetInputs = () => {
    const p = MATERIAL_PRESETS[classSel.value] || MATERIAL_PRESETS.forged_steel;
    yieldInp.value = String(p.yieldStrengthMPa);
    breakInp.value = String(p.breakForceT || 0);
  };
  classSel.addEventListener('change', syncPresetInputs);

  const renderList = () => {
    listEl.innerHTML = ctx.manifest.materialOverrides.length
      ? ctx.manifest.materialOverrides.map((o, idx) => `
          <div class="studio-list-item">
            <span><b>${o.meshPattern}</b> · ${o.materialClass} (${o.yieldStrengthMPa || '—'} MPa)</span>
            <button type="button" data-del-mat="${idx}" class="studio-btn danger">✕</button>
          </div>
        `).join('')
      : '<div style="color:#94a3b8;font-size:10.5px;">Chưa gán override nào (dùng mặc định thép).</div>';

    listEl.querySelectorAll('[data-del-mat]').forEach((b) => {
      b.addEventListener('click', () => {
        ctx.manifest.materialOverrides.splice(Number(b.dataset.delMat), 1);
        ctx.syncRightPanel();
        renderList();
      });
    });
  };

  container.querySelector('#st2-apply-mat').addEventListener('click', () => {
    const idx = Number(container.querySelector('#st2-mesh-sel').value);
    const mesh = meshes[idx];
    if (!mesh) return;
    const matClass = classSel.value;
    const preset = MATERIAL_PRESETS[matClass] || MATERIAL_PRESETS.forged_steel;
    const yieldVal = Math.max(1, parseFloat(yieldInp.value) || preset.yieldStrengthMPa);
    const breakVal = Math.max(0, parseFloat(breakInp.value) || 0);

    const entry = {
      meshPattern: mesh.name || `mesh_${idx}`,
      materialClass: matClass,
      yieldStrengthMPa: yieldVal,
      deformable: Boolean(preset.deformable),
      detachable: Boolean(preset.detachable),
      ...(breakVal > 0 ? { breakForceT: breakVal } : {})
    };
    const exist = ctx.manifest.materialOverrides.findIndex((o) => o.meshPattern === entry.meshPattern);
    if (exist >= 0) ctx.manifest.materialOverrides[exist] = entry;
    else ctx.manifest.materialOverrides.push(entry);

    if (mesh.material?.color) {
      mesh.material.color.setHex(preset.color);
      if ('metalness' in mesh.material) mesh.material.metalness = preset.metalness;
      if ('roughness' in mesh.material) mesh.material.roughness = preset.roughness;
      mesh.material.needsUpdate = true;
    }
    ctx.syncRightPanel();
    renderList();
    ctx.setStatus(`Đã gán ${matClass} cho ${entry.meshPattern}`);
  });

  syncPresetInputs();
  renderList();
}
