// @purpose: Dựng mô hình 3D các loại phụ kiện nâng hạ (móc mắt, móc xoay, master link, tăng đơ, cóc kẹp, bu-lông mắt, khuyên cáp, load cell, kẹp tôn, móc clevis)
import { createVariableTubeGeometry, createOvalMasterLink } from './ForgedHookAndCheeks.js';
import { buildShackleHardwareGroup } from './HardwareOffsetsAndShackles.js';

export function buildHardwareMesh(type, deps) {
    const {
        THREE, MATS, customHwMeshes,
        createInlineTurnbuckleGroup, createSlingEyeTerminationGroup
    } = deps;
    const group = new THREE.Group();
    const alloyMat = MATS.forgedAlloy || MATS.galvSteel;

    if (customHwMeshes && customHwMeshes[type]) {
        const clone = customHwMeshes[type].clone();
        clone.name = type;
        group.name = type;
        group.add(clone);
        return group;
    }

    if (!buildShackleHardwareGroup(type, group, deps)) {
        if (type === 'eye_hook') {
            group.name = 'Eye_Hook';
            const hookCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.046, 0.036, 0),
                new THREE.Vector3(-0.056, 0.012, 0),
                new THREE.Vector3(-0.032, -0.018, 0),
                new THREE.Vector3( 0.005, -0.022, 0),
                new THREE.Vector3( 0.042, 0.004, 0),
                new THREE.Vector3( 0.046, 0.058, 0),
                new THREE.Vector3( 0.012, 0.105, 0),
                new THREE.Vector3( 0.000, 0.125, 0)
            ], false, 'centripetal', 0.45);
            const jBody = new THREE.Mesh(createVariableTubeGeometry(THREE, hookCurve, 32, 14, u => THREE.MathUtils.lerp(0.010, 0.024, Math.sin(u * Math.PI * 0.85))), MATS.redMaster);
            const topEye = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.012, 12, 24), MATS.redMaster);
            topEye.position.set(0, 0.145, 0);
            const latch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.068, 0.016), alloyMat);
            latch.position.set(-0.020, 0.068, 0);
            latch.rotation.z = -0.52;
            group.add(jBody, topEye, latch);
        } else if (type === 'swivel_hook') {
            group.name = 'Swivel_Hook';
            const hookCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.046, 0.034, 0),
                new THREE.Vector3(-0.056, 0.010, 0),
                new THREE.Vector3(-0.030, -0.018, 0),
                new THREE.Vector3( 0.006, -0.020, 0),
                new THREE.Vector3( 0.042, 0.006, 0),
                new THREE.Vector3( 0.044, 0.055, 0),
                new THREE.Vector3( 0.004, 0.098, 0)
            ], false, 'centripetal', 0.45);
            const jBody = new THREE.Mesh(createVariableTubeGeometry(THREE, hookCurve, 30, 14, u => THREE.MathUtils.lerp(0.010, 0.024, Math.sin(u * Math.PI * 0.85))), MATS.redMaster);
            const swivelCup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.038, 18), alloyMat);
            swivelCup.position.set(0, 0.115, 0);
            const bailLoop = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 12, 24), MATS.redMaster);
            bailLoop.position.set(0, 0.155, 0);
            const latch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.064, 0.016), alloyMat);
            latch.position.set(-0.020, 0.062, 0);
            latch.rotation.z = -0.52;
            group.add(jBody, swivelCup, bailLoop, latch);
        } else if (type === 'master_link') {
            group.name = 'Master_Link';
            const link = createOvalMasterLink(0.225, 0.130, 0.020, deps);
            link.position.set(0, 0.098, 0);
            group.add(link);
        } else if (type === 'turnbuckle') {
            group.name = 'Turnbuckle';
            const tb = createInlineTurnbuckleGroup();
            tb.visible = true;
            tb.scale.setScalar(0.55);
            tb.position.set(0, 0.122, 0);
            const botPin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.095, 14), MATS.redMaster);
            botPin.rotation.z = Math.PI / 2;
            const topEye = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.010, 10, 20), alloyMat);
            topEye.position.set(0, 0.245, 0);
            group.add(tb, botPin, topEye);
        } else if (type === 'wire_rope_clip') {
            group.name = 'Wire_Rope_Clip_UBolt';
            const loop = createSlingEyeTerminationGroup();
            loop.position.set(0, 0, 0);
            [-0.022, 0.022].forEach(cy => {
                const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.026, 0.042), alloyMat);
                saddle.position.set(0, 0.110 + cy, 0.012);
                const uArc = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0065, 8, 16, Math.PI), MATS.redMaster);
                uArc.rotation.x = Math.PI / 2;
                uArc.position.set(0, 0.110 + cy, -0.014);
                [-0.018, 0.018].forEach(nx => {
                    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6), alloyMat);
                    nut.rotation.x = Math.PI / 2;
                    nut.position.set(nx, 0.110 + cy, 0.034);
                    group.add(nut);
                });
                group.add(saddle, uArc);
            });
            group.add(loop);
        } else if (type === 'eye_bolt') {
            group.name = 'Eye_Bolt';
            const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.026, 20), alloyMat);
            shoulder.position.y = 0.013;
            const threadedShank = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.085, 16), MATS.darkSteel);
            threadedShank.position.y = -0.038;
            const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.018, 14, 28), alloyMat);
            eyeRing.position.y = 0.074;
            group.add(shoulder, threadedShank, eyeRing);
        } else if (type === 'thimble') {
            group.name = 'Thimble';
            const thimbleCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.016, 0.118, 0),
                new THREE.Vector3(-0.044, 0.062, 0),
                new THREE.Vector3(-0.038, 0.016, 0),
                new THREE.Vector3( 0.000, 0.000, 0),
                new THREE.Vector3( 0.038, 0.016, 0),
                new THREE.Vector3( 0.044, 0.062, 0),
                new THREE.Vector3( 0.016, 0.118, 0)
            ], false, 'centripetal', 0.45);
            const thMesh = new THREE.Mesh(new THREE.TubeGeometry(thimbleCurve, 28, 0.016, 12, false), alloyMat);
            group.add(thMesh);
        } else if (type === 'ferrule') {
            group.name = 'Ferrule_Wire_Rope_Sleeve';
            const term = createSlingEyeTerminationGroup();
            term.scale.setScalar(1.15);
            group.add(term);
        } else if (type === 'load_cell') {
            group.name = 'Load_Cell_Dynamometer';
            const botClevis = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.10, 14), MATS.redMaster);
            botClevis.rotation.z = Math.PI / 2;
            const lowerLug = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.055, 0.036), alloyMat);
            lowerLug.position.y = 0.028;
            const cellBody = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.115, 0.052), MATS.yellowHazard);
            cellBody.position.y = 0.110;
            const lcdScreen = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.034, 0.008), MATS.darkSteel);
            lcdScreen.position.set(0, 0.122, 0.026);
            const topEye = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.012, 12, 22), alloyMat);
            topEye.position.y = 0.205;
            group.add(botClevis, lowerLug, cellBody, lcdScreen, topEye);
        } else if (type === 'plate_clamp' || type === 'lifting_clamp') {
            group.name = 'Lifting_Clamp_Plate_Clamp';
            const jawBody = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.085), MATS.yellowHazard);
            jawBody.position.y = 0.035;
            const camBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.10, 14), MATS.darkSteel);
            camBolt.rotation.x = Math.PI / 2;
            camBolt.position.y = 0.025;
            const lockLever = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.085, 10), MATS.redMaster);
            lockLever.position.set(0.068, 0.055, 0);
            lockLever.rotation.z = -0.45;
            const liftEye = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 12, 24), MATS.redMaster);
            liftEye.position.y = 0.115;
            group.add(jawBody, camBolt, lockLever, liftEye);
        } else {
            group.name = 'Clevis_Hook';
            const clevisEarL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.065, 0.042), MATS.redMaster);
            clevisEarL.position.set(-0.030, 0.018, 0);
            const clevisEarR = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.065, 0.042), MATS.redMaster);
            clevisEarR.position.set(0.030, 0.018, 0);
            const clevisPin = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.095, 14), alloyMat);
            clevisPin.rotation.z = Math.PI / 2;
            const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.015, 12, 22), MATS.redMaster);
            eyeRing.position.y = 0.110;
            const latch = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.065, 0.018), alloyMat);
            latch.position.set(0.028, 0.075, 0);
            latch.rotation.z = 0.35;
            group.add(clevisEarL, clevisEarR, clevisPin, eyeRing, latch);
        }
    }

    group.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return group;
}
