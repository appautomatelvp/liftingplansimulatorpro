// @purpose: Dựng phụ kiện lắp ghép trên thân ngáng dầm (tai cẩu, mặt bích bu-lông + gân gusset Modular Spreader, thanh thả Drop-Link, điểm chọn, ma ní khớp)
import {
    dressBoltedFlangedModularStrut,
    buildBoltedModularEndAndDropLink
} from '../../../graphics/rigging/ModularBeamAndMarineCradleBuilder.js';
export function tagMember(mesh, id, deps) {
    const { THREE, MATS, state, spreaderRootGroup } = deps;
    const mat = MATS.yellowHazard.clone();
    const on = state.gear && state.gear.selection.some(s => s.kind === 'member' && s.memberId === id);
    if (on) {
        mat.emissive = new THREE.Color(0x0369a1);
        mat.emissiveIntensity = 0.7;
    }
    mesh.material = mat;
    mesh.castShadow = true;
    mesh.userData.gearKind = 'member';
    mesh.userData.memberId = id;
    mesh.userData.memberBody = true;
    spreaderRootGroup.add(mesh);
}

export function addLugPlate(x, y, z, memberId, boreAlongX, deps) {
    const { THREE, MATS, spreaderRootGroup, createBossRingGeometry } = deps;
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;
    const plate = new THREE.Mesh(
        boreAlongX ? new THREE.BoxGeometry(0.028, 0.16, 0.14) : new THREE.BoxGeometry(0.14, 0.16, 0.028),
        MATS.yellowHazard
    );
    plate.position.set(x, y * 0.72, z);
    tagMember(plate, memberId, deps);

    const boss = new THREE.Mesh(createBossRingGeometry(0.038, 0.020, 0.038), alloyMat);
    boss.position.set(x, y, z);
    if (boreAlongX) boss.rotation.y = Math.PI / 2;
    boss.userData.gearKind = 'member';
    boss.userData.memberId = memberId;
    boss.userData.memberBody = true;
    spreaderRootGroup.add(boss);
}

export function addModuliftEnd(x, y, memberId, outward, twinLowerEars, deps) {
    return buildBoltedModularEndAndDropLink(x, y, memberId, outward, twinLowerEars, { ...deps, addLugPlate, tagMember });
}

export function dressTubularStrut(length, y, axis, memberId, originX = 0, originZ = 0, deps) {
    return dressBoltedFlangedModularStrut(length, y, axis, memberId, originX, originZ, deps);
}

export function addPickMark(x, y, z, id, deps) {
    const { THREE, MATS, spreaderRootGroup } = deps;
    const mark = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8), MATS.lpHighlight.clone());
    mark.position.set(x, y, z);
    mark.userData.gearKind = 'member';
    mark.userData.memberId = id;
    spreaderRootGroup.add(mark);
}

export function addJointShackle(x, y, z, memberId, link, deps) {
    const { state, spreaderRootGroup, jointLinks, buildHardwareMesh } = deps;
    const hw = state.hwType || 'bow_shackle';
    const g = buildHardwareMesh(hw);
    g.position.set(x, y, z);
    g.userData.jointLink = link;
    const tag = (o) => {
        o.userData.gearKind = 'member';
        o.userData.memberId = memberId;
        o.userData.memberBody = true;
    };
    tag(g);
    g.traverse(tag);
    jointLinks.push(g);
    spreaderRootGroup.add(g);
}
