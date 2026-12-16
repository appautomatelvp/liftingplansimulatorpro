// @purpose: Đặt điểm nâng Lift Point, tính neo 3D trên dầm/ma ní/khuyên cáp và hình học dầm tầng (đồng bộ Pad-Eyes chuẩn ISO của STS.html)
import { STS_ISO, computeStsLiftingPointsLocal } from '../../../core/StsSpreaderIsoSpecs.js';

const _anchorTierWeak = new WeakMap();

export function spreaderLocalAnchor(i, deps) {
    const { THREE, state, tierPlan, memberSpec, getLPBoundingSpan, STS_TWISTLOCK_FOOT_Y, spanBase } = deps;
    const type = state.beamType;
    if (type === 'inline4' || type === 'inline8' || type === 'spatial8') {
        const memKey = state.gear?.members
            ? Object.entries(state.gear.members).map(([k, v]) => `${k}:${v?.lengthM ?? ''},${v?.aM ?? ''},${v?.bM ?? ''}`).join(';')
            : '';
        const stamp = `${type}|${state.L}|${state.W}|${state.H}|${state.hangerSlingLength ?? ''}|${memKey}`;
        let cached = _anchorTierWeak.get(state);
        if (!cached || cached.stamp !== stamp) {
            cached = { stamp, plan: tierPlan(type) };
            _anchorTierWeak.set(state, cached);
        }
        const plan = cached.plan;
        if (plan) {
            const hit = plan.cables.find(c => c.role === 'leg' && c.index === i);
            if (hit && hit.a && hit.a.kind === 'body') {
                const host = plan.bodies.find(b => b.id === hit.a.id);
                if (host) return host.origin.clone().add(new THREE.Vector3(hit.a.local[0], hit.a.local[1], hit.a.local[2]));
            }
        }
    }
    const posX = i === 0 || i === 3;
    const posZ = i === 0 || i === 1;
    if (type === 'spreader') {
        const m = memberSpec('main');
        return new THREE.Vector3(posX ? m.a : m.b, -0.22, posZ ? 0.16 : -0.16);
    }
    if (type === 'lifting_beam') {
        const { spanX, spanZ } = getLPBoundingSpan();
        const yOff = state.liftingBeamBottomMode === 'direct' ? STS_TWISTLOCK_FOOT_Y : -0.22;
        return new THREE.Vector3(posX ? spanX * 0.5 : -spanX * 0.5, yOff, posZ ? spanZ * 0.5 : -spanZ * 0.5);
    }
    if (type === 'cascaded' || type === 'modular_truss') {
        const top = memberSpec(type === 'modular_truss' ? 'truss' : 'top');
        const bar = memberSpec(posX ? 'lowPlus' : 'lowMinus');
        return new THREE.Vector3(posX ? top.a : top.b, -0.18, posZ ? bar.a : bar.b);
    }
    if (type === 'frame') {
        const rail = memberSpec(posZ ? 'railPos' : 'railNeg');
        const end = memberSpec(posX ? 'endPos' : 'endNeg');
        return new THREE.Vector3(posX ? rail.a : rail.b, -0.18, posZ ? end.a : end.b);
    }
    if (type === 'basket') {
        const bar = memberSpec(posX ? 'barPos' : 'barNeg');
        const x = posX ? spanBase().spanX / 2 : -spanBase().spanX / 2;
        return new THREE.Vector3(x, -0.14, posZ ? bar.a : bar.b);
    }
    if (type === 'container_spreader') {
        const sx = posX ? 1 : -1;
        const sz = posZ ? 1 : -1;
        const rawPts = Array.isArray(state.stsLiftingPointsLocal) && state.stsLiftingPointsLocal.length >= 4
            ? state.stsLiftingPointsLocal
            : computeStsLiftingPointsLocal(
                {
                    fleet: state.stsFleetFamily || (state.stsAttachMode === 'ohf' ? 'ohf' : 'twin_sts'),
                    mode: state.stsIsoMode || (state.stsTwinLift ? '2x20ft_cell' : (state.stsSizeFt || 40)),
                    tandemGap: state.stsTandemGapM,
                    hasTwinLift: true
                },
                STS_ISO.APP_SEATING_OFFSET_Y
            );
        const pts = rawPts.filter((p) => p.role !== 'ramshorn');
        const hitPt = pts.find((p) => p.xSide === sx && p.zSide === sz) || pts[0];
        if (hitPt) return new THREE.Vector3(hitPt.x, hitPt.y, hitPt.z);
    }
    const { spanX, spanZ } = getLPBoundingSpan();
    const yOff = type === 'container_spreader' ? -0.28 : 0;
    return new THREE.Vector3(posX ? spanX / 2 : -spanX / 2, yOff, posZ ? spanZ / 2 : -spanZ / 2);
}

