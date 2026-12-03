// @purpose: Động lực học đầu dây cáp bị đứt (rơi, va chạm vật rắn, kéo đuôi lơ lửng) tách từ cables_break.js
import { ensureCableBreakState } from './CableBreakLifecycle.js';

export function settleBrokenTipOnSolids(tip, vel, previous, pad, deps) {
  const { THREE, phy, state, RIG, supportY, supportNormal, cargoRoofAtXZ, pushPointClear } = deps;
  const radius = Math.max(0.018, pad || 0.024);
  const floor = supportY(tip.x, tip.z) + radius;
  let touching = false;
  let normal = null;
  if (tip.y < floor) {
    tip.y = floor;
    touching = true;
    normal = supportNormal
      ? supportNormal(tip.x, tip.z)
      : new THREE.Vector3(0, 1, 0);
  }

  // The cargo's local +Y is the normal of its tilted roof. Removing
  // only the into-surface velocity retains the gravity component along
  // the roof, so the loose end actually slides off an inclined box.
  const roofY = cargoRoofAtXZ
    ? cargoRoofAtXZ(tip.x, tip.z, radius)
    : null;
  if (roofY != null && tip.y < roofY) {
    tip.y = roofY;
    touching = true;
    normal = new THREE.Vector3(0, 1, 0).applyQuaternion(phy.cargoQuat).normalize();
  }

  // Account for sides, beams and the cargo outer skin as well. This
  // prevents a high-speed free end from tunnelling through a lid/rail.
  if (pushPointClear) {
    const clear = pushPointClear(tip, radius, new Set());
    const correction = clear.clone().sub(tip);
    if (correction.lengthSq() > 1e-10) {
      tip.copy(clear);
      touching = true;
      normal = correction.normalize();
    }
  }
  if (previous && RIG && RIG.applyBrokenTipCCD) {
    const ccd = RIG.applyBrokenTipCCD(tip, vel, previous, radius, phy.cargoPos, phy.cargoQuat, state, supportY(tip.x, tip.z));
    if (ccd.collided) { touching = true; normal = ccd.normal; }
  }
  if (!touching || !normal) return;
  const into = vel.dot(normal);
  if (into < 0) {
    // Elastic metallic/concrete bounce (e = 0.30) when fast; quiet settle below 0.08 m/s
    const bounceE = Math.abs(into) < 0.08 ? 0 : 0.30;
    vel.addScaledVector(normal, -(1 + bounceE) * into);
  }
  // Kinetic slide friction (mu ≈ 0.45) kills tangential jitter without pinning on steep slopes
  const vn = normal.clone().multiplyScalar(vel.dot(normal));
  vel.sub(vn).multiplyScalar(0.55).add(vn);
  if (vel.length() < 0.04) vel.set(0, 0, 0);
}

