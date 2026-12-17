// @purpose: Giữ chuẩn pháp tuyến đầu dây xích ổn định theo thời gian (0°/90° không lật chiều), cung cấp lực căng tự trọng tối thiểu giữ ma ní thẳng dây khi nguyên vẹn & bám khít Master Link
let _sc = null;
const tmp = (T) => _sc || (_sc = {
  t: new T.Vector3(), nP: new T.Vector3(), z: new T.Vector3(), fb: new T.Vector3(),
  q: new T.Quaternion(), ml: new T.Vector3(), delta: new T.Vector3()
});

/**
 * Computes a temporally continuous normal `zEnd` perpendicular to `leaveDir` and aligned with the red
 * end-link plane (⊥ parent shackle/padeye plane normal `parentNormal`, or Master Link coupling normal).
 * Prevents sudden 90° / 180° chain link twisting when curves flip across axes or between Demo frames.
 */
export function resolveStableChainEndNormal(THREE, slingObj, leaveDir, parentNormal = null, masterCouplingNormal = null) {
  const s = tmp(THREE);
  s.t.copy(leaveDir || s.fb.set(0, -1, 0));
  if (s.t.lengthSq() < 1e-8) s.t.set(0, -1, 0);
  else s.t.normalize();

  let hasCandidate = false;
  if (masterCouplingNormal && masterCouplingNormal.isVector3 && masterCouplingNormal.lengthSq() > 1e-8) {
    s.z.copy(masterCouplingNormal).addScaledVector(s.t, -masterCouplingNormal.dot(s.t));
    if (s.z.lengthSq() > 0.02) { s.z.normalize(); hasCandidate = true; }
  }
  if (!hasCandidate && parentNormal && parentNormal.isVector3 && parentNormal.lengthSq() > 1e-8) {
    s.nP.copy(parentNormal).normalize();
    s.z.crossVectors(s.nP, s.t);
    if (s.z.lengthSq() > 0.02) { s.z.normalize(); hasCandidate = true; }
  }

  const prev = slingObj?._prevChainZEnd;
  const prevT = slingObj?._prevChainLeaveDir;
  if (!hasCandidate && prev && prev.isVector3 && prev.lengthSq() > 1e-8) {
    s.z.copy(prev);
    if (prevT && prevT.isVector3 && prevT.lengthSq() > 1e-8) {
      const dotT = Math.max(-1, Math.min(1, prevT.dot(s.t)));
      if (dotT > -0.999 && dotT < 0.999999) {
        s.q.setFromUnitVectors(prevT, s.t);
        s.z.applyQuaternion(s.q);
      }
    }
    s.z.addScaledVector(s.t, -s.z.dot(s.t));
    if (s.z.lengthSq() > 1e-8) { s.z.normalize(); hasCandidate = true; }
  }

  if (!hasCandidate) {
    if (Math.abs(s.t.y) < 0.92) s.z.set(0, 1, 0).cross(s.t);
    else s.z.set(1, 0, 0).cross(s.t);
    if (s.z.lengthSq() < 1e-8) s.z.set(0, 0, 1);
    s.z.normalize();
  }

  if (prev && prev.isVector3 && prev.lengthSq() > 1e-8) {
    if (prevT && prevT.isVector3 && prevT.lengthSq() > 1e-8) {
      const dotT = Math.max(-1, Math.min(1, prevT.dot(s.t)));
      if (dotT > -0.999 && dotT < 0.999999) {
        s.q.setFromUnitVectors(prevT, s.t);
        s.fb.copy(prev).applyQuaternion(s.q);
      } else {
        s.fb.copy(prev);
      }
    } else {
      s.fb.copy(prev);
    }
    if (s.z.dot(s.fb) < 0) s.z.negate();
  }

  if (slingObj) {
    if (!slingObj._prevChainZEnd) slingObj._prevChainZEnd = s.z.clone();
    else slingObj._prevChainZEnd.copy(s.z);
    if (!slingObj._prevChainLeaveDir) slingObj._prevChainLeaveDir = s.t.clone();
    else slingObj._prevChainLeaveDir.copy(s.t);
  }
  return s.z.clone();
}

/**
 * Returns realistic minimum self-weight pull (N) transmitted by an intact attached sling/chain onto its
 * end shackles so shackles track the attached chain/cable exit tangent instead of flopping 76° sideways
 * away from the sling. Severed/detached shackles (`cable.broken`) return 0 and droop freely under gravity.
 */
export function resolveAttachedSlingSelfWeightPullN({ cable = null, look = 'wire', diaMm = 16, chordM = 1, pullDirWorld = null } = {}) {
  if (!cable || cable.broken || (Number(chordM) || 0) <= 0.28) return 0;
  const liveT = Number(cable.tensionT) || 0;
  const dirY = pullDirWorld && Number.isFinite(pullDirWorld.y) ? pullDirWorld.y : 0;
  // Truly slack unloaded sling: never yank an inverted/sideways shackle upward against gravity!
  if (cable.slack && liveT < 0.05 && dirY > -0.25) return 0;
  const d = Math.max(8, Number(diaMm) || 16);
  const kgPerM = look === 'chain' ? 0.022 * d * d : (look === 'web' || look === 'round_sling' ? 0.85 : 0.004 * d * d);
  const estMassKg = Math.max(8, kgPerM * Math.max(1.2, Number(cable.L0) || Number(chordM) || 2));
  const raw = Math.max(480, Math.min(1800, 420 + estMassKg * 9.81 * 0.65));
  return cable.slack && liveT < 0.05 ? raw * 0.55 : raw;
}

/**
 * Tracks the live world-space Master Link coupling seat for hook-attached slings (`cb.a.kind === 'hook'`)
 * on every frame (including staggered Demo frames) so top chain/rope eyes never separate from the Master Link.
 */
export function resolveLiveHookMasterSeatWorld(THREE, slingObj, hookAssemblyGroup, attachWorld, cable, outVec, inRafStep = false) {
  const s = tmp(THREE);
  if (slingObj?.masterSeatDirect && slingObj.pinA?.isVector3) {
    if (hookAssemblyGroup) {
      hookAssemblyGroup.getWorldPosition(s.ml);
      if (inRafStep && slingObj._lastHookWorldPos?.isVector3) {
        s.delta.subVectors(s.ml, slingObj._lastHookWorldPos);
        slingObj.pinA.add(s.delta);
        if (slingObj.pathPoints?.[0]) {
          // Shift rendered hook anchor slightly only when hook moved during a render/Demo step between draw_update ticks
          slingObj._pendingHookDelta = slingObj._pendingHookDelta
            ? slingObj._pendingHookDelta.copy(s.delta)
            : s.delta.clone();
        }
      } else if (slingObj._pendingHookDelta?.isVector3) {
        slingObj._pendingHookDelta.set(0, 0, 0);
      }
      if (!slingObj._lastHookWorldPos) slingObj._lastHookWorldPos = s.ml.clone();
      else slingObj._lastHookWorldPos.copy(s.ml);
    }
    return outVec.copy(slingObj.pinA);
  }
  if (cable?.a && typeof attachWorld === 'function') return outVec.copy(attachWorld(cable.a));
  if (slingObj?.pinA?.isVector3) return outVec.copy(slingObj.pinA);
  return null;
}