export function slingAnchorWorld(i, rig, deps) {
    const { state, phy, attachWorld } = deps;
    const cable = (phy.cables || []).find(c => c.role === 'leg' && c.index === i);
    if (cable) return attachWorld(cable.a);
    if (state.beamType === 'none') return rig.master.clone();
    return spreaderLocalAnchor(i, deps).applyQuaternion(rig.frameQ).add(rig.spreaderPos);
}

export function padEyeRingWorld(i, deps) {
    const { THREE, state, phy, isStsDirectAttach } = deps;
    const fallenHalf = (phy && phy.twinFallen && (
        (i === 1 || i === 2) ? phy.twinFallen.A
            : (i === 0 || i === 3) ? phy.twinFallen.B
                : null
    )) || null;
    if (fallenHalf && fallenHalf.x && fallenHalf.q) {
        const loc = (fallenHalf.lugLocal && fallenHalf.lugLocal[i])
            ? fallenHalf.lugLocal[i].clone()
            : new THREE.Vector3(0, (fallenHalf.half && fallenHalf.half.hy) || 1.2, 0);
        const n = new THREE.Vector3(0, 1, 0).applyQuaternion(fallenHalf.q).normalize();
        const ring = loc.applyQuaternion(fallenHalf.q).add(fallenHalf.x);
        const stsDirect = typeof isStsDirectAttach === 'function' && isStsDirectAttach();
        if (!stsDirect) ring.addScaledVector(n, 0.12);
        return { ring, n };
    }
    const rawNorm = (state.lugNormals && state.lugNormals[i]) ? state.lugNormals[i] : null;
    const n = (rawNorm && typeof rawNorm.clone === 'function')
        ? rawNorm.clone()
        : new THREE.Vector3(rawNorm?.x || 0, rawNorm?.y !== undefined ? rawNorm.y : 1, rawNorm?.z || 0);
    if (n.lengthSq() < 0.25) n.set(0, 1, 0);
    const q = (phy && phy.cargoQuat) ? phy.cargoQuat : new THREE.Quaternion();
    const pCargo = (phy && phy.cargoPos) ? phy.cargoPos : new THREE.Vector3();
    n.normalize().applyQuaternion(q);

    let rawLug = (state.lugs && state.lugs[i]) ? state.lugs[i] : null;
    let lug = (rawLug && typeof rawLug.clone === 'function')
        ? rawLug.clone()
        : (rawLug ? new THREE.Vector3(rawLug.x || 0, rawLug.y || 0, rawLug.z || 0) : null);
    if (!lug) {
        const sx = (i === 0 || i === 3) ? 1 : -1;
        const sz = (i === 0 || i === 1) ? 1 : -1;
        const L = state.L || 6.0, W = state.W || 2.4, H = state.H || 2.5;
        lug = new THREE.Vector3(sx * (L * 0.44), H * 0.48, sz * (W * 0.44));
    }
    const ring = lug.clone().applyQuaternion(q).add(pCargo);
    if (phy && phy.cornerSag && phy.cornerSag[i]) ring.y -= phy.cornerSag[i];
    const stsDirect = typeof isStsDirectAttach === 'function' && isStsDirectAttach();
    if (!stsDirect) ring.addScaledVector(n, 0.12);
    return { ring, n };
}

export function cargoShackleScale(i, deps) {
    const { THREE, state } = deps;
    const jaw = state.gear && state.gear.shackles && state.gear.shackles[i] ? state.gear.shackles[i].jawMm : 44;
    return THREE.MathUtils.clamp((jaw || 44) / 44, 0.45, 2.4);
}

export function slingCrownWorld(i, deps) {
    const { THREE, state, phy, HOOK_MASTER_OFFSET_Y, isStsDirectAttach, computeRigPose, hardwareCrownOffset } = deps;
    const { ring, n } = padEyeRingWorld(i, deps);
    let dir = (n && typeof n.clone === 'function') ? n.clone() : new THREE.Vector3(0, 1, 0);
    if (typeof isStsDirectAttach === 'function' && isStsDirectAttach()) {
        return { ring: ring || new THREE.Vector3(), dir, crown: (ring && ring.clone) ? ring.clone() : new THREE.Vector3() };
    }
    const target = state.beamType === 'none'
        ? new THREE.Vector3(phy.hookPos.x, phy.hookPos.y + HOOK_MASTER_OFFSET_Y, phy.hookPos.z)
        : slingAnchorWorld(i, computeRigPose(), deps);
    const to = (target && ring) ? target.clone().sub(ring) : new THREE.Vector3(0, 1, 0);
    if (to.lengthSq() > 0.04) dir = to.normalize();
    const crownDist = hardwareCrownOffset(state.hwType || 'bow_shackle', cargoShackleScale(i, deps));
    const crown = (ring && typeof ring.clone === 'function') ? ring.clone().addScaledVector(dir, crownDist) : new THREE.Vector3();
    return { ring: ring || new THREE.Vector3(), dir, crown };
}