export function stepFreeRopeTip(tip, vel, pin, restLen, dt, opts, deps) {
  if (!tip || !vel || !pin) return;
  const { THREE, G_EARTH, supportY, pushPointClear } = deps;
  const L = Math.max(0.12, restLen || 0.5);
  const previous = tip.clone();
  const wasTaut = !!(opts && opts.wasTaut);
  const age = (opts && opts.age != null) ? opts.age : 0;
  // Gravity always on; after the whip window, settle hard to a vertical hang
  vel.y -= G_EARTH * dt * (wasTaut ? 1.2 : 1.55);

  // Rest pose = straight down under the pin (same XZ). Only nudge aside if a solid blocks.
  const floorY = supportY
    ? supportY(pin.x, pin.z) + 0.034
    : (pin.y - L);
  const dropIdeal = Math.min(L * 0.995, Math.max(0.18, L * 0.98));
  const hangTarget = new THREE.Vector3(
    pin.x,
    pin.y - Math.min(dropIdeal, Math.max(0.10, pin.y - floorY)),
    pin.z
  );
  if (pushPointClear) {
    let ht = hangTarget.clone();
    const sideSign = (opts && opts.sideSign) ? opts.sideSign : 1;
    for (let k = 0; k < 5; k++) {
      const cleared = pushPointClear(ht, 0.030, new Set());
      const blockedUp = cleared.y > pin.y - 0.06 || cleared.distanceToSquared(ht) > 1e-6 && cleared.y > ht.y + 0.01;
      ht.copy(cleared);
      // Free air under pin is preferred; only step aside when jammed into a solid/roof
      if (ht.y <= pin.y - 0.08 && Math.hypot(ht.x - pin.x, ht.z - pin.z) < 0.35) break;
      if (!blockedUp && ht.y <= pin.y - 0.05) break;
      ht.set(
        pin.x + sideSign * (0.05 + k * 0.07),
        pin.y - Math.min(dropIdeal, Math.max(0.16, pin.y - floorY)),
        pin.z
      );
    }
    if (ht.y > pin.y - 0.04) ht.y = pin.y - Math.min(dropIdeal, 0.22);
    hangTarget.copy(ht);
  }

  const spd = vel.length();
  // Whip phase: keep momentum. Settle phase: yank tip under the pin.
  const whipWindow = wasTaut ? 0.55 : 0.18;
  const settling = age > whipWindow || spd < (wasTaut ? 1.1 : 0.55);
  const toHang = hangTarget.clone().sub(tip);
  if (toHang.lengthSq() > 1e-6) {
    const bias = settling ? 14.0 : (wasTaut && spd > 1.2 ? 1.8 : 6.0);
    vel.addScaledVector(toHang.normalize(), Math.min(settling ? 12.0 : 7.0, toHang.length() * bias) * dt);
  }
  // Kill sideways motion once settling so the stub ends "thẳng đuột" down
  if (settling) {
    vel.x *= Math.max(0, 1 - 6.5 * dt);
    vel.z *= Math.max(0, 1 - 6.5 * dt);
    // Soft positional pull toward vertical hang
    tip.x = THREE.MathUtils.lerp(tip.x, hangTarget.x, Math.min(1, 4.5 * dt));
    tip.z = THREE.MathUtils.lerp(tip.z, hangTarget.z, Math.min(1, 4.5 * dt));
  }
  if (spd > 0.05) vel.addScaledVector(vel, -Math.min(3.2, (settling ? 1.4 : (wasTaut ? 0.4 : 0.9)) * spd) * dt / spd);
  tip.addScaledVector(vel, dt);
  settleBrokenTipOnSolids(tip, vel, previous, 0.034, deps);

  // Hard rule: free tip never above the pin
  if (tip.y > pin.y + 0.02) {
    tip.y = THREE.MathUtils.lerp(tip.y, pin.y - 0.1, 0.8);
    if (vel.y > 0) vel.y = -Math.abs(vel.y) - 0.5;
  }

  // Length constraint from pin
  let rel = tip.clone().sub(pin);
  let dist = rel.length();
  if (!(dist > 1e-6)) {
    tip.copy(hangTarget);
    settleBrokenTipOnSolids(tip, vel, previous, 0.034, deps);
    if (opts && opts.settleKey && opts.breakState) opts.breakState[opts.settleKey] = 1;
    return;
  }
  if (dist > L) {
    tip.copy(pin).addScaledVector(rel.multiplyScalar(1 / dist), L);
    const n = tip.clone().sub(pin).normalize();
    const vRad = vel.dot(n);
    if (vRad > 0) vel.addScaledVector(n, -vRad);
  }
  settleBrokenTipOnSolids(tip, vel, previous, 0.034, deps);
  if (pushPointClear) {
    const cleared = pushPointClear(tip, 0.036, new Set());
    if (cleared.y > pin.y + 0.02) {
      // Prefer stay under pin; only slide aside if roof keeps ejecting up
      cleared.set(hangTarget.x, Math.min(cleared.y, pin.y - 0.08), hangTarget.z);
      tip.copy(pushPointClear(cleared, 0.036, new Set()));
      if (tip.y > pin.y) tip.y = pin.y - 0.05;
    } else {
      const corr = cleared.clone().sub(tip);
      if (corr.lengthSq() > 1e-10) {
        tip.copy(cleared);
        const cn = corr.normalize();
        const into = vel.dot(cn);
        if (into < 0) vel.addScaledVector(cn, -into);
      }
    }
    rel = tip.clone().sub(pin);
    dist = rel.length();
    if (dist > L && dist > 1e-6) {
      tip.copy(pin).addScaledVector(rel.multiplyScalar(1 / dist), L);
      if (tip.y > pin.y) tip.y = pin.y - 0.02;
      settleBrokenTipOnSolids(tip, vel, previous, 0.034, deps);
    }
  }

  // When fully settled, snap tip under pin so render path is vertical
  if (settling && vel.length() < 0.45) {
    tip.x = THREE.MathUtils.lerp(tip.x, hangTarget.x, 0.35);
    tip.z = THREE.MathUtils.lerp(tip.z, hangTarget.z, 0.35);
    tip.y = Math.min(tip.y, hangTarget.y + 0.02);
    if (opts && opts.breakState && opts.settleKey) {
      opts.breakState[opts.settleKey] = Math.min(1, (opts.breakState[opts.settleKey] || 0) + dt * 1.8);
    }
  } else if (opts && opts.breakState && opts.settleKey) {
    opts.breakState[opts.settleKey] = Math.max(0, (opts.breakState[opts.settleKey] || 0) - dt * 0.6);
  }
  const finalRel = tip.clone().sub(pin);
  const finalDist = finalRel.length();
  if (finalDist > L && finalDist > 1e-6) {
    tip.copy(pin).addScaledVector(finalRel.multiplyScalar(1 / finalDist), L);
  }
}

