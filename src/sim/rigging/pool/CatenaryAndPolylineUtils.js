// @purpose: Đường cong võng catenary, đoạn dây đứt rũ xuống, quaternion lực căng và làm mượt polyline

import { pushOutOfCargoShellWorld } from './CargoShellPushAndTopY.js';
import { pushPointClear } from './RopeClearanceAndWrap.js';
import { polylineLength } from './RopeLengthAndBendSolver.js';

// Broken stub path: whip may swing the tip, but the settled shape is a
// near-vertical hang under the pin — tip points straight down (no fishhook).
export function buildBrokenStubHangPath(pin, tip, ropeLen, N, settleAmt, deps) {
    const { THREE, supportY } = deps;
    const n = Math.max(4, N | 0);
    const L = Math.max(0.12, ropeLen || pin.distanceTo(tip));
    const settle = THREE.MathUtils.clamp(settleAmt != null ? settleAmt : 0, 0, 1);
    const floorY = (typeof supportY === 'function') ? supportY(pin.x, pin.z) + 0.03 : (pin.y - L);
    const hangTip = new THREE.Vector3(
        pin.x,
        pin.y - Math.min(L * 0.995, Math.max(0.12, pin.y - floorY)),
        pin.z
    );
    hangTip.copy(pushPointClear(hangTip, 0.03, new Set(), deps));
    if (hangTip.y > pin.y - 0.05) {
        hangTip.set(pin.x, pin.y - Math.min(L * 0.9, 0.35), pin.z);
    }
    const end = tip.clone().lerp(hangTip, settle * 0.92);
    if (end.y > pin.y - 0.02) end.y = pin.y - 0.06;
    const rel = end.clone().sub(pin);
    const dist = rel.length();
    if (dist > L && dist > 1e-6) end.copy(pin).addScaledVector(rel.multiplyScalar(1 / dist), L);

    const pts = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const swing = (1 - settle) * 0.18;
        const bow = Math.sin(Math.PI * t) * swing;
        const p = pin.clone().lerp(end, t);
        const latx = end.x - pin.x;
        const latz = end.z - pin.z;
        const latLen = Math.hypot(latx, latz);
        if (latLen > 1e-5 && swing > 0.01) {
            p.x += (-latz / latLen) * bow * latLen;
            p.z += (latx / latLen) * bow * latLen;
        }
        if (i > 0 && p.y > pts[i - 1].y - 0.001) {
            p.y = pts[i - 1].y - Math.max(0.004, (pin.y - end.y) / n);
        }
        pts.push(p);
    }
    pts[0].copy(pin);
    pts[pts.length - 1].copy(end);
    if (pts.length >= 2) {
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        if (last.y >= prev.y) last.y = prev.y - 0.02;
        if (settle > 0.35) {
            const startIdx = Math.floor(pts.length * 0.55);
            for (let i = startIdx; i < pts.length; i++) {
                const t = (i - startIdx) / Math.max(1, pts.length - 1 - startIdx);
                const y = THREE.MathUtils.lerp(pts[startIdx].y, end.y, t);
                pts[i].x = THREE.MathUtils.lerp(pts[i].x, end.x, settle);
                pts[i].z = THREE.MathUtils.lerp(pts[i].z, end.z, settle);
                pts[i].y = Math.min(pts[i].y, y);
            }
            pts[pts.length - 1].copy(end);
        }
    }
    return pts;
}

// True hanging-cable (catenary) curve for a rope of exact length ropeLen between A and B.
export function trueCatenaryPoints(THREE, A, B, ropeLen, N) {
    const dx = B.x - A.x, dz = B.z - A.z;
    const h = Math.hypot(dx, dz);
    const v = B.y - A.y;
    if (h < 0.03 || !(ropeLen > Math.abs(v) + 1e-4)) return null;
    const r = Math.sqrt(Math.max(0, ropeLen * ropeLen - v * v)) / h;
    if (!(r > 1.000001)) return null;
    let lo = 1e-6, hi = 1;
    while (Math.sinh(hi) / hi < r && hi < 600) hi *= 2;
    for (let k = 0; k < 60; k++) {
        const mid = 0.5 * (lo + hi);
        if (Math.sinh(mid) / mid < r) lo = mid; else hi = mid;
    }
    const u = 0.5 * (lo + hi);
    const a = h / (2 * u);
    if (!isFinite(a) || a <= 0) return null;
    const x0 = h / 2 - a * Math.atanh(THREE.MathUtils.clamp(v / ropeLen, -0.999999, 0.999999));
    const yAt = x => a * (Math.cosh((x - x0) / a) - Math.cosh(x0 / a));
    const yEnd = yAt(h);
    const ux = dx / h, uz = dz / h;
    const pts = [];
    for (let i = 0; i <= N; i++) {
        const x = h * i / N;
        const y = yAt(x) + (v - yEnd) * (x / h);
        pts.push(new THREE.Vector3(A.x + ux * x, A.y + y, A.z + uz * x));
    }
    pts[0].copy(A);
    pts[N].copy(B);
    return pts;
}

