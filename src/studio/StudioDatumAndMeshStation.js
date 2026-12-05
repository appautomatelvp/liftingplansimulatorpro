// @purpose: Bước 1 Xưởng /studio/ v4.5 — Nạp .GLB/.OBJ, thêm nhanh khối cơ bản (Hộp, Trụ/Bồn, Khung Skid), xoay ±90°, 1-Dim Scale SI & chọn originRule đồng bộ khớp khít Collider/CoG

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';

export function buildReferenceBaseMesh(kind = 'transformer') {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.36 });
  if (kind === 'shackle') {
    group.name = 'forged_bow_shackle_25t';
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.35 });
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
  if (kind === 'box') {
    group.name = 'solid_box_cargo';
    const m = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.2, 2.2), steel);
    m.name = 'dent_body_box';
    m.position.y = 1.1;
    group.add(m);
    return group;
  }
  if (kind === 'cylinder') {
    group.name = 'solid_vessel_cargo';
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 5.0, 24), steel);
    m.name = 'dent_vessel_shell';
    m.rotation.z = Math.PI / 2;
    m.position.y = 1.1;
    group.add(m);
    return group;
  }
  if (kind === 'skid') {
    group.name = 'solid_skid_frame';
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.35, 2.4), steel);
    base.name = 'body_skid_base';
    base.position.y = 0.175;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 1.8), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.35, roughness: 0.45 }));
    tank.name = 'dent_skid_module';
    tank.position.y = 1.25;
    group.add(base, tank);
    return group;
  }
  group.name = 'power_transformer_66t';
  const radMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.42 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.1, roughness: 0.25 });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.7, 2.2), steel);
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
  if (box.isEmpty()) return new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getCenter(center);
  const shift = new THREE.Vector3();
  if (originRule === 'top_bearing_point') {
    shift.set(-center.x, -box.max.y, -center.z);
  } else if (originRule === 'geometric_center') {
    shift.copy(center).negate();
  } else {
    shift.set(-center.x, -box.min.y, -center.z);
  }
  root.position.add(shift);
  root.updateMatrixWorld(true);
  return shift;
}

