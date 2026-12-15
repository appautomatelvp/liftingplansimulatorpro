// @purpose: Bộ va chạm Vách Đặc 5 Mặt cho vỏ hộp rỗng (Open Top 4 thành thép + sàn đáy, Flat Rack sàn + 2 vách đầu) đảm bảo 0mm vật thể/mảnh vỡ cắt xuyên tường thép (SafeLift3D v7.6)
import * as THREE from 'three';

const _invQ = new THREE.Quaternion();
const _qShell = new THREE.Quaternion();
const _locPos = new THREE.Vector3();
const _locVel = new THREE.Vector3();
const _eTmp = new THREE.Euler();

/**
 * Builds local-space solid wall slabs for a hollow Open Top (4 walls + floor, open roof)
 * or Flat Rack (deck floor + front/rear end bulkheads, open sides & roof).
 */
export function buildHollowContainerShell(cargoPos, cargoQuat, state = {}, kind = 'opentop') {
  const L = Number(state?.L) || 12.192;
  const W = Number(state?.W) || 2.438;
  const H = Number(state?.H) || 2.591;
  const wallT = 0.10;
  const floorH = kind === 'flatrack' ? Math.max(0.32, Number(state?.measuredDeckTopY) || 0.42) : 0.16;
  const pos = cargoPos ? new THREE.Vector3(cargoPos.x || 0, cargoPos.y || H * 0.5, cargoPos.z || 0) : new THREE.Vector3(0, H * 0.5, 0);
  const quat = cargoQuat ? new THREE.Quaternion(cargoQuat.x || 0, cargoQuat.y || 0, cargoQuat.z || 0, cargoQuat.w ?? 1) : new THREE.Quaternion();

  const slabs = [
    // Deck / floor slab
    { name: 'floor', cx: 0, cy: -H * 0.5 + floorH * 0.5, cz: 0, hx: L * 0.5, hy: floorH * 0.5, hz: W * 0.5 },
    // Front (-X) & Rear (+X) steel end walls / bulkheads
    { name: 'wallFront', cx: -L * 0.5 + wallT * 0.5, cy: 0, cz: 0, hx: wallT * 0.5, hy: H * 0.5, hz: W * 0.5 },
    { name: 'wallRear', cx: L * 0.5 - wallT * 0.5, cy: 0, cz: 0, hx: wallT * 0.5, hy: H * 0.5, hz: W * 0.5 }
  ];

  if (kind === 'opentop') {
    // Left (-Z) & Right (+Z) solid steel side walls rising to wallTopY = +H/2 (roof stays OPEN!)
    slabs.push(
      { name: 'wallLeft', cx: 0, cy: 0, cz: -W * 0.5 + wallT * 0.5, hx: L * 0.5, hy: H * 0.5, hz: wallT * 0.5 },
      { name: 'wallRight', cx: 0, cy: 0, cz: W * 0.5 - wallT * 0.5, hx: L * 0.5, hy: H * 0.5, hz: wallT * 0.5 }
    );
  }

  _eTmp.setFromQuaternion(quat, 'XYZ');
  const rollDeg = Math.abs((_eTmp.x * 180) / Math.PI);
  return {
    kind, L, W, H, wallT, floorH, pos, quat, slabs, rollDeg,
    innerHalfX: L * 0.5 - wallT,
    innerHalfZ: W * 0.5 - wallT,
    floorTopLocalY: -H * 0.5 + floorH,
    wallTopLocalY: H * 0.5
  };
}

/**
 * Enforces solid 5-wall hollow containment on one rigid debris body (0mm wall clipping!):
 * - Inside Open Top (bottomY <= wallTopY & |roll| <= 35°): strictly clamped inside 4 steel walls; can ONLY exit UP over wallTopY!
 * - Outside Open Top / Flat Rack: pushed strictly outside every solid wall slab (floor + bulkheads + side walls).
 */
