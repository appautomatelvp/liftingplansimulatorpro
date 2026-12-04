// @purpose: Lớp vẽ 3D Chế độ 2 Móc Cẩu (Main Hook #1 Vàng + Tail Hook #2 Xanh ngọc), dây cáp phối hợp và hoạt ảnh Dựng đứng Upending 0°→90° mượt 60 FPS
import * as THREE from 'three';

function disposeGroup(group) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children.pop();
    child.geometry?.dispose?.();
    if (Array.isArray(child.material)) child.material.forEach((m) => m?.dispose?.());
    else child.material?.dispose?.();
  }
}

export function createDualHook3DVisualizer(win = typeof window !== 'undefined' ? window : null) {
  let group = null;
  let rafId = null;
  let playing = false;
  let lastTs = 0;

  const getScene = () => win?.sceneRenderer?.scene || win?.__LIFTING_RUNTIME__?.scene || null;
  const getState = () => win?.__LIFTING_RUNTIME__?.api?.getState?.() || null;

  const ensureGroup = () => {
    const scene = getScene();
    if (!scene) return null;
    if (!group || group.parent !== scene) {
      group = new THREE.Group();
      group.name = 'SafeLiftDualHookGroup';
      scene.add(group);
    }
    return group;
  };

  const clear = () => {
    stop();
    if (group) disposeGroup(group);
    win?.sceneRenderer?.render?.(1 / 60);
  };

  const renderDualHook = ({ enabled = false, mode = 'tandem', pitchDeg = 0, cargoLengthM = 12.0, cargoDiameterM = 2.6, mainHookHeightM = 16.0 } = {}) => {
    const g = ensureGroup();
    if (!g) return;
    disposeGroup(g);
    if (!enabled) {
      win?.sceneRenderer?.render?.(1 / 60);
      return;
    }

    const L = Math.max(3.0, Number(cargoLengthM) || 12.0);
    const D = Math.max(0.8, Number(cargoDiameterM) || 2.6);
    const theta = ((mode === 'upending' ? pitchDeg : 0) * Math.PI) / 180;
    const halfSpan = L * 0.40;

    // Anchor tail lug safely above ground and elevate main lug by L*sin(theta)
    const tailLugY = Math.max(D * 0.5 + 0.6, 2.2);
    const tailLugX = -halfSpan * Math.cos(theta);
    const mainLugX = halfSpan * Math.cos(theta);
    const mainLugY = tailLugY + 2 * halfSpan * Math.sin(theta);

    const mainHookY = Math.max(mainLugY + 2.8, Number(mainHookHeightM) || 16.0);
    const tailHookY = Math.max(tailLugY + 3.2, tailLugY + 3.8);

    // 1. Overhead Main Hook #1 (Amber)
    const hookGeo = new THREE.BoxGeometry(0.95, 1.15, 0.72);
    const mainHookMesh = new THREE.Mesh(
      hookGeo,
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 })
    );
    mainHookMesh.position.set(mainLugX, mainHookY, 0);
    g.add(mainHookMesh);

    // 2. Overhead Tail / Aux Hook #2 (Cyan)
    const tailHookMesh = new THREE.Mesh(
      hookGeo.clone(),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35, metalness: 0.65 })
    );
    tailHookMesh.position.set(tailLugX, tailHookY, 0);
    g.add(tailHookMesh);

    // 3. Hoist lines & dual bridle slings
    const addLine = (a, b, color) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color })));
    };
    addLine(new THREE.Vector3(mainLugX, mainHookY + 0.5, 0), new THREE.Vector3(mainLugX, mainHookY + 7.0, 0), 0xfbbf24);
    addLine(new THREE.Vector3(tailLugX, tailHookY + 0.5, 0), new THREE.Vector3(tailLugX, tailHookY + 7.0, 0), 0x22d3ee);

    const lugZ = D * 0.42;
    addLine(new THREE.Vector3(mainLugX, mainHookY - 0.55, 0), new THREE.Vector3(mainLugX, mainLugY, lugZ), 0xf59e0b);
    addLine(new THREE.Vector3(mainLugX, mainHookY - 0.55, 0), new THREE.Vector3(mainLugX, mainLugY, -lugZ), 0xf59e0b);

    // Tail sling fades out visually once vertical (pitch >= 88 deg)
    if (pitchDeg < 88 || mode === 'tandem') {
      addLine(new THREE.Vector3(tailLugX, tailHookY - 0.55, 0), new THREE.Vector3(tailLugX, tailLugY, lugZ), 0x06b6d4);
      addLine(new THREE.Vector3(tailLugX, tailHookY - 0.55, 0), new THREE.Vector3(tailLugX, tailLugY, -lugZ), 0x06b6d4);
    }

    // 4. Translucent Upending / Tandem Vessel Ghost aligned accurately with pitch angle
    const midX = (mainLugX + tailLugX) * 0.5;
    const midY = (mainLugY + tailLugY) * 0.5;
    const cylGeo = new THREE.CylinderGeometry(D * 0.48, D * 0.48, L, 24);
    cylGeo.rotateZ(Math.PI / 2); // Align along X when horizontal
    const cylMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.4,
      metalness: 0.35,
      transparent: true,
      opacity: 0.42
    });
    const vesselMesh = new THREE.Mesh(cylGeo, cylMat);
    vesselMesh.position.set(midX, midY, 0);
    vesselMesh.rotation.z = theta;
    g.add(vesselMesh);

    // Sync state.hookCount so telemetry & snapshots know Dual-Hook is active
    const st = getState();
    if (st) st.hookCount = 2;
    win?.sceneRenderer?.render?.(1 / 60);
  };

  const stop = () => {
    playing = false;
    if (rafId) { win?.cancelAnimationFrame?.(rafId); rafId = null; }
  };

  const animateUpending = ({ startDeg = 0, targetDeg = 90, speedDegPerSec = 18, onFrame, onDone } = {}) => {
    stop();
    playing = true;
    let cur = Number(startDeg) || 0;
    lastTs = performance.now();

    const step = (now) => {
      if (!playing) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const dir = targetDeg >= cur ? 1 : -1;
      cur += dir * speedDegPerSec * dt;
      const done = dir > 0 ? cur >= targetDeg : cur <= targetDeg;
      if (done) cur = targetDeg;
      onFrame?.(Math.round(cur * 10) / 10);
      if (done) {
        stop();
        onDone?.();
        return;
      }
      rafId = win.requestAnimationFrame(step);
    };
    rafId = win.requestAnimationFrame(step);
  };

  return { renderDualHook, clear, animateUpending, stop, isPlaying: () => playing };
}