export function renderStation1Datum(container, ctx) {
  container.innerHTML = `
    <div class="studio-card">
      <h3>1A. Nạp file .GLB / .OBJ hoặc Tạo khối nhanh</h3>
      <label>Chọn file 3D (.glb, .gltf, .obj) <input id="st1-file" type="file" accept=".glb,.gltf,.obj" /></label>
      <div class="studio-row">
        <button type="button" id="st1-prim-box" class="studio-btn">📦 Khối hộp</button>
        <button type="button" id="st1-prim-cyl" class="studio-btn">🛢️ Trụ/Bồn</button>
        <button type="button" id="st1-prim-skid" class="studio-btn">🏗️ Khung Skid</button>
      </div>
      <div class="studio-row">
        <button type="button" id="st1-sample-tx" class="studio-btn amber">⚡ Biến áp 66T</button>
        <button type="button" id="st1-sample-sh" class="studio-btn">🪝 Ma ní 25T</button>
      </div>
    </div>
    <div class="studio-card">
      <h3>1B. Xoay chuẩn trục · Scale SI · Gốc tọa độ</h3>
      <div class="studio-row">
        <button type="button" data-rot="x" class="studio-btn">↻ X 90°</button>
        <button type="button" data-rot="y" class="studio-btn">↻ Y 90°</button>
        <button type="button" data-rot="z" class="studio-btn">↻ Z 90°</button>
      </div>
      <div class="studio-grid-2">
        <label>Trục đo
          <select id="st1-scale-axis">
            <option value="x">Dài L (X)</option>
            <option value="y">Cao H (Y)</option>
            <option value="z">Rộng W (Z)</option>
          </select>
        </label>
        <label>Thật (m) <input id="st1-real-m" type="number" step="0.01" min="0.02" value="${ctx.manifest.dimensionsSI.L.toFixed(2)}" /></label>
      </div>
      <div class="studio-row">
        <button type="button" id="st1-apply-scale" class="studio-btn emerald">📏 Áp 1-Dim Scale</button>
      </div>
      <label>Quy tắc gốc (Origin — tự khớp Collider &amp; CoG)
        <select id="st1-origin-rule">
          <option value="bottom_center">bottom_center (Chạm sàn y=0)</option>
          <option value="top_bearing_point">top_bearing_point (Ma ní / Móc)</option>
          <option value="geometric_center">geometric_center (Tâm khối)</option>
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
      const baseId = file.name.replace(/\.(glb|gltf|obj)$/i, '').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
      ctx.manifest.assetId = baseId || 'custom_asset';
      ctx.manifest.glbFile = `${ctx.manifest.assetId}.glb`;
      if (/\.obj$/i.test(file.name)) {
        const txt = await file.text();
        ctx.setAssetRoot(new OBJLoader().parse(txt), { refitColliders: true });
      } else {
        const buf = await file.arrayBuffer();
        const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf, '', res, rej));
        ctx.setAssetRoot(gltf.scene, { refitColliders: true });
      }
      ctx.setStatus(`Đã nạp ${file.name}`);
    } catch (err) {
      console.error('❌ [StudioDatumAndMeshStation - loadFile]: lỗi đọc file 3D', err);
      ctx.setStatus('Lỗi đọc file 3D');
    }
  });

  const loadPreset = (kind, meta) => {
    Object.assign(ctx.manifest, meta);
    originSel.value = ctx.manifest.datum.originRule;
    ctx.setAssetRoot(buildReferenceBaseMesh(kind), { refitColliders: true });
    ctx.setStatus(`Đã tạo ${meta.labelVi}`);
  };
  container.querySelector('#st1-prim-box').addEventListener('click', () => loadPreset('box', { assetId: 'custom_box_cargo', role: 'cargo', labelVi: 'Khối hộp công nghiệp', labelEn: 'Industrial Box Cargo', glbFile: 'custom_box_cargo.glb', massKg: 15000, datum: { ...ctx.manifest.datum, originRule: 'bottom_center' } }));
  container.querySelector('#st1-prim-cyl').addEventListener('click', () => loadPreset('cylinder', { assetId: 'custom_vessel_cargo', role: 'cargo', labelVi: 'Bồn trụ ngang', labelEn: 'Horizontal Vessel', glbFile: 'custom_vessel_cargo.glb', massKg: 24000, datum: { ...ctx.manifest.datum, originRule: 'bottom_center' } }));
  container.querySelector('#st1-prim-skid').addEventListener('click', () => loadPreset('skid', { assetId: 'custom_skid_frame', role: 'cargo', labelVi: 'Khung Skid máy móc', labelEn: 'Machinery Skid Frame', glbFile: 'custom_skid_frame.glb', massKg: 18000, datum: { ...ctx.manifest.datum, originRule: 'bottom_center' } }));
  container.querySelector('#st1-sample-tx').addEventListener('click', () => loadPreset('transformer', { assetId: 'power_transformer_66t', role: 'cargo', labelVi: 'Máy Biến Áp 66T', labelEn: 'Power Transformer 66T', glbFile: 'power_transformer_66t.glb', massKg: 66000, datum: { ...ctx.manifest.datum, originRule: 'bottom_center' } }));
  container.querySelector('#st1-sample-sh').addEventListener('click', () => loadPreset('shackle', { assetId: 'forged_bow_shackle_25t', role: 'rigging_gear', labelVi: 'Ma ní móng ngựa 25T', labelEn: 'Bow Shackle 25T', glbFile: 'forged_bow_shackle_25t.glb', massKg: 15.8, wllT: 25, datum: { ...ctx.manifest.datum, originRule: 'top_bearing_point' } }));

  container.querySelectorAll('[data-rot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const root = ctx.getAssetRoot();
      if (!root) return;
      root.rotation[btn.dataset.rot] += Math.PI / 2;
      ctx.syncGeometryAndOverlays({ refitColliders: true });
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
    if (sz[axis] > 1e-4) {
      const k = targetM / sz[axis];
      root.scale.multiplyScalar(k);
      ctx.manifest.datum.scaleApplied = Number((ctx.manifest.datum.scaleApplied * k).toFixed(4));
      ctx.syncGeometryAndOverlays({ refitColliders: true });
      ctx.setStatus(`Đã scale ×${k.toFixed(3)} & khớp Collider/CoG`);
    }
  });

  originSel.addEventListener('change', () => {
    ctx.manifest.datum.originRule = originSel.value;
    ctx.syncGeometryAndOverlays({ refitColliders: true });
    ctx.setStatus(`Đã đổi gốc sang ${originSel.value} (khớp khít Collider/CoG)`);
  });
}
