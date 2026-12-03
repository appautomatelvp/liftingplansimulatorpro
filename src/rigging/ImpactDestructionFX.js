// @purpose: Hệ thống phá hủy & va đập chuẩn Unreal/BeamNG: tính Hư Hại % theo động năng rơi 0.5*m*v^2, tia lửa kim loại & bụi bê tông InstancedMesh zero-GC, đứt dây chằng OOG trực quan
import * as THREE from 'three';

const _mat = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

/**
 * Pure Newtonian impact damage calculator [0..100%]:
 * Converts drop kinetic energy Ek = 0.5*m*v^2 (kJ) + detached fragile parts + crushed dunnage/straps
 * into an honest structural damage percentage for `#hud-damage`.
 */
export function computeKineticImpactDamagePct({
  massKg = 10000,
  impactSpeedMps = 0,
  brokenPartsCount = 0,
  crushedPartsCount = 0,
  dunnageCrushed = false,
  strapsBroken = false
} = {}) {
  const m = Math.max(100, Number(massKg) || 10000);
  const v = Math.max(0, Number(impactSpeedMps) || 0);
  let impactDmg = 0;
  if (v >= 1.1) {
    const ekKj = (0.5 * m * v * v) / 1000;
    impactDmg = Math.min(88, Math.round(Math.sqrt(ekKj) * 3.6));
  }
  const partDmg = Math.min(60, (Number(brokenPartsCount) || 0) * 14 + (Number(crushedPartsCount) || 0) * 8);
  const envDmg = (dunnageCrushed ? 8 : 0) + (strapsBroken ? 10 : 0);
  return Math.max(0, Math.min(100, impactDmg + partDmg + envDmg));
}

/**
 * Hides or restores intact orange OOG lashing strap meshes on a Flat Rack visual when
 * Coulomb sliding/impact snaps the lashing joint, so the wooden crate visibly breaks free!
 */
export function syncOogBrokenStrapsVisual(activeCargoVisual, strapsBroken = false) {
  if (!activeCargoVisual?.traverse) return 0;
  let toggled = 0;
  activeCargoVisual.traverse((obj) => {
    if (!obj || obj === activeCargoVisual) return;
    const nm = String(obj.name || '').toLowerCase();
    const isStrap = nm.includes('lash') || nm.includes('strap') || obj.userData?.isLashingStrap;
    if (!isStrap) return;
    if (strapsBroken) {
      if (obj.visible) {
        obj.userData._wasVisibleBeforeSnap = true;
        obj.visible = false;
        toggled++;
      }
    } else if (obj.userData._wasVisibleBeforeSnap) {
      obj.visible = true;
      delete obj.userData._wasVisibleBeforeSnap;
      toggled++;
    }
  });
  return toggled;
}

/**
 * Zero-GC pooled InstancedMesh particle system for metallic collision sparks & concrete impact dust.
 * Sleeps automatically (visible = false, 0 GPU cost) once all bursts settle.
 */
