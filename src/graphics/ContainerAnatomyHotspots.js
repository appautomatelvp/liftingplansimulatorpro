// @purpose: Sinh 16 hitbox raycast vô hình (0 shadowCaster) & khung highlight bám khít từng vùng chuẩn ISO 6346 / IMDG / Seal trên cửa sau, hông & ISO Tank
import { buildFullIso6346Profile } from '../core/Iso6346Decoder.js';
import { getAnatomyHotspotById } from '../core/ContainerAnatomyCatalog.js';

const HOTSPOT_GROUP_NAME = 'IsoAnatomyHotspotsGroup';
const HIGHLIGHT_NAME = 'IsoAnatomyHighlightFrame';

function buildHighlightOutline(THREE, w, h, colorHex = 0xf59e0b) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const pts = [
    new THREE.Vector3(-hw, -hh, 0.004), new THREE.Vector3(hw, -hh, 0.004),
    new THREE.Vector3(hw, hh, 0.004), new THREE.Vector3(-hw, hh, 0.004),
    new THREE.Vector3(-hw, -hh, 0.004)
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color: colorHex, depthTest: false, transparent: true, opacity: 0.96 });
  const line = new THREE.Line(geo, mat);
  line.name = HIGHLIGHT_NAME;
  line.renderOrder = 25;
  line.userData = { isAnatomyHotspot: true, noCADEdge: true };
  return line;
}

function addSensor(THREE, parent, { hotspotId, pos, rotY = 0, w = 0.28, h = 0.16, localNormal = [0, 0, 1], sensorMat, list }) {
  const catalogItem = getAnatomyHotspotById(hotspotId);
  if (!catalogItem || !parent) return;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sensorMat);
  mesh.name = `AnatomySensor_${hotspotId}`;
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.y = rotY;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 20;
  mesh.userData = {
    isAnatomyHotspot: true,
    noCADEdge: true,
    noSurfaceRay: true,
    hotspotId,
    sensorSize: { w, h },
    localNormal: new THREE.Vector3(...localNormal)
  };
  parent.add(mesh);
  list.push({ id: hotspotId, catalog: catalogItem, mesh, w, h });
}

export function clearAnatomyHotspots(root) {
  if (!root) return;
  const stale = [];
  root.traverse((o) => {
    if (o.name === HOTSPOT_GROUP_NAME || o.userData?.isAnatomyHotspot) stale.push(o);
  });
  for (const n of stale) {
    n.parent?.remove(n);
    n.geometry?.dispose?.();
    if (Array.isArray(n.material)) n.material.forEach((m) => m?.dispose?.());
    else n.material?.dispose?.();
  }
}