export function catenaryPoints(A, B, ropeLen, segCount, deps) {
    const { THREE, phy } = deps;
    const straight = A.distanceTo(B);
    const N = segCount || 20;
    if (!(ropeLen > straight + 0.004)) return null;
    const trueCat = trueCatenaryPoints(THREE, A, B, ropeLen, N);
    if (trueCat) return trueCat;

    const dx = B.x - A.x, dz = B.z - A.z;
    const h = Math.hypot(dx, dz);
    const spreadDir = new THREE.Vector3();
    if (h > 1e-4) {
        spreadDir.set(dx / h, 0, dz / h);
    } else {
        const mid = A.clone().add(B).multiplyScalar(0.5).sub(phy.cargoPos || new THREE.Vector3());
        mid.y = 0;
        if (mid.lengthSq() > 1e-4) spreadDir.copy(mid.normalize());
        else spreadDir.set(1, 0, 0);
    }
    const spreadAmp = h < 0.06 ? Math.min(0.035, 0.5 * (0.06 - h) + 0.015) : 0;

    const dyBias = THREE.MathUtils.clamp((A.y - B.y) / Math.max(0.5, ropeLen), -0.35, 0.35);
    const buildSag = sag => {
        const pts = [A.clone()];
        for (let i = 1; i < N; i++) {
            const t = i / N;
            const s = Math.sin(t * Math.PI) * (1 + 0.22 * dyBias * (t - 0.5));
            const p = new THREE.Vector3().lerpVectors(A, B, t);
            p.y -= sag * s;
            if (spreadAmp > 0) p.addScaledVector(spreadDir, spreadAmp * Math.sin(t * Math.PI));
            pts.push(p);
        }
        pts.push(B.clone());
        return pts;
    };
    let lo = 0;
    let hi = Math.max(ropeLen - straight, ropeLen * 0.85);
    for (let k = 0; k < 14; k++) {
        const mid = 0.5 * (lo + hi);
        if (polylineLength(buildSag(mid)) < ropeLen) lo = mid;
        else hi = mid;
    }
    return buildSag(0.5 * (lo + hi));
}

export function tensionQuaternion(THREE, fromWorld, toWorld) {
    const yAxis = toWorld.clone().sub(fromWorld);
    if (yAxis.lengthSq() < 1e-8) yAxis.set(0, 1, 0);
    else yAxis.normalize();
    const down = new THREE.Vector3(0, -1, 0);
    const normal = new THREE.Vector3().crossVectors(yAxis, down);
    if (normal.lengthSq() < 1e-6) {
        const fallback = Math.abs(yAxis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
        normal.crossVectors(yAxis, fallback);
    }
    normal.normalize();
    const xAxis = new THREE.Vector3().crossVectors(yAxis, normal).normalize();
    const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
}

export function pathLeaveArrive(THREE, from, to) {
    const leave = new THREE.Vector3().subVectors(to, from);
    const arrive = new THREE.Vector3().subVectors(from, to);
    if (leave.lengthSq() < 1e-8) leave.set(0, 1, 0);
    if (arrive.lengthSq() < 1e-8) arrive.set(0, 1, 0);
    return { leave: leave.normalize(), arrive: arrive.normalize(), pts: null };
}

export function restRopeOnCargo(pts, deps) {
    if (!pts || pts.length < 3) return pts;
    for (let i = 1; i < pts.length - 1; i++) {
        pts[i] = pushOutOfCargoShellWorld(pts[i], 0.026, undefined, deps);
    }
    return pts;
}

/** Chaikin corner-cutting — softens long gãy-đốt polylines into fluid bends. */
export function smoothSlingPolyline(pts, passes) {
    if (!pts || pts.length < 3) return pts || [];
    let cur = pts.map(p => p.clone());
    const nPass = Math.max(1, Math.min(3, passes | 0));
    for (let pass = 0; pass < nPass; pass++) {
        const next = [cur[0].clone()];
        for (let i = 0; i < cur.length - 1; i++) {
            const a = cur[i];
            const b = cur[i + 1];
            next.push(a.clone().lerp(b, 0.25));
            next.push(a.clone().lerp(b, 0.75));
        }
        next.push(cur[cur.length - 1].clone());
        next[0].copy(pts[0]);
        next[next.length - 1].copy(pts[pts.length - 1]);
        cur = next;
    }
    return cur;
}

export function resampleSlingPath(THREE, pts, segments) {
    const count = Math.max(1, segments);
    if (!pts || pts.length < 2) return pts || [];
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = acc[acc.length - 1];
    const out = [pts[0].clone()];
    if (total < 1e-5) {
        for (let s = 1; s <= count; s++) out.push(pts[pts.length - 1].clone());
        return out;
    }
    let k = 1;
    for (let s = 1; s < count; s++) {
        const d = total * (s / count);
        while (k < acc.length - 1 && acc[k] < d) k++;
        const span = Math.max(1e-6, acc[k] - acc[k - 1]);
        const t = THREE.MathUtils.clamp((d - acc[k - 1]) / span, 0, 1);
        out.push(pts[k - 1].clone().lerp(pts[k], t));
    }
    out.push(pts[pts.length - 1].clone());
    return out;
}