export function lugEyeWorld(i, deps) {
    return slingCrownWorld(i, deps).crown;
}

export function placeLiftPoints(deps) {
    const {
        THREE, state, phy, HOOK_MASTER_OFFSET_Y,
        cargoRootGroup, padEyeMeshes, hwMeshes,
        isStsDirectAttach, computeRigPose, pathLeaveArrive,
        legRestLength, getRigSpec, tensionQuaternion, orientPadEyeToPin
    } = deps;
    if (!cargoRootGroup) return;
    if (typeof window !== 'undefined' && window.SafeLiftDestructionFx?.isCrateShattered?.()) return;
    if (typeof isStsDirectAttach === 'function' && isStsDirectAttach()) {
        for (let i = 0; i < padEyeMeshes.length; i++) {
            if (padEyeMeshes[i]) padEyeMeshes[i].visible = false;
            if (hwMeshes[i]) hwMeshes[i].visible = false;
        }
        return;
    }
    cargoRootGroup.updateMatrixWorld(true);
    const invQ = phy.cargoQuat.clone().invert();
    for (let i = 0; i < state.lugs.length; i++) {
        if (!state.lugs[i] || !padEyeMeshes[i] || !hwMeshes[i]) continue;
        padEyeMeshes[i].visible = true;
        hwMeshes[i].visible = true;
        const sag = new THREE.Vector3(0, -(phy.cornerSag[i] || 0), 0).applyQuaternion(invQ);
        padEyeMeshes[i].position.copy(state.lugs[i]).add(sag);
        const fit = slingCrownWorld(i, deps);
        const anchor = state.beamType === 'none'
            ? new THREE.Vector3(phy.hookPos.x, phy.hookPos.y + HOOK_MASTER_OFFSET_Y, phy.hookPos.z)
            : slingAnchorWorld(i, computeRigPose(), deps);
        const dir = pathLeaveArrive(anchor, fit.ring, legRestLength(i, getRigSpec())).arrive;
        const pinW = fit.ring;
        const nLoc = (state.lugNormals && state.lugNormals[i]) ? state.lugNormals[i] : new THREE.Vector3(0, 1, 0);
        const nWorld = nLoc.clone().applyQuaternion(phy.cargoQuat).normalize();
        const pinAxis = new THREE.Vector3().crossVectors(dir, nWorld);
        if (pinAxis.lengthSq() < 1e-6) pinAxis.set(1, 0, 0).applyQuaternion(phy.cargoQuat);
        else pinAxis.normalize();
        orientPadEyeToPin(padEyeMeshes[i], nLoc, pinAxis);
        padEyeMeshes[i].updateMatrixWorld(true);
        let worldQ;
        if (deps.RIG && deps.RIG.computeCoplanarShackleQuaternion) {
            const peHoleW = new THREE.Vector3(0, 0, 1).applyQuaternion(padEyeMeshes[i].getWorldQuaternion(new THREE.Quaternion())).normalize();
            worldQ = deps.RIG.computeCoplanarShackleQuaternion(THREE, dir, peHoleW);
        } else {
            worldQ = tensionQuaternion(fit.ring, fit.ring.clone().add(dir));
        }
        hwMeshes[i].position.copy(cargoRootGroup.worldToLocal(pinW));
        hwMeshes[i].quaternion.copy(invQ.clone().multiply(worldQ));
    }
}

export function hasExplicitCableLength(item, role, state) {
    if (!item || item.lengthM == null) return false;
    if (item.userSet || state.slingUserSet) return true;
    const factoryPlaceholder = role === 'upper' ? 8.0 : 2.0;
    return Math.abs(item.lengthM - factoryPlaceholder) > 0.005;
}

export function cascadedSubBeamHalfSpan(deps) {
    const { state, memberSpec } = deps;
    try {
        if (typeof memberSpec === 'function') {
            const plus = memberSpec('lowPlus');
            if (plus) return Math.max(0.35, Math.abs(plus.a - plus.b) * 0.5);
        }
    } catch (_) { /* member catalog may not be ready during early boot */ }
    return Math.max(0.50, (state.W || 2.438) * 0.45);
}

export function cascadedTopOffsetY(hangerLenM, deps) {
    const { state, getRigSpec } = deps;
    const hangerM = (hangerLenM != null)
        ? hangerLenM
        : ((state.hangerSlingLength != null)
            ? state.hangerSlingLength
            : ((typeof getRigSpec === 'function' && getRigSpec().hanger) || 2.0));
    const halfZ = cascadedSubBeamHalfSpan(deps);
    const pinClear = 0.40;
    const vert = Math.sqrt(Math.max(0.36, Number(hangerM) * Number(hangerM) - halfZ * halfZ));
    const minY = (state.beamType === 'modular_truss') ? 1.25 : 1.40;
    return Math.max(minY, vert + pinClear);
}
