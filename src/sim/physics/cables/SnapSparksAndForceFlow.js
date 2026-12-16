// @purpose: Hiệu ứng tia lửa khi đứt cáp và luồng lực màu đỏ chạy dọc dây cáp khi căng tách từ cables_break.js

export function spawnSnapSparks(origin, deps) {
  if (!origin) return;
  const { THREE, phy, scene, simRandom } = deps;
  if (!phy.sparkGroup) {
    phy.sparkGroup = new THREE.Group();
    scene.add(phy.sparkGroup);
  }
  const geo = new THREE.SphereGeometry(0.035, 6, 6);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? 0xf97316 : 0xfacc15, transparent: true, opacity: 1 }));
    m.position.copy(origin);
    m.userData.vel = new THREE.Vector3((simRandom() - 0.5) * 6, simRandom() * 5, (simRandom() - 0.5) * 6);
    m.userData.life = 28;
    phy.sparkGroup.add(m);
  }
}

/**
 * Red force-flow FX: when a sling goes slack → taut under hoist, a glowing
 * tube + traveling beads run from the pull end down the load path.
 */
export function ensureForceFlowGroup(deps) {
  const { THREE, phy, scene } = deps;
  if (!phy.forceFlowGroup) {
    phy.forceFlowGroup = new THREE.Group();
    phy.forceFlowGroup.name = 'CableForceFlowFX';
    scene.add(phy.forceFlowGroup);
  }
  if (!phy.forceFlows) phy.forceFlows = [];
  return phy.forceFlowGroup;
}

export function cableForcePathPoints(cable, deps) {
  if (!cable) return null;
  const { sling3DPool, attachWorld } = deps;
  let pts = null;
  const pool = sling3DPool || [];
  const sling = pool.find(s => s && s.drawMeta
    && s.drawMeta.role === cable.role
    && s.drawMeta.index === cable.index
    && s.pathPoints && s.pathPoints.length >= 2
    && s.group && s.group.visible);
  if (sling) {
    pts = sling.pathPoints.map(p => p.clone());
  } else if (attachWorld && cable.a && cable.b) {
    pts = [attachWorld(cable.a).clone(), attachWorld(cable.b).clone()];
  }
  if (!pts || pts.length < 2) return null;
  // Flow along the load path toward the cargo / downhill from the pull.
  const towardCargo = !!(cable.b && cable.b.kind === 'cargo');
  const fromHook = !!(cable.a && cable.a.kind === 'hook');
  if (!towardCargo && !fromHook && pts[0].y < pts[pts.length - 1].y) {
    pts.reverse();
  }
  return pts;
}

export function spawnCableForceFlow(cable, deps) {
  const { THREE, phy, state, cableIsBroken } = deps;
  if (!cable || (cableIsBroken && cableIsBroken(cable))) return;
  // STS headblock falls stay visually quiet — no red FX on the 8 verticals.
  if (cable.role === 'upper' && state.beamType === 'container_spreader') return;
  const pts = cableForcePathPoints(cable, deps);
  if (!pts || pts.length < 2) return;
  const group = ensureForceFlowGroup(deps);
  const key = `${cable.role || 'leg'}|${cable.index || 0}`;
  const recent = (phy.forceFlows || []).filter(f => f.key === key && f.age < 0.55).length;
  if (recent >= 2) return;

  const curvePts = pts.length >= 3 ? pts : [
    pts[0],
    pts[0].clone().lerp(pts[pts.length - 1], 0.5),
    pts[pts.length - 1]
  ];
  const curve = new THREE.CatmullRomCurve3(curvePts);
  const segs = Math.max(12, Math.min(40, curvePts.length * 6));
  const radius = 0.016 + Math.min(0.028, (cable.tensionT || 0.1) * 0.004);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, segs, radius, 5, false),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.72,
      depthTest: false,
      depthWrite: false
    })
  );
  tube.renderOrder = 1001;

  const beads = new THREE.Group();
  const beadGeo = new THREE.SphereGeometry(0.038, 8, 8);
  const nBeads = 6;
  for (let i = 0; i < nBeads; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 ? 0xff1a1a : 0xf97316,
      transparent: true,
      opacity: 1,
      depthTest: false,
      depthWrite: false
    });
    const b = new THREE.Mesh(beadGeo, mat);
    b.userData.s = -i * 0.11;
    b.renderOrder = 1002;
    beads.add(b);
  }

  const root = new THREE.Group();
  root.add(tube);
  root.add(beads);
  group.add(root);

  phy.forceFlows.push({
    key,
    role: cable.role,
    index: cable.index,
    root,
    tube,
    beads,
    curve,
    age: 0,
    life: 1.45,
    speed: 1.65
  });
}

