// @purpose: Tính khoảng offset hình học các loại khóa nối/ma ní/mắt cáp và ủy quyền dựng 3D Ma ní thép rèn Bow/Omega & Dee sang ForgedShackleAndPadeyeBuilder
import { buildForgedShackleGroup } from '../../../graphics/rigging/ForgedShackleAndPadeyeBuilder.js';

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
    return buildForgedShackleGroup(type, group, deps);
}
