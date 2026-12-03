// @purpose: Raycast chọn thiết bị 3D (pickGearHit) và tìm thiết bị lân cận trong bán kính vòng tròn Ctrl (pickGearNearPointer)
import { worldToScreenPx } from './GearMeshAndPosResolver.js';

export function pickGearHit(opts, deps) {
    const {
        phy, raycaster, sling3DPool, spreaderRootGroup,
        cargoRootGroup, hwMeshes, hookAssemblyGroup
    } = deps;
    const withPoint = !!(opts && opts.withPoint);
    const objs = [];
    (sling3DPool || []).forEach(s => {
        if (!s.group || !s.group.visible) return;
        objs.push(s.group);
    });
    if (spreaderRootGroup && spreaderRootGroup.visible) objs.push(spreaderRootGroup);
    (phy.beamGroups || []).forEach(g => objs.push(g));
    if (cargoRootGroup) objs.push(cargoRootGroup);
    (hwMeshes || []).forEach(h => objs.push(h));
    if (hookAssemblyGroup) objs.push(hookAssemblyGroup);

    const prevLine = raycaster.params.Line && raycaster.params.Line.threshold;
    const prevPts = raycaster.params.Points && raycaster.params.Points.threshold;
    if (!raycaster.params.Line) raycaster.params.Line = {};
    if (!raycaster.params.Points) raycaster.params.Points = {};
    raycaster.params.Line.threshold = 0.22;
    raycaster.params.Points.threshold = 0.28;
    const hits = raycaster.intersectObjects(objs, true);
    if (prevLine != null) raycaster.params.Line.threshold = prevLine;
    if (prevPts != null) raycaster.params.Points.threshold = prevPts;
    if (!hits || !hits.length) return null;

    let bestHit = null;
    for (let h = 0; h < hits.length; h++) {
        const hit = hits[h];
        const o = hit.object;
        if (o.name === 'hoistRopeL' || o.name === 'hoistRopeR') continue;
        if (o.userData && o.userData.dragType) continue;
        let target = o;
        let gearData = null;
        while (target) {
            if (target.userData && target.userData.gearKind) {
                gearData = {
                    kind: target.userData.gearKind,
                    role: target.userData.gearRole || 'leg',
                    index: target.userData.gearIndex || 0,
                    memberId: target.userData.memberId || null
                };
                break;
            }
            target = target.parent;
        }
        if (!gearData) continue;

        const isPicker = !!(o.material && o.material.transparent && o.material.opacity === 0);
        if (!bestHit) {
            bestHit = { hit, gearData, isPicker };
        } else if (bestHit.isPicker && !isPicker && (hit.distance - bestHit.hit.distance < 0.25)) {
            bestHit = { hit, gearData, isPicker };
            break;
        } else if (!bestHit.isPicker) {
            break;
        }
    }
    if (!bestHit) return null;
    if (withPoint) {
        return {
            ...bestHit.gearData,
            point: bestHit.hit.point.clone()
        };
    }
    return bestHit.gearData;
}

export function screenDistToWorld(world, sx, sy, camera) {
    if (!world) return Infinity;
    const scr = worldToScreenPx(world, camera);
    if (scr.behind) return Infinity;
    return Math.hypot(scr.x - sx, scr.y - sy);
}

export function screenDistToBox3(box, sx, sy, camera, THREE) {
    if (!box || box.isEmpty()) return Infinity;
    const corners = [
        new THREE.Vector3(box.min.x, box.min.y, box.min.z),
        new THREE.Vector3(box.max.x, box.min.y, box.min.z),
        new THREE.Vector3(box.min.x, box.max.y, box.min.z),
        new THREE.Vector3(box.max.x, box.max.y, box.min.z),
        new THREE.Vector3(box.min.x, box.min.y, box.max.z),
        new THREE.Vector3(box.max.x, box.min.y, box.max.z),
        new THREE.Vector3(box.min.x, box.max.y, box.max.z),
        new THREE.Vector3(box.max.x, box.max.y, box.max.z)
    ];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let any = false;
    for (let i = 0; i < corners.length; i++) {
        const scr = worldToScreenPx(corners[i], camera);
        if (scr.behind) continue;
        any = true;
        minX = Math.min(minX, scr.x);
        maxX = Math.max(maxX, scr.x);
        minY = Math.min(minY, scr.y);
        maxY = Math.max(maxY, scr.y);
    }
    if (!any) return Infinity;
    const cx = THREE.MathUtils.clamp(sx, minX, maxX);
    const cy = THREE.MathUtils.clamp(sy, minY, maxY);
    return Math.hypot(sx - cx, sy - cy);
}

