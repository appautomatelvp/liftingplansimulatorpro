// @purpose: Hiển thị bảng kê vật tư nâng hạ (BOM: móc cẩu, cáp, ma ní, dầm ngáng, tăng đơ) lên giao diện UI
import { getRiggingBOM } from './RiggingTopologyResolver.js';

export function updateRiggingBOMUI(deps) {
    const { state, isStsDirectAttach } = deps;
    const bom = getRiggingBOM(state);
    const isEn = state.lang === 'en';

    const elHookCount = document.getElementById('bom-hook-count');
    const elHookDesc = document.getElementById('bom-hook-desc');
    const elSlingCount = document.getElementById('bom-sling-count');
    const elSlingDesc = document.getElementById('bom-sling-desc');
    const elShackleCount = document.getElementById('bom-shackle-count');
    const elShackleDesc = document.getElementById('bom-shackle-desc');
    const elBeamCount = document.getElementById('bom-beam-count');
    const elBeamDesc = document.getElementById('bom-beam-desc');

    if (elHookCount) {
        if (state.beamType === 'container_spreader') {
            elHookCount.textContent = isEn
                ? `STS ${state.stsSizeFt || 40}ft Spreader`
                : `Ngáng STS ${state.stsSizeFt || 40}ft`;
        } else {
            const nHook = (state.hookCount || 1) >= 2 ? 2 : 1;
            elHookCount.textContent = isEn
                ? `${nHook} Hook${nHook > 1 ? 's' : ''} · 1 Link`
                : `${nHook} Móc · 1 Khuyên`;
        }
    }
    if (elHookDesc) {
        if (state.beamType === 'container_spreader') {
            const direct = (typeof isStsDirectAttach === 'function')
                ? isStsDirectAttach()
                : (state.stsAttachMode || 'direct') !== 'cable';
            elHookDesc.textContent = isEn
                ? (direct
                    ? 'Headblock + twistlock direct on container (no lower slings)'
                    : 'Headblock + underside shackles + cable/chain to cargo lugs')
                : (direct
                    ? 'Headblock + twistlock gắp trực tiếp nóc container (không cáp dưới)'
                    : 'Headblock + ma ní dưới ngáng + cáp/xích xuống tai kiện');
        } else {
            const nHook = (state.hookCount || 1) >= 2 ? 2 : 1;
            elHookDesc.textContent = isEn
                ? (nHook > 1
                    ? '2 Crane Hooks (tandem / dual crane) · Master Link Assembly'
                    : (bom.tier1Count > 2 ? '1 Crane Hook · 1 Master Link Quad Assembly' : '1 Crane Hook · 1 Oblong Master Link'))
                : (nHook > 1
                    ? '2 Móc · 2 cần cẩu làm hàng cùng lúc · Cụm vòng khuyên chính'
                    : (bom.tier1Count > 2 ? '1 Móc cẩu Liebherr · 1 Vòng khuyên chính (Quad/Sub-links)' : '1 Móc cẩu Liebherr · 1 Vòng khuyên chính Master Link'));
        }
    }

    if (elSlingCount) {
        elSlingCount.textContent = isEn ? `${bom.totalSlings} Slings` : `${bom.totalSlings} sợi cáp`;
    }
    if (elSlingDesc) {
        if (bom.tier2Count === 0) {
            elSlingDesc.textContent = isEn ? `Tier 1: ${bom.tier1Count} Direct Slings` : `Tầng 1: ${bom.tier1Count} sợi cáp chùm trực tiếp`;
        } else {
            const hTxt = bom.hangerCount ? (isEn ? ` · Hangers: ${bom.hangerCount}` : ` · Treo dầm: ${bom.hangerCount}`) : '';
            elSlingDesc.textContent = isEn
                ? `Tier 1: ${bom.tier1Count} · Tier 2: ${bom.tier2Count}${hTxt}`
                : `Tầng 1: ${bom.tier1Count} sợi · Tầng 2: ${bom.tier2Count} sợi${hTxt}`;
        }
    }

    if (elShackleCount) {
        elShackleCount.textContent = isEn ? `${bom.totalShackles} Shackles` : `${bom.totalShackles} ma ní`;
    }
    if (elShackleDesc) {
        if (bom.spreaderTopShackles + bom.spreaderBottomShackles === 0) {
            elShackleDesc.textContent = isEn
                ? `${bom.topShackles} Top · ${bom.lugShackles} Cargo Lugs`
                : `${bom.topShackles} Đỉnh · ${bom.lugShackles} Tai cẩu LP`;
        } else {
            const beamSh = bom.spreaderTopShackles + bom.spreaderBottomShackles;
            elShackleDesc.textContent = isEn
                ? `${bom.topShackles} Top · ${beamSh} Spreader · ${bom.lugShackles} Lugs`
                : `${bom.topShackles} Đỉnh · ${beamSh} Dầm ngáng · ${bom.lugShackles} Tai cẩu`;
        }
    }

    if (elBeamCount) {
        elBeamCount.textContent = isEn
            ? `${bom.beamCount} Beam · ${bom.turnbuckleCount} TB`
            : `${bom.beamCount} Dầm · ${bom.turnbuckleCount} T.Đơ`;
    }
    if (elBeamDesc) {
        elBeamDesc.textContent = isEn
            ? `${bom.beamDescEn} · ${bom.turnbuckleCount} Turnbuckles`
            : `${bom.beamDesc} · ${bom.turnbuckleCount} Tăng đơ cân CoG`;
    }
}
