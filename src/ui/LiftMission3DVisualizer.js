// @purpose: Lớp vẽ 3D Quỹ đạo nâng A→B, Vòng cấm Drop Zone, Dây mồi Tagline, Vật cản Hàng hải và bộ chạy trình diễn A→B mượt 60 FPS
import * as THREE from 'three';
import { sampleMissionAtTime } from '../core/LiftMissionEngine.js';
import { evaluateTaglineSafety, computeMinObstacleClearance } from '../core/TaglineAndObstacleEngine.js';
import { computeTaglineRestoringForceN } from '../rigging/RealHitchAndGear3D.js';

function disposeGroup(group) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children.pop();
    child.geometry?.dispose?.();
    if (Array.isArray(child.material)) child.material.forEach((m) => m?.dispose?.());
    else child.material?.dispose?.();
  }
}

export function createLiftMission3DVisualizer(win = typeof window !== 'undefined' ? window : null) {
  let group = null;
  let rafId = null;
  let playing = false;
  let elapsedSec = 0;
  let lastTs = 0;
  let onTickCb = null;

  const getTHREE = () => THREE;
  const getScene = () => win?.sceneRenderer?.scene || win?.__LIFTING_RUNTIME__?.scene || win?.scene || null;
  const getApi = () => win?.__LIFTING_RUNTIME__?.api || null;

  const ensureGroup = () => {
    const THREE = getTHREE();
    const scene = getScene();
    if (!THREE || !scene) return null;
    if (!group || group.parent !== scene) {
      group = new THREE.Group();
      group.name = 'SafeLiftMissionGroup';
      scene.add(group);
    }
    return group;
  };

  const renderOverlay = ({ waypoints = [], showPath = false, tagline = {}, obstacles = [] } = {}) => {
    const THREE = getTHREE();
    const g = ensureGroup();
    if (!THREE || !g) return;
    disposeGroup(g);

    const api = getApi();
    const st = api?.getState?.();
    const phy = api?.getPhy?.();
    const cargoX = Number(phy?.cargoPos?.x) || 0;
    const cargoY = Math.max(0.8, Number(phy?.cargoPos?.y) || 1.4);
    const cargoZ = Number(phy?.cargoPos?.z) || 0;
    const cargoL = Number(st?.L) || 6.0;
    const cargoW = Number(st?.W) || 2.4;

    // 1. Flight Path A -> Waypoints -> B
    if (showPath && waypoints.length >= 2) {
      const pts = waypoints.map((wp) => new THREE.Vector3(wp.x, wp.y, wp.z));
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
      g.add(new THREE.Line(lineGeo, lineMat));

      waypoints.forEach((wp, idx) => {
        const col = idx === 0 ? 0x22c55e : (idx === waypoints.length - 1 ? 0xf59e0b : 0x38bdf8);
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 12, 10),
          new THREE.MeshBasicMaterial({ color: col })
        );
        dot.position.set(wp.x, wp.y, wp.z);
        g.add(dot);
      });
    }

    // 2. Drop Zone ring + 1 or 2 Tagline ropes
    if ((tagline.taglineCount || 0) > 0) {
      const evalT = evaluateTaglineSafety({
        cargoAttachY: cargoY,
        cargoRadiusM: Math.hypot(cargoL, cargoW) * 0.5,
        handlerDistM: tagline.handlerDistM || 7.0,
        taglineCount: tagline.taglineCount || 2,
        windSpeedMps: Number(st?.windSpeed) || 5.0
      });
      const isDanger = evalT.status === 'LINE_OF_FIRE';
      const ringGeo = new THREE.RingGeometry(Math.max(0.5, evalT.dropZoneRadiusM - 0.14), evalT.dropZoneRadiusM, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isDanger ? 0xef4444 : 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isDanger ? 0.85 : 0.45
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cargoX, 0.04, cargoZ);
      g.add(ring);

      const ropeColor = isDanger ? 0xef4444 : 0x22c55e;
      const sides = evalT.taglineCount === 2 ? [1, -1] : [1];
      sides.forEach((dir) => {
        const start = new THREE.Vector3(cargoX + dir * cargoL * 0.46, Math.max(0.5, cargoY - 0.5), cargoZ);
        const end = new THREE.Vector3(cargoX + dir * evalT.handlerDistM, 1.1, cargoZ + dir * 1.4);
        const ropeGeo = new THREE.BufferGeometry().setFromPoints([start, end]);
        g.add(new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: ropeColor })));

        const handler = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.28, 1.75, 10),
          new THREE.MeshBasicMaterial({ color: isDanger ? 0xef4444 : 0x4ade80 })
        );
        handler.position.set(end.x, 0.88, end.z);
        g.add(handler);
      });
    }

    // 3. Marine & Port Obstacles
    obstacles.forEach((ob) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(ob.size.x, ob.size.y, ob.size.z),
        new THREE.MeshStandardMaterial({
          color: ob.colorHex || 0xd97706,
          roughness: 0.65,
          metalness: 0.25,
          transparent: true,
          opacity: 0.78
        })
      );
      box.position.set(ob.center.x, ob.center.y, ob.center.z);
      g.add(box);
    });
    win?.sceneRenderer?.render?.(1 / 60);
  };

  const stop = () => {
    playing = false;
    if (rafId) { win?.cancelAnimationFrame?.(rafId); rafId = null; }
  };

  const start = ({ waypoints, tagline, obstacles, onTick } = {}) => {
    const preApi = getApi();
    const twCheck = win?.__SAFELIFT_TWISTLOCK_INTERLOCK__?.checkLiftAllowed?.({
      state: preApi?.getState?.(),
      phy: preApi?.getPhy?.()
    });
    if (twCheck && !twCheck.allowed) {
      return false;
    }
    stop();
    playing = true;
    onTickCb = onTick;
    lastTs = performance.now();

    const step = (now) => {
      if (!playing) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsedSec += dt;

      const sample = sampleMissionAtTime(waypoints, elapsedSec);
      const api = getApi();
      const st = api?.getState?.();
      const phy = api?.getPhy?.();
      if (st && phy) {
        st.poseLock = false;
        // Drive REAL physical hook target (no fake hookPos.lerp jump)
        if (phy.hookTarget) phy.hookTarget.set(sample.x, sample.y, sample.z);
        st.hookYawDeg = sample.yawDeg;
        if ((tagline?.taglineCount || 0) > 0) {
          const anchor = { x: phy.cargoPos?.x || 0, y: Math.max(0.5, (phy.cargoPos?.y || 1.5) - 0.5), z: phy.cargoPos?.z || 0 };
          const op = { x: anchor.x + (tagline.handlerDistM || 8), y: 1.1, z: anchor.z + 1.2 };
          const f = computeTaglineRestoringForceN({ anchorWorld: anchor, operatorWorld: op, restLengthM: Math.max(2, (tagline.handlerDistM || 8) - 0.6) });
          if (f.taut) {
            win?.SafeLiftUnifiedPhysics?.applyTaglineImpulse?.({ fx: f.fx * dt, fy: f.fy * dt, fz: f.fz * dt }, anchor);
            if (phy.cargoVel) {
              const invM = 1 / Math.max(500, (st.weight || 10) * 1000);
              phy.cargoVel.x += f.fx * dt * invM;
              phy.cargoVel.z += f.fz * dt * invM;
            }
          }
        }
      }

      const clearance = computeMinObstacleClearance({
        cargoPos: { x: phy?.cargoPos?.x || sample.x, y: phy?.cargoPos?.y || Math.max(1.5, sample.y - 6), z: phy?.cargoPos?.z || sample.z },
        cargoSize: { x: st?.L || 6, y: st?.H || 2.6, z: st?.W || 2.4 },
        obstacles
      });
      renderOverlay({ waypoints, showPath: true, tagline, obstacles });
      onTickCb?.({ sample, clearance });

      if (sample.finished) { stop(); return; }
      rafId = win.requestAnimationFrame(step);
    };
    rafId = win.requestAnimationFrame(step);
  };

  const reset = ({ waypoints, tagline, obstacles } = {}) => {
    stop();
    elapsedSec = 0;
    const sample = sampleMissionAtTime(waypoints, 0);
    const phy = getApi()?.getPhy?.();
    if (phy?.hookTarget) phy.hookTarget.set(sample.x, sample.y, sample.z);
    renderOverlay({ waypoints, showPath: true, tagline, obstacles });
    return sample;
  };

  return { renderOverlay, start, stop, reset, isPlaying: () => playing };
}