export function updateCableForceFlows(dt, deps) {
  const { THREE, phy, attachWorld } = deps;
  if (!phy.forceFlows || !phy.forceFlows.length) return;
  const group = ensureForceFlowGroup(deps);
  const step = Math.max(1e-4, dt || 0.016);
  for (let i = phy.forceFlows.length - 1; i >= 0; i--) {
    const f = phy.forceFlows[i];
    f.age += step;
    const u = f.age / Math.max(0.2, f.life);
    if (u >= 1) {
      group.remove(f.root);
      f.root.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose && m.dispose());
          else if (o.material.dispose) o.material.dispose();
        }
      });
      phy.forceFlows.splice(i, 1);
      continue;
    }
    // Refresh path periodically so the red line sticks to a moving cable
    f._pathTick = (f._pathTick || 0) + 1;
    if (f.age < 1.0 && (f._pathTick % 4 === 0) && attachWorld) {
      const live = (phy.cables || []).find(c => c && c.role === f.role && c.index === f.index);
      const pts = live ? cableForcePathPoints(live, deps) : null;
      if (pts && pts.length >= 2) {
        const curvePts = pts.length >= 3 ? pts : [
          pts[0],
          pts[0].clone().lerp(pts[pts.length - 1], 0.5),
          pts[pts.length - 1]
        ];
        f.curve = new THREE.CatmullRomCurve3(curvePts);
        if (f.tube) {
          if (f.tube.geometry) f.tube.geometry.dispose();
          const segs = Math.max(12, Math.min(40, curvePts.length * 6));
          f.tube.geometry = new THREE.TubeGeometry(f.curve, segs, 0.02, 5, false);
        }
      }
    }
    const fade = u < 0.12 ? (u / 0.12) : Math.max(0, 1 - (u - 0.12) / 0.88);
    if (f.tube && f.tube.material) {
      f.tube.material.opacity = 0.2 + 0.55 * fade;
    }
    f.beads.children.forEach(b => {
      b.userData.s += f.speed * step;
      const t = THREE.MathUtils.clamp(b.userData.s, 0, 1);
      if (f.curve) b.position.copy(f.curve.getPointAt(t));
      if (b.material) {
        b.material.opacity = (b.userData.s < 0 || b.userData.s > 1) ? 0 : fade;
      }
      const pulse = 0.8 + 0.4 * Math.abs(Math.sin((b.userData.s + f.age) * 16));
      b.scale.setScalar(pulse);
    });
  }
}

export function syncCableForceFlowTriggers(deps) {
  const { phy, state, cableIsBroken } = deps;
  (phy.cables || []).forEach(c => {
    if (!c || (cableIsBroken && cableIsBroken(c))) {
      c._forceFlowWasSlack = true;
      return;
    }
    const taut = !c.slack && (c.tensionT || 0) > 0.055;
    // First sample or Demo active: keep edge detector armed without spawning force-flow / flash stalls
    if (c._forceFlowWasSlack === undefined || state?.demoActive) {
      c._forceFlowWasSlack = !taut;
      return;
    }
    if (taut && c._forceFlowWasSlack) {
      spawnCableForceFlow(c, deps);
      // Brief red flash on the sling body (same channel as cut-hover)
      c._isFlashing = true;
      c._flashStartTime = performance.now();
      c._forceFlowFlash = true;
      c._cutHoverFlash = true;
    }
    c._forceFlowWasSlack = !taut;
  });
}
