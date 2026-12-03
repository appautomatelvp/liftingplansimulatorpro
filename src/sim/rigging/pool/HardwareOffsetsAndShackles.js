// @purpose: Tính khoảng offset hình học các loại khóa nối/ma ní/mắt cáp và dựng 3D ma ní móng ngựa (Bow) & ma ní chữ D (Dee)

export function hardwareCrownOffset(type, scale) {
    const s = scale == null ? 1.0 : scale;
    if (type === 'wide_shackle') return 0.174 * s;
    if (type === 'd_shackle') return 0.136 * s;
    if (type === 'plate_clamp' || type === 'lifting_clamp') return 0.148 * s;
    if (type === 'hook' || type === 'clevis_hook') return 0.140 * s;
    if (type === 'eye_hook') return 0.155 * s;
    if (type === 'swivel_hook') return 0.178 * s;
    if (type === 'master_link') return 0.195 * s;
    if (type === 'turnbuckle') return 0.245 * s;
    if (type === 'wire_rope_clip') return 0.135 * s;
    if (type === 'eye_bolt') return 0.118 * s;
    if (type === 'thimble') return 0.110 * s;
    if (type === 'ferrule') return 0.150 * s;
    if (type === 'load_cell') return 0.220 * s;
    return 0.142 * s;
}

export function hardwareTubeRadius(type, scale) {
    const s = scale == null ? 1.0 : scale;
    if (type === 'wide_shackle') return 0.020 * s;
    if (type === 'd_shackle') return 0.018 * s;
    if (type === 'master_link') return 0.020 * s;
    if (type === 'hook' || type === 'clevis_hook' || type === 'eye_hook' || type === 'swivel_hook') return 0.016 * s;
    return 0.0185 * s;
}

export function wireEyeFerruleExit(scale) {
    const s = scale == null ? 1.0 : scale;
    return 0.218 * s;
}

export function masterLinkHookBearingInset(scale) {
    const s = scale == null ? 1.0 : scale;
    return wireEyeFerruleExit(s);
}

export function chainEndLinkTubeRadius(scale) {
    const s = scale == null ? 1.0 : scale;
    return 0.014 * s;
}

export function chainTopAssemblyLength(scale) {
    const s = scale == null ? 1.0 : scale;
    return 0.087 * s;
}

export function chainEndPathInset(scale, parentKind, state) {
    const s = scale == null ? 1.0 : scale;
    const childR = chainEndLinkTubeRadius(s);
    const parentR = (parentKind === 'hook' || parentKind === 'master_link')
        ? 0.022 * s
        : hardwareTubeRadius((state && state.hwType) || 'bow_shackle', s);
    return Math.max(0.02, chainTopAssemblyLength(s) - (parentR + childR));
}

export function slingEyeScaleFromMeta(meta, look, THREE) {
    const dia = Math.max(6, (meta && meta.diaMm) || (look === 'web' ? 50 : (look === 'chain' ? 16 : 20)));
    const diaScale = THREE.MathUtils.clamp(dia / (look === 'web' ? 50 : 18), 0.55, 2.6)
        * ((meta && meta.selected) ? 1.35 : 1);
    return THREE.MathUtils.clamp(diaScale, 0.72, 1.45);
}

export function buildShackleHardwareGroup(type, group, deps) {
    const { THREE, MATS } = deps;
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    if (type === 'bow_shackle' || type === 'wide_shackle' || type === 'crosby_shackle_glb') {
        group.name = type === 'wide_shackle' ? 'Wide_Body_Bow_Shackle' : 'Bow_Shackle';
        const wide = type === 'wide_shackle';
        const wScale = wide ? 1.32 : 1.0;
        const hCrown = wide ? 0.194 : 0.160;
        const barR = wide ? 0.020 : 0.0185;
        const jawX = 0.039;

        [-jawX, jawX].forEach(ex => {
            const eyeBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.030, 18), alloyMat);
            eyeBoss.rotation.z = Math.PI / 2;
            eyeBoss.position.set(ex, 0, 0);
            group.add(eyeBoss);
        });

        const bowCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-jawX, 0.004, 0),
            new THREE.Vector3(-0.052 * wScale, 0.046, 0),
            new THREE.Vector3(-0.074 * wScale, hCrown * 0.62, 0),
            new THREE.Vector3(-0.048 * wScale, hCrown * 0.90, 0),
            new THREE.Vector3( 0.000, hCrown, 0),
            new THREE.Vector3( 0.048 * wScale, hCrown * 0.90, 0),
            new THREE.Vector3( 0.074 * wScale, hCrown * 0.62, 0),
            new THREE.Vector3( 0.052 * wScale, 0.046, 0),
            new THREE.Vector3( jawX, 0.004, 0)
        ], false, 'centripetal', 0.45);
        const bowMesh = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 32, barR, 14, false), alloyMat);
        bowMesh.name = 'Shackle_Bow';

        const pinShank = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.142, 16), MATS.redMaster);
        pinShank.rotation.z = Math.PI / 2;
        pinShank.name = 'Safety_Bolt_Pin';

        const hexHead = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.020, 6), MATS.redMaster);
        hexHead.rotation.z = Math.PI / 2;
        hexHead.position.set(0.066, 0, 0);

        const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.018, 6), alloyMat);
        hexNut.rotation.z = Math.PI / 2;
        hexNut.position.set(-0.064, 0, 0);
        hexNut.name = 'Safety_Hex_Nut';

        const cotterPin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.048, 0.006), MATS.yellowHazard);
        cotterPin.position.set(-0.077, 0, 0);
        cotterPin.name = 'Safety_Cotter_Pin';

        group.add(bowMesh, pinShank, hexHead, hexNut, cotterPin);
        return true;
    }

    if (type === 'd_shackle') {
        group.name = 'D_Shackle';
        const jawX = 0.040;
        const barR = 0.018;
        [-jawX, jawX].forEach(ex => {
            const eyeBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.028, 18), alloyMat);
            eyeBoss.rotation.z = Math.PI / 2;
            eyeBoss.position.set(ex, 0, 0);
            group.add(eyeBoss);
        });

        const dCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-jawX, 0.004, 0),
            new THREE.Vector3(-jawX, 0.095, 0),
            new THREE.Vector3(-jawX * 0.72, 0.142, 0),
            new THREE.Vector3( 0.000, 0.154, 0),
            new THREE.Vector3( jawX * 0.72, 0.142, 0),
            new THREE.Vector3( jawX, 0.095, 0),
            new THREE.Vector3( jawX, 0.004, 0)
        ], false, 'centripetal', 0.35);
        const dBody = new THREE.Mesh(new THREE.TubeGeometry(dCurve, 28, barR, 14, false), alloyMat);
        dBody.name = 'Dee_Shackle_Body';

        const pinShank = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.142, 16), MATS.redMaster);
        pinShank.rotation.z = Math.PI / 2;
        const hexHead = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.020, 6), MATS.redMaster);
        hexHead.rotation.z = Math.PI / 2;
        hexHead.position.set(0.066, 0, 0);
        const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.018, 6), alloyMat);
        hexNut.rotation.z = Math.PI / 2;
        hexNut.position.set(-0.064, 0, 0);
        const cotterPin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.046, 0.006), MATS.yellowHazard);
        cotterPin.position.set(-0.077, 0, 0);

        group.add(dBody, pinShank, hexHead, hexNut, cotterPin);
        return true;
    }

    return false;
}
