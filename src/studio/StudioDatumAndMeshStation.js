// @purpose: Trạm 1 Xưởng /studio/ — Nạp phôi .glb từ Neon/máy, xoay trục ±90°, 1-Dimension Master Scale SI, auto-origin & gỡ vết bẩn AI

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function buildReferenceBaseMesh(kind = 'transformer') {
  const group = new THREE.Group();
  if (kind === 'shackle') {
    group.name = 'forged_bow_shackle_25t';
    const steel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.28 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.55, roughness: 0.35 });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 16, 28, Math.PI * 1.35), steel);
    bow.name = 'body_bow';
    bow.position.y = -0.14;
    bow.rotation.z = -Math.PI * 0.175;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0255, 0.22, 20), pinMat);
    pin.name = 'pin_bolt';
    pin.rotation.z = Math.PI / 2;
    pin.position.y = -0.325;
    group.add(bow, pin);
    return group;
  }
  group.name = 'power_transformer_66t';
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.42 });
  const radMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.45 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.1, roughness: 0.22 });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.7, 2.2), tankMat);
  tank.name = 'body_main_tank';
  tank.position.y = 1.35;
  const rad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.1, 2.85), radMat);
  rad.name = 'dent_radiator_fins';
  rad.position.y = 1.45;
  const ins1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.0, 14), ceramicMat);
  ins1.name = 'fragile_insulator_1';
  ins1.position.set(-0.9, 3.2, 0);
  const ins2 = ins1.clone();
  ins2.name = 'fragile_insulator_2';
  ins2.position.set(0.9, 3.2, 0);
  group.add(tank, rad, ins1, ins2);
  return group;
}

export function applyAutoOrigin(root, originRule = 'bottom_center') {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return;
  const center = new THREE.Vector3();
  box.getCenter(center);
  if (originRule === 'top_bearing_point') {
    root.position.x -= center.x;
    root.position.y -= box.max.y;
    root.position.z -= center.z;
  } else if (originRule === 'geometric_center') {
    root.position.sub(center);
  } else {
    root.position.x -= center.x;
    root.position.y -= box.min.y;
    root.position.z -= center.z;
  }
  root.updateMatrixWorld(true);
}