export function enforceHollowShellContainment(body, shell, { floorY = 0, gapM = 0.015 } = {}) {
  if (!body?.mesh || !shell) return false;
  _qShell.copy(shell.quat);
  _invQ.copy(_qShell).invert();
  _locPos.copy(body.mesh.position).sub(shell.pos).applyQuaternion(_invQ);
  const hx = body.hx ?? 0.25, hy = body.hy ?? 0.25, hz = body.hz ?? 0.25;
  let moved = false;

  const isInsideOpenTop = shell.kind === 'opentop'
    && body.insideBay === true
    && shell.rollDeg <= 35
    && (_locPos.y - hy) <= (shell.wallTopLocalY + 0.04);

  if (isInsideOpenTop) {
    const maxLx = Math.max(0.1, shell.innerHalfX - hx - gapM);
    const maxLz = Math.max(0.1, shell.innerHalfZ - hz - gapM);
    const minLy = shell.floorTopLocalY + hy + 0.005;
    if (_locPos.x > maxLx) { _locPos.x = maxLx; moved = true; }
    if (_locPos.x < -maxLx) { _locPos.x = -maxLx; moved = true; }
    if (_locPos.z > maxLz) { _locPos.z = maxLz; moved = true; }
    if (_locPos.z < -maxLz) { _locPos.z = -maxLz; moved = true; }
    if (_locPos.y < minLy) { _locPos.y = minLy; moved = true; }
    if (moved && body.vel) {
      _locVel.copy(body.vel).applyQuaternion(_invQ);
      if (Math.abs(_locPos.x) >= maxLx - 1e-4) _locVel.x *= -0.25;
      if (Math.abs(_locPos.z) >= maxLz - 1e-4) _locVel.z *= -0.25;
      if (_locPos.y <= minLy + 1e-4 && _locVel.y < 0) _locVel.y = -_locVel.y * 0.2;
      body.vel.copy(_locVel.applyQuaternion(_qShell));
    }
    if ((_locPos.y - hy) > (shell.wallTopLocalY + 0.02)) body.insideBay = false;
  } else {
    // External body or cleared top rail: push cleanly OUTSIDE every solid slab (floor, walls, bulkheads)
    if (body.insideBay && (_locPos.y - hy) > (shell.wallTopLocalY + 0.02)) body.insideBay = false;
    for (let i = 0; i < shell.slabs.length; i++) {
      const s = shell.slabs[i];
      const dx = _locPos.x - s.cx, dy = _locPos.y - s.cy, dz = _locPos.z - s.cz;
      const ox = (hx + s.hx + gapM) - Math.abs(dx); if (ox <= 0) continue;
      const oy = (hy + s.hy + gapM) - Math.abs(dy); if (oy <= 0) continue;
      const oz = (hz + s.hz + gapM) - Math.abs(dz); if (oz <= 0) continue;
      moved = true;
      if (oz <= ox && oz <= oy) {
        const dir = dz >= 0 ? 1 : -1;
        _locPos.z += dir * oz;
        if (body.vel) { _locVel.copy(body.vel).applyQuaternion(_invQ); if (_locVel.z * dir < 0) _locVel.z = -_locVel.z * 0.25; body.vel.copy(_locVel.applyQuaternion(_qShell)); }
      } else if (ox <= oy) {
        const dir = dx >= 0 ? 1 : -1;
        _locPos.x += dir * ox;
        if (body.vel) { _locVel.copy(body.vel).applyQuaternion(_invQ); if (_locVel.x * dir < 0) _locVel.x = -_locVel.x * 0.25; body.vel.copy(_locVel.applyQuaternion(_qShell)); }
      } else {
        const dir = dy >= 0 ? 1 : -1;
        _locPos.y += dir * oy;
        if (body.vel && dir > 0 && body.vel.y < 0) body.vel.y = 0;
      }
    }
  }

  if (moved) {
    body.mesh.position.copy(_locPos.applyQuaternion(_qShell).add(shell.pos));
    const minY = floorY + hy + 0.002;
    if (body.mesh.position.y < minY) body.mesh.position.y = minY;
  }
  return moved;
}

/** Measures maximum penetration (mm) between a list of dynamic bodies and solid hollow container wall slabs. */
export function measureHollowWallPenetrationMm(bodies, shell) {
  if (!Array.isArray(bodies) || !shell?.slabs?.length) return 0;
  _qShell.copy(shell.quat); _invQ.copy(_qShell).invert();
  let maxMm = 0;
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i]; if (!b?.mesh) continue;
    const hx = b.hx ?? 0.25, hy = b.hy ?? 0.25, hz = b.hz ?? 0.25;
    _locPos.copy(b.mesh.position).sub(shell.pos).applyQuaternion(_invQ);
    for (let j = 0; j < shell.slabs.length; j++) {
      const s = shell.slabs[j];
      const ox = (hx + s.hx) - Math.abs(_locPos.x - s.cx); if (ox <= 0) continue;
      const oy = (hy + s.hy) - Math.abs(_locPos.y - s.cy); if (oy <= 0) continue;
      const oz = (hz + s.hz) - Math.abs(_locPos.z - s.cz); if (oz <= 0) continue;
      const penMm = Math.min(ox, oy, oz) * 1000;
      if (penMm > maxMm) maxMm = penMm;
    }
  }
  return +maxMm.toFixed(2);
}