// Attachment only feels the stub's own hanging weight — never the far-side payload.
export function applyHangingStubPull(end, pin, tip, restLen, massKg, dt, invMass, invI, vCom, omega, deps) {
  if (!end || end.kind === 'hook' || !(massKg > 0.05) || !pin || !tip) return;
  const L = Math.max(0.12, restLen || 0.5);
  const delta = tip.clone().sub(pin);
  const dist = delta.length();
  if (!(dist > 0.04) || dist < L * 0.92) return;
  const n = delta.multiplyScalar(1 / dist); // pin → tip (rope pulls attachment toward tip)
  const vertical = Math.max(0, -n.y);
  const T = massKg * deps.G_EARTH * (0.35 + 0.65 * vertical);
  deps.kickEnd(end, n, T * dt, invMass, invI, vCom, omega);
}

export function integrateBrokenCableStubs(dt, invMass, invI, vCom, omega, deps) {
  const { phy, cableIsBroken, attachWorld } = deps;
  (phy.cables || []).forEach(c => {
    if (!cableIsBroken(c)) {
      if (c.break) c.break = null;
      return;
    }
    const br = ensureCableBreakState(c, deps);
    if (!br) return;
    br.age = (br.age || 0) + dt;
    const pinU = attachWorld(c.a);
    const pinL = attachWorld(c.b);
    const whipOpts = { wasTaut: !!br.wasTaut, age: br.age, breakState: br };
    stepFreeRopeTip(br.tipU, br.velU, pinU, br.upperLen, dt, { ...whipOpts, sideSign: -1, settleKey: 'settleU' }, deps);
    stepFreeRopeTip(br.tipL, br.velL, pinL, br.lowerLen, dt, { ...whipOpts, sideSign: 1, settleKey: 'settleL' }, deps);
    applyHangingStubPull(c.a, pinU, br.tipU, br.upperLen, br.massU, dt, invMass, invI, vCom, omega, deps);
    applyHangingStubPull(c.b, pinL, br.tipL, br.lowerLen, br.massL, dt, invMass, invI, vCom, omega, deps);
  });
}