export function pickGearNearPointer(clientX, clientY, radiusPx, rt, deps) {
    const {
        THREE, phy, getCamera, sling3DPool, hookAssemblyGroup,
        hwMeshes, spreaderRootGroup, cargoRootGroup, pickSlingCutHit
    } = deps;
    const camera = getCamera();
    const R = radiusPx != null ? radiusPx : 44;
    const sx = clientX != null ? clientX : rt.ctrlPickPointer.x;
    const sy = clientY != null ? clientY : rt.ctrlPickPointer.y;

    const exact = pickGearHit(null, deps);
    if (exact) return exact;

    let best = null;
    const consider = (item, dist, bias) => {
        if (!(dist <= R)) return;
        const score = dist + (bias || 0);
        if (!best || score < best.score) best = { item, score };
    };

    const slingHit = (typeof pickSlingCutHit === 'function') ? pickSlingCutHit(R) : null;
    if (slingHit) {
        consider({ kind: 'sling', role: slingHit.role, index: slingHit.index }, slingHit.dPx || 0, 0);
    }
    (sling3DPool || []).forEach(s => {
        if (!s || !s.group || !s.group.visible || !s.drawMeta) return;
        const item = {
            kind: 'sling',
            role: s.drawMeta.role || 'leg',
            index: s.drawMeta.index || 0
        };
        if (s.lastMid) consider(item, screenDistToWorld(s.lastMid, sx, sy, camera), 2);
        if (s.pathPoints && s.pathPoints.length) {
            const a = s.pathPoints[0];
            const b = s.pathPoints[s.pathPoints.length - 1];
            consider(item, screenDistToWorld(a, sx, sy, camera), 4);
            consider(item, screenDistToWorld(b, sx, sy, camera), 4);
        }
    });

    if (phy.hookPos) {
        consider({ kind: 'hook', role: null, index: 0 }, screenDistToWorld(phy.hookPos, sx, sy, camera), 1);
    }
    if (hookAssemblyGroup) {
        const box = new THREE.Box3().setFromObject(hookAssemblyGroup);
        consider({ kind: 'hook', role: null, index: 0 }, screenDistToBox3(box, sx, sy, camera, THREE), 0);
    }

    (hwMeshes || []).forEach((h, i) => {
        if (!h) return;
        const p = new THREE.Vector3();
        h.getWorldPosition(p);
        consider({ kind: 'shackle', role: null, index: i }, screenDistToWorld(p, sx, sy, camera), 1);
        const box = new THREE.Box3().setFromObject(h);
        consider({ kind: 'shackle', role: null, index: i }, screenDistToBox3(box, sx, sy, camera, THREE), 0);
    });

    const beamRoots = [];
    if (spreaderRootGroup && spreaderRootGroup.visible) beamRoots.push(spreaderRootGroup);
    (phy.beamGroups || []).forEach(g => beamRoots.push(g));
    beamRoots.forEach(root => {
        root.traverse(o => {
            if (!o.isMesh || !o.geometry) return;
            const ud = o.userData || {};
            let item = null;
            if (ud.gearKind === 'member' || ud.memberBody) {
                item = { kind: 'member', role: null, index: 0, memberId: ud.memberId || 'spreader_main' };
            } else if (ud.gearKind === 'beam') {
                item = { kind: 'beam', role: null, index: 0 };
            }
            if (!item) return;
            const box = new THREE.Box3().setFromObject(o);
            consider(item, screenDistToBox3(box, sx, sy, camera, THREE), 3);
        });
        const box = new THREE.Box3().setFromObject(root);
        consider({ kind: 'beam', role: null, index: 0 }, screenDistToBox3(box, sx, sy, camera, THREE), 8);
    });

    if (cargoRootGroup) {
        const box = new THREE.Box3().setFromObject(cargoRootGroup);
        consider({ kind: 'cargo', role: null, index: 0 }, screenDistToBox3(box, sx, sy, camera, THREE), 6);
    }

    return best ? best.item : null;
}
