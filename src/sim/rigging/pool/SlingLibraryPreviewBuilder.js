// @purpose: Dựng mô hình xem trước 3D độc lập cho thư viện dây cẩu (cáp thép, xích, cáp bẹ, cáp tròn, grommet, tagline, bridle)
import { createOvalMasterLink } from './ForgedHookAndCheeks.js';
import { chainTopAssemblyLength } from './HardwareOffsetsAndShackles.js';
import { buildHardwareMesh } from './HardwareHooksAndClamps.js';
import {
    createHelicalWireStrandGeometry,
    createChainEndHardwareGroup,
    createRoundSlingTagGroup,
    createGrommetSeizingEyeGroup,
    createSlingEyeTerminationGroup,
    createWebEyeSleeveGroup
} from './SlingStrandAndEndHardware.js';

export function buildSlingLibraryPreviewMesh(presetId, deps) {
    const { THREE, MATS, CHAIN_NOMINAL_PITCH, createOvalChainLinkGroup } = deps;
    const g = new THREE.Group();
    g.name = presetId || 'Sling_Assembly';
    if (presetId === 'sling_wire_rope' || presetId === 'preset_modulift_iso') {
        g.name = 'Wire_Rope_Sling';
        const topEye = createSlingEyeTerminationGroup(deps);
        topEye.position.set(0, 1.35, 0);
        topEye.rotation.z = Math.PI;
        const botEye = createSlingEyeTerminationGroup(deps);
        botEye.position.set(0, -1.35, 0);
        const rope = new THREE.Mesh(createHelicalWireStrandGeometry(THREE, 0.022, 2.32, 18, 12), MATS.wireRope);
        const shTop = buildHardwareMesh('bow_shackle', deps);
        shTop.position.set(0, 1.49, 0);
        shTop.rotation.z = Math.PI;
        const shBot = buildHardwareMesh('bow_shackle', deps);
        shBot.position.set(0, -1.49, 0);
        g.add(topEye, botEye, rope, shTop, shBot);
        return g;
    }
    if (presetId === 'sling_chain') {
        g.name = 'Chain_Sling';
        const topAssembly = createChainEndHardwareGroup(true, deps);
        topAssembly.position.set(0, 1.38, 0);
        topAssembly.rotation.z = Math.PI;
        g.add(topAssembly);
        const topFar = 1.38 - chainTopAssemblyLength(1);
        const prevScale = 1.1;
        const prevPitch = CHAIN_NOMINAL_PITCH * prevScale;
        const prevCount = 32;
        for (let i = 0; i < prevCount; i++) {
            const lk = createOvalChainLinkGroup();
            lk.position.set(0, topFar - (i + 0.5) * prevPitch, 0);
            if (i % 2) lk.rotation.y = Math.PI / 2;
            lk.scale.set(prevScale, prevScale, prevScale);
            g.add(lk);
        }
        const botHook = createChainEndHardwareGroup(false, deps);
        botHook.position.set(0, topFar - prevCount * prevPitch, 0);
        g.add(botHook);
        return g;
    }
    if (presetId === 'sling_web') {
        g.name = 'Synthetic_Web_Sling';
        const webMat = (typeof window !== 'undefined' && window.getDynamicSlingMaterial)
            ? window.getDynamicSlingMaterial('web', 2.0)
            : MATS.webGreen;
        const flatBand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.30, 0.02), webMat);
        const eyeA = createWebEyeSleeveGroup(deps);
        eyeA.position.set(0, 1.25, 0);
        eyeA.rotation.z = Math.PI;
        const eyeB = createWebEyeSleeveGroup(deps);
        eyeB.position.set(0, -1.25, 0);
        eyeA.traverse(m => { if (m.isMesh && (m.name === 'Web_Eye_Loop' || m.name === 'Web_Cuff')) m.material = webMat; });
        eyeB.traverse(m => { if (m.isMesh && (m.name === 'Web_Eye_Loop' || m.name === 'Web_Cuff')) m.material = webMat; });
        g.add(flatBand, eyeA, eyeB);
        return g;
    }
    if (presetId === 'sling_round') {
        g.name = 'Round_Sling';
        const roundMat = (typeof window !== 'undefined' && window.getDynamicSlingMaterial)
            ? window.getDynamicSlingMaterial('round_sling', 4.0)
            : (MATS.webGreen || MATS.wireRope);
        const roundLoop = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.046, 18, 48), roundMat);
        roundLoop.scale.set(0.42, 1.45, 1.0);
        const tagGroup = createRoundSlingTagGroup(THREE);
        tagGroup.position.set(0.35, 0, 0);
        g.add(roundLoop, tagGroup);
        return g;
    }
    if (presetId === 'sling_grommet') {
        g.name = 'Grommet_Sling';
        const grommetLoop = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.044, 18, 52), MATS.wireRope);
        grommetLoop.scale.set(0.45, 1.45, 1.0);
        const topSeize = createGrommetSeizingEyeGroup(deps);
        topSeize.position.set(0, 1.35, 0);
        topSeize.rotation.z = Math.PI;
        const botSeize = createGrommetSeizingEyeGroup(deps);
        botSeize.position.set(0, -1.35, 0);
        g.add(grommetLoop, topSeize, botSeize);
        return g;
    }
    if (presetId === 'sling_tagline') {
        g.name = 'Tagline';
        const sh = buildHardwareMesh('bow_shackle', deps);
        sh.position.set(-1.1, 0.9, 0);
        const tagCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.1, 0.85, 0),
            new THREE.Vector3(-0.4, 0.25, 0.15),
            new THREE.Vector3( 0.4, -0.35, -0.10),
            new THREE.Vector3( 1.2, -0.95, 0)
        ]);
        const rope = new THREE.Mesh(
            new THREE.TubeGeometry(tagCurve, 36, 0.018, 12, false),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72, metalness: 0.05 })
        );
        const coil = new THREE.Mesh(
            new THREE.TorusGeometry(0.22, 0.032, 12, 28),
            new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72, metalness: 0.05 })
        );
        coil.rotation.x = Math.PI / 2;
        coil.position.set(1.25, -0.98, 0);
        g.add(sh, rope, coil);
        return g;
    }
    g.name = 'Bridle_Sling';
    const ml = createOvalMasterLink(0.32, 0.18, 0.026, deps);
    ml.position.set(0, 1.35, 0);
    g.add(ml);
    const corners = [[0.9, -1.1, 0.6], [-0.9, -1.1, 0.6], [-0.9, -1.1, -0.6], [0.9, -1.1, -0.6]];
    corners.forEach(([cx, cy, cz]) => {
        const pTop = new THREE.Vector3(0, 1.22, 0);
        const pBot = new THREE.Vector3(cx, cy, cz);
        const dir = pBot.clone().sub(pTop);
        const len = dir.length();
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 12), MATS.wireRope);
        leg.position.copy(pTop).lerp(pBot, 0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        const sh = buildHardwareMesh('bow_shackle', deps);
        sh.position.copy(pBot);
        g.add(leg, sh);
    });
    return g;
}
