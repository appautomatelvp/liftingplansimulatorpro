// @purpose: Dựng phụ kiện lắp ghép trên thân ngáng dầm (tai cẩu, mặt bích Modulift, vòng gân, điểm chọn, ma ní khớp)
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
    const { THREE, MATS, spreaderRootGroup, memberDiameter } = deps;
    const od = memberDiameter(memberId);
    // Collar sits on the pipe face (pipe ends ~0.30 m inboard of lug center)
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(od * 0.72, od * 0.72, 0.032, 24), MATS.darkSteel);
    flange.rotation.z = Math.PI / 2;
    flange.position.set(x - outward * 0.30, y, 0);
    flange.userData.gearKind = 'member';
    flange.userData.memberId = memberId;
    flange.userData.memberBody = true;
    flange.castShadow = true;
    spreaderRootGroup.add(flange);

    // Taper sleeve overlaps pipe OD -> drop-box (continuous steel, no floating end)
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(od * 0.42, od * 0.58, 0.32, 20), MATS.yellowHazard);
    taper.rotation.z = Math.PI / 2;
    taper.position.set(x - outward * 0.16, y, 0);
    tagMember(taper, memberId, deps);

    // End drop box head (widened for twin YZ lower ears spaced >= 1.6x bowOuterWidth = 320mm)
    const dropBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, twinLowerEars ? 0.42 : 0.14), MATS.yellowHazard);
    dropBox.position.set(x, y, 0);
    tagMember(dropBox, memberId, deps);

    // Top compression sling lug (XY plate, pin along Z -> swings toward hook along X)
    addLugPlate(x, y + 0.22, 0, memberId, false, deps);
    if (twinLowerEars) {
        // Twin lower lugs in YZ plane (boreAlongX=true, pin along X -> bows swing freely along ±Z, 0 figure-8 overlap)
        addLugPlate(x, y - 0.22, 0.16, memberId, true, deps);
        addLugPlate(x, y - 0.22, -0.16, memberId, true, deps);
    } else {
        addLugPlate(x, y - 0.22, 0, memberId, false, deps);
    }
}

export function dressTubularStrut(length, y, axis, memberId, originX = 0, originZ = 0, deps) {
    const { THREE, MATS, spreaderRootGroup, memberDiameter } = deps;
    const segments = Math.max(2, Math.round(length / 1.4));
    const od = memberDiameter(memberId);
    for (let i = 1; i < segments; i++) {
        const along = (-0.5 + i / segments) * length;
        const flangePair = new THREE.Mesh(new THREE.CylinderGeometry(od * 0.68, od * 0.68, 0.036, 20), MATS.darkSteel);
        if (axis === 'x') {
            flangePair.rotation.z = Math.PI / 2;
            flangePair.position.set(originX + along, y, originZ);
        } else {
            flangePair.rotation.x = Math.PI / 2;
            flangePair.position.set(originX, y, originZ + along);
        }
        flangePair.userData.gearKind = 'member';
        flangePair.userData.memberId = memberId;
        flangePair.userData.memberBody = true;
        spreaderRootGroup.add(flangePair);
    }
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
