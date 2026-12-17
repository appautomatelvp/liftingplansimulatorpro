// @purpose: Raycast chọn thiết bị 3D (pickGearHit) và tìm thiết bị lân cận theo toàn chiều dài cáp/khối (pickGearNearPointer)
import { worldToScreenPx } from './GearMeshAndPosResolver.js';
import { pickBestGearAtScreenPoint } from './GearFullSpanHitHelper.js';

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
    const sx = clientX != null ? clientX : rt.ctrlPickPointer.x;
    const sy = clientY != null ? clientY : rt.ctrlPickPointer.y;
    const R = radiusPx != null ? radiusPx : 44;
    return pickBestGearAtScreenPoint(sx, sy, R, deps, (opts) => pickGearHit(opts, deps));
}