export function mountAnatomyHotspots({ THREE, surfaceRoot, spec, L, W, H, verticalOrigin = 'bottom' } = {}) {
  if (!THREE || !surfaceRoot || !spec) return null;
  clearAnatomyHotspots(surfaceRoot);

  const profile = surfaceRoot.userData?.iso6346Profile || buildFullIso6346Profile({ isoCode: spec.isoCode, spec });
  const layout = surfaceRoot.userData?.isoDoorLayout || null;
  const tankGeo = surfaceRoot.userData?.isoTankGeo || null;
  const sensorMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide });
  const hotspots = [];

  let doorLeft = null;
  let doorRight = null;
  surfaceRoot.traverse((o) => {
    if (!doorLeft && /door_left_pivot/i.test(o.name || '')) doorLeft = o;
    if (!doorRight && /door_right_pivot/i.test(o.name || '')) doorRight = o;
  });

  const rootGroup = new THREE.Group();
  rootGroup.name = HOTSPOT_GROUP_NAME;
  rootGroup.userData = { isAnatomyHotspot: true, noCADEdge: true };
  surfaceRoot.add(rootGroup);

  const cL = Number(L) || spec.ext?.L || 6.058;
  const cW = Number(W) || spec.ext?.W || 2.438;
  const cH = Number(H) || spec.ext?.H || 2.591;
  const yOff = verticalOrigin === 'center' ? -cH * 0.5 : 0;

  if (doorLeft && doorRight && layout) {
    const lh = layout.leftHw;
    const rh = layout.rightHw;
    const xL = lh.outerX + 0.012;
    const xR = rh.outerX + 0.012;
    const l1Z = (layout.bayL1.zMin + layout.bayL1.zMax) * 0.5;
    const l2Z = (layout.bayL2.zMin + layout.bayL2.zMax) * 0.5;
    const r1Z = (layout.bayR1.zMin + layout.bayR1.zMax) * 0.5;
    const r2Z = (layout.bayR2.zMin + layout.bayR2.zMax) * 0.5;
    const idY = rh.maxY - 0.24;

    // Left door hotspots (mounted directly on Door_Left_Pivot so they rotate with the door!)
    addSensor(THREE, doorLeft, { hotspotId: 'owner_and_repair_marks', pos: [xL, lh.maxY - 0.36, l1Z], rotY: Math.PI * 0.5, w: 0.34, h: 0.22, sensorMat, list: hotspots });
    addSensor(THREE, doorLeft, { hotspotId: 'csc_acep_plate', pos: [xL, (layout.cscRect.yMin + layout.cscRect.yMax) * 0.5, l1Z], rotY: Math.PI * 0.5, w: 0.28, h: 0.34, sensorMat, list: hotspots });
    addSensor(THREE, doorLeft, { hotspotId: 'classification_emblem', pos: [xL, lh.maxY - 0.38, l2Z], rotY: Math.PI * 0.5, w: 0.22, h: 0.22, sensorMat, list: hotspots });
    addSensor(THREE, doorLeft, { hotspotId: 'imdg_placard_and_marks', pos: [xL, (layout.imdgRect.yMin + layout.imdgRect.yMax) * 0.5, l2Z], rotY: Math.PI * 0.5, w: 0.36, h: 0.36, sensorMat, list: hotspots });

    // Right door hotspots (mounted directly on Door_Right_Pivot!)
    addSensor(THREE, doorRight, { hotspotId: 'iso_owner_code', pos: [xR, idY, r1Z + 0.04], rotY: Math.PI * 0.5, w: 0.22, h: 0.14, sensorMat, list: hotspots });
    addSensor(THREE, doorRight, { hotspotId: 'iso_category_id', pos: [xR, idY, layout.bayR1.zMin + 0.04], rotY: Math.PI * 0.5, w: 0.09, h: 0.14, sensorMat, list: hotspots });
    addSensor(THREE, doorRight, { hotspotId: 'iso_serial_number', pos: [xR, idY, r2Z + 0.04], rotY: Math.PI * 0.5, w: 0.26, h: 0.14, sensorMat, list: hotspots });
    addSensor(THREE, doorRight, { hotspotId: 'iso_check_digit', pos: [xR, idY, layout.bayR2.zMin + 0.04], rotY: Math.PI * 0.5, w: 0.10, h: 0.14, sensorMat, list: hotspots });
    addSensor(THREE, doorRight, { hotspotId: 'iso_size_type_code', pos: [xR, rh.maxY - 0.40, r2Z + 0.03], rotY: Math.PI * 0.5, w: 0.28, h: 0.14, sensorMat, list: hotspots });

    // 4 Operational rating rows spanning Bay R1 + R2
    const rows = ['weight_max_gross', 'weight_tare', 'weight_payload', 'volume_cu_cap'];
    rows.forEach((hid, idx) => {
      const yRow = rh.maxY - 0.72 - idx * 0.165;
      addSensor(THREE, doorRight, { hotspotId: hid, pos: [xR, yRow, (r1Z + r2Z) * 0.5], rotY: Math.PI * 0.5, w: 0.78, h: 0.13, sensorMat, list: hotspots });
    });

    // High Cube 2.9m Triangle + Chevron Tape
    if (profile.sizeType.isHighCube) {
      addSensor(THREE, doorRight, { hotspotId: 'hc_warning_triangle', pos: [xR, rh.minY + 0.44, r2Z], rotY: Math.PI * 0.5, w: 0.26, h: 0.24, sensorMat, list: hotspots });
      addSensor(THREE, rootGroup, { hotspotId: 'hc_chevron_tape', pos: [cL * 0.5 + 0.015, cH - 0.07 + yOff, 0], rotY: Math.PI * 0.5, w: 1.6, h: 0.10, sensorMat, list: hotspots });
    }

    // Seal points #1 (Handle hasp Rod #3) & #2 (Cam eyelet Rod #3)
    addSensor(THREE, doorRight, { hotspotId: 'seal_points_iso17712', pos: [xR + 0.03, rh.handleY - 0.04, rh.haspZ], rotY: Math.PI * 0.5, w: 0.24, h: 0.26, sensorMat, list: hotspots });
  } else if (spec.category === 'tank' && tankGeo) {
    // ISO Tank key anatomy hotspots
    const clearZ = tankGeo.ladderBBox.zMax > 0.25 ? Math.min(-0.62, tankGeo.ladderBBox.zMin - 0.34) : Math.max(0.62, tankGeo.ladderBBox.zMax + 0.34);
    addSensor(THREE, rootGroup, { hotspotId: 'imdg_placard_and_marks', pos: [tankGeo.frameHalfL + 0.02, tankGeo.vesselCenter.y + 0.04, clearZ], rotY: Math.PI * 0.5, w: 0.38, h: 0.38, sensorMat, list: hotspots });
    addSensor(THREE, rootGroup, { hotspotId: 'csc_acep_plate', pos: [tankGeo.frameHalfL + 0.02, tankGeo.frameMinY + 0.56, clearZ], rotY: Math.PI * 0.5, w: 0.34, h: 0.24, sensorMat, list: hotspots });
    addSensor(THREE, rootGroup, { hotspotId: 'iso_size_type_code', pos: [0, tankGeo.frameMaxY - 0.14, tankGeo.frameHalfW + 0.02], rotY: 0, w: 0.9, h: 0.22, sensorMat, list: hotspots });
    addSensor(THREE, rootGroup, { hotspotId: 'imdg_placard_and_marks', pos: [0, tankGeo.vesselCenter.y - 0.08, tankGeo.frameHalfW + 0.02], rotY: 0, w: 0.42, h: 0.42, sensorMat, list: hotspots });
  } else {
    // Flat Rack / Platform fallback hotspots
    addSensor(THREE, rootGroup, { hotspotId: 'iso_owner_code', pos: [cL * 0.35, cH * 0.65 + yOff, cW * 0.5 + 0.02], rotY: 0, w: 0.8, h: 0.24, sensorMat, list: hotspots });
    addSensor(THREE, rootGroup, { hotspotId: 'csc_acep_plate', pos: [-cL * 0.35, 0.24 + yOff, cW * 0.5 + 0.02], rotY: 0, w: 0.34, h: 0.24, sensorMat, list: hotspots });
  }

  let activeOutline = null;
  const setHighlight = (hotspotId, pinned = false) => {
    if (activeOutline) {
      activeOutline.parent?.remove(activeOutline);
      activeOutline.geometry?.dispose?.();
      activeOutline.material?.dispose?.();
      activeOutline = null;
    }
    if (!hotspotId) return;
    const hit = hotspots.find((h) => h.id === hotspotId);
    if (!hit?.mesh) return;
    activeOutline = buildHighlightOutline(THREE, hit.w, hit.h, pinned ? 0x38bdf8 : 0xf59e0b);
    hit.mesh.add(activeOutline);
  };

  const _wPos = new THREE.Vector3();
  const _wNrm = new THREE.Vector3();
  const _toCam = new THREE.Vector3();
  const _wQuat = new THREE.Quaternion();

  const projectHotspotToScreen = (entry, camera, rect) => {
    if (!entry?.mesh || !camera || !rect) return { visible: false, x: 0, y: 0 };
    entry.mesh.updateWorldMatrix(true, false);
    entry.mesh.getWorldPosition(_wPos);
    entry.mesh.getWorldQuaternion(_wQuat);
    _wNrm.set(0, 0, 1).applyQuaternion(_wQuat).normalize();
    _toCam.copy(camera.position).sub(_wPos).normalize();
    if (_wNrm.dot(_toCam) <= 0.12) return { visible: false, x: 0, y: 0 }; // Backface occlusion!
    const ndc = _wPos.clone().project(camera);
    if (ndc.z < -1 || ndc.z > 1) return { visible: false, x: 0, y: 0 };
    const sx = rect.left + (ndc.x * 0.5 + 0.5) * rect.width;
    const sy = rect.top + (-ndc.y * 0.5 + 0.5) * rect.height;
    if (sx < rect.left + 12 || sx > rect.right - 12 || sy < rect.top + 12 || sy > rect.bottom - 12) {
      return { visible: false, x: sx, y: sy };
    }
    return { visible: true, x: sx, y: sy };
  };

  return {
    group: rootGroup,
    hotspots,
    profile,
    setHighlight,
    projectHotspotToScreen,
    dispose: () => { setHighlight(null); clearAnatomyHotspots(surfaceRoot); }
  };
}