export function createImpactParticleBurstFX(scene) {
  const SPARK_COUNT = 44;
  const DUST_COUNT = 26;
  if (!scene) {
    return { triggerImpactBurst() {}, step() { return false; }, reset() {}, dispose() {} };
  }

  const sparkGeo = new THREE.BoxGeometry(0.035, 0.035, 0.22);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffae22, transparent: true, opacity: 0.95 });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.name = 'ImpactSparksInstanced';
  sparkMesh.visible = false;
  sparkMesh.frustumCulled = false;
  sparkMesh.userData.noShadow = true;

  const dustGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const dustMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.42, depthWrite: false });
  const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_COUNT);
  dustMesh.name = 'ImpactDustInstanced';
  dustMesh.visible = false;
  dustMesh.frustumCulled = false;
  dustMesh.userData.noShadow = true;

  scene.add(sparkMesh, dustMesh);

  const sparks = Array.from({ length: SPARK_COUNT }, () => ({
    alive: false, life: 0, maxLife: 0.55,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0
  }));
  const dusts = Array.from({ length: DUST_COUNT }, () => ({
    alive: false, life: 0, maxLife: 1.15,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.45
  }));

  let active = false;

  const triggerImpactBurst = ({ origin = { x: 0, y: 0.2, z: 0 }, intensity = 1, emitSparks = true, emitDust = true } = {}) => {
    const scale = THREE.MathUtils.clamp(Number(intensity) || 1, 0.3, 2.5);
    const ox = Number(origin.x) || 0, oy = Math.max(0.06, Number(origin.y) || 0.2), oz = Number(origin.z) || 0;
    if (emitSparks) {
      for (let i = 0; i < SPARK_COUNT; i++) {
        const p = sparks[i];
        const ang = (i / SPARK_COUNT) * Math.PI * 2 + (i % 5) * 0.27;
        const spd = (2.8 + (i % 7) * 0.95) * scale;
        p.alive = true; p.life = 0; p.maxLife = 0.38 + (i % 4) * 0.12;
        p.x = ox + Math.cos(ang) * 0.25; p.y = oy + 0.08; p.z = oz + Math.sin(ang) * 0.25;
        p.vx = Math.cos(ang) * spd; p.vy = (2.2 + (i % 5) * 0.85) * scale; p.vz = Math.sin(ang) * spd;
      }
      sparkMesh.visible = true;
    }
    if (emitDust) {
      for (let i = 0; i < DUST_COUNT; i++) {
        const d = dusts[i];
        const ang = (i / DUST_COUNT) * Math.PI * 2 + (i % 3) * 0.4;
        const spd = (1.1 + (i % 5) * 0.55) * scale;
        d.alive = true; d.life = 0; d.maxLife = 0.85 + (i % 4) * 0.2;
        d.x = ox + Math.cos(ang) * 0.4; d.y = Math.max(0.15, oy * 0.5); d.z = oz + Math.sin(ang) * 0.4;
        d.vx = Math.cos(ang) * spd; d.vy = (0.7 + (i % 3) * 0.35) * scale; d.vz = Math.sin(ang) * spd;
        d.s0 = 0.4 + (i % 4) * 0.22 * scale;
      }
      dustMesh.visible = true;
    }
    active = true;
  };

  const step = (dt = 1 / 60, floorY = 0) => {
    if (!active) return false;
    const h = Math.min(0.05, Math.max(1 / 240, dt));
    let anySpark = false, anyDust = false;

    for (let i = 0; i < SPARK_COUNT; i++) {
      const p = sparks[i];
      if (!p.alive) { _scale.set(0, 0, 0); _mat.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); sparkMesh.setMatrixAt(i, _mat); continue; }
      p.life += h;
      if (p.life >= p.maxLife) { p.alive = false; _scale.set(0, 0, 0); _mat.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); sparkMesh.setMatrixAt(i, _mat); continue; }
      anySpark = true;
      p.vy -= 9.81 * h;
      p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h;
      if (p.y < floorY + 0.03) { p.y = floorY + 0.03; p.vy = Math.abs(p.vy) * 0.35; p.vx *= 0.72; p.vz *= 0.72; }
      const fade = 1 - p.life / p.maxLife;
      _pos.set(p.x, p.y, p.z);
      _scale.set(fade, fade, 0.6 + fade * 1.4);
      _mat.compose(_pos, _quat.identity(), _scale);
      sparkMesh.setMatrixAt(i, _mat);
    }
    if (sparkMesh.visible) sparkMesh.instanceMatrix.needsUpdate = true;
    sparkMesh.visible = anySpark;

    for (let i = 0; i < DUST_COUNT; i++) {
      const d = dusts[i];
      if (!d.alive) { _scale.set(0, 0, 0); _mat.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); dustMesh.setMatrixAt(i, _mat); continue; }
      d.life += h;
      if (d.life >= d.maxLife) { d.alive = false; _scale.set(0, 0, 0); _mat.compose(_pos.set(0, -100, 0), _quat.identity(), _scale); dustMesh.setMatrixAt(i, _mat); continue; }
      anyDust = true;
      d.vx *= Math.exp(-2.2 * h); d.vz *= Math.exp(-2.2 * h); d.vy = Math.max(-0.2, d.vy - 1.2 * h);
      d.x += d.vx * h; d.y = Math.max(floorY + 0.12, d.y + d.vy * h); d.z += d.vz * h;
      const t = d.life / d.maxLife;
      const s = d.s0 * (1 + t * 2.2) * (1 - t * 0.65);
      _pos.set(d.x, d.y, d.z);
      _scale.set(s, s * 0.65, s);
      _mat.compose(_pos, _quat.identity(), _scale);
      dustMesh.setMatrixAt(i, _mat);
    }
    if (dustMesh.visible) dustMesh.instanceMatrix.needsUpdate = true;
    dustMesh.visible = anyDust;

    active = anySpark || anyDust;
    return active;
  };

  const reset = () => {
    for (const p of sparks) p.alive = false;
    for (const d of dusts) d.alive = false;
    sparkMesh.visible = false;
    dustMesh.visible = false;
    active = false;
  };

  const dispose = () => {
    scene.remove(sparkMesh, dustMesh);
    sparkGeo.dispose(); sparkMat.dispose();
    dustGeo.dispose(); dustMat.dispose();
  };

  return { triggerImpactBurst, step, reset, dispose };
}