export function renderStation1Datum(container, ctx) {
  container.innerHTML = `
    <div class="studio-card">
      <h3>1A. Nạp phôi 3D (.GLB) từ Neon / Máy tính</h3>
      <label>Chọn file .GLB/.GLTF <input id="st1-file" type="file" accept=".glb,.gltf" /></label>
      <div class="studio-row">
        <button type="button" id="st1-sample-tx" class="studio-btn amber">⚡ Mẫu Biến áp 66T</button>
        <button type="button" id="st1-sample-sh" class="studio-btn">🪝 Mẫu Ma ní 25T</button>
      </div>
    </div>
    <div class="studio-card">
      <h3>1B. Xoay chuẩn trục &amp; 1-Dimension Scale (SI)</h3>
      <div class="studio-row">
        <button type="button" data-rot="x" class="studio-btn">↻ X +90°</button>
        <button type="button" data-rot="y" class="studio-btn">↻ Y +90°</button>
        <button type="button" data-rot="z" class="studio-btn">↻ Z +90°</button>
      </div>
      <div class="studio-grid-2">
        <label>Trục đo chuẩn
          <select id="st1-scale-axis">
            <option value="x">Chiều Dài L (X)</option>
            <option value="y">Chiều Cao H (Y)</option>
            <option value="z">Chiều Rộng W (Z)</option>
          </select>
        </label>
        <label>Kích thước thật (m)
          <input id="st1-real-m" type="number" step="0.01" min="0.02" value="5.40" />
        </label>
      </div>
      <div class="studio-row">
        <button type="button" id="st1-apply-scale" class="studio-btn emerald">📏 Áp 1-Dim Scale SI</button>
        <button type="button" id="st1-strip-wear" class="studio-btn">✨ Gỡ bẩn/rỉ AI</button>
      </div>
      <label>Quy tắc gốc tọa độ (Origin)
        <select id="st1-origin-rule">
          <option value="bottom_center">bottom_center (Kiện hàng chạm sàn y=0)</option>
          <option value="top_bearing_point">top_bearing_point (Ma ní / Móc treo)</option>
          <option value="geometric_center">geometric_center (Tâm hình học)</option>
        </select>
      </label>
    </div>
  `;

  const originSel = container.querySelector('#st1-origin-rule');
  originSel.value = ctx.manifest.datum.originRule;

  container.querySelector('#st1-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const loader = new GLTFLoader();
      const gltf = await new Promise((res, rej) => loader.parse(buf, '', res, rej));
      const baseId = file.name.replace(/\.(glb|gltf)$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
      ctx.manifest.assetId = baseId || 'custom_glb_asset';
      ctx.manifest.glbFile = `${ctx.manifest.assetId}.glb`;
      ctx.setAssetRoot(gltf.scene);
      ctx.setStatus(`Đã nạp ${file.name}`);
    } catch (err) {
      console.error('❌ [StudioDatumAndMeshStation - loadGlb]: lỗi đọc file GLB', err);
      ctx.setStatus('Lỗi đọc file .GLB');
    }
  });

  container.querySelector('#st1-sample-tx').addEventListener('click', () => {
    ctx.manifest.assetId = 'power_transformer_66t';
    ctx.manifest.role = 'cargo';
    ctx.manifest.labelVi = 'Máy Biến Áp Công Nghiệp 66T';
    ctx.manifest.labelEn = 'Industrial Power Transformer 66T';
    ctx.manifest.glbFile = 'power_transformer_66t.glb';
    ctx.manifest.massKg = 66000;
    ctx.manifest.datum.originRule = 'bottom_center';
    originSel.value = 'bottom_center';
    ctx.setAssetRoot(buildReferenceBaseMesh('transformer'));
    ctx.setStatus('Đã nạp phôi Biến áp 66T');
  });

  container.querySelector('#st1-sample-sh').addEventListener('click', () => {
    ctx.manifest.assetId = 'forged_bow_shackle_25t';
    ctx.manifest.role = 'rigging_gear';
    ctx.manifest.labelVi = 'Ma ní móng ngựa chốt vặn 25T';
    ctx.manifest.labelEn = 'Forged Alloy Screw-Pin Bow Shackle 25T';
    ctx.manifest.glbFile = 'forged_bow_shackle_25t.glb';
    ctx.manifest.massKg = 15.8;
    ctx.manifest.wllT = 25;
    ctx.manifest.datum.originRule = 'top_bearing_point';
    originSel.value = 'top_bearing_point';
    ctx.setAssetRoot(buildReferenceBaseMesh('shackle'));
    ctx.setStatus('Đã nạp phôi Ma ní 25T');
  });

  container.querySelectorAll('[data-rot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const root = ctx.getAssetRoot();
      if (!root) return;
      root.rotation[btn.dataset.rot] += Math.PI / 2;
      applyAutoOrigin(root, ctx.manifest.datum.originRule);
      ctx.syncAssetMetrics();
    });
  });

  container.querySelector('#st1-apply-scale').addEventListener('click', () => {
    const root = ctx.getAssetRoot();
    if (!root) return;
    const axis = container.querySelector('#st1-scale-axis').value;
    const targetM = parseFloat(container.querySelector('#st1-real-m').value);
    if (!Number.isFinite(targetM) || targetM <= 0) return;
    const sz = new THREE.Vector3();
    new THREE.Box3().setFromObject(root).getSize(sz);
    const cur = sz[axis];
    if (cur > 1e-4) {
      const k = targetM / cur;
      root.scale.multiplyScalar(k);
      ctx.manifest.datum.scaleApplied = Number((ctx.manifest.datum.scaleApplied * k).toFixed(4));
      applyAutoOrigin(root, ctx.manifest.datum.originRule);
      ctx.syncAssetMetrics();
      ctx.setStatus(`Đã scale đồng dạng ×${k.toFixed(3)} chuẩn SI`);
    }
  });

  container.querySelector('#st1-strip-wear').addEventListener('click', () => {
    const root = ctx.getAssetRoot();
    if (!root) return;
    let cleaned = 0;
    root.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.roughnessMap) { m.roughnessMap = null; cleaned++; }
        if (m.aoMap) { m.aoMap = null; cleaned++; }
        m.roughness = Math.min(0.65, m.roughness ?? 0.45);
        m.needsUpdate = true;
      });
    });
    ctx.setStatus(`Đã làm sạch ${cleaned} map bẩn/rỉ AI`);
  });

  originSel.addEventListener('change', () => {
    ctx.manifest.datum.originRule = originSel.value;
    const root = ctx.getAssetRoot();
    if (root) applyAutoOrigin(root, originSel.value);
    ctx.syncAssetMetrics();
  });
}
