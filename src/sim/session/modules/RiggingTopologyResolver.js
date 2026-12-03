// @purpose: Giải sơ đồ phân nhánh cáp nâng hạ chuẩn ASME/DNV (Topology) và tính bảng kê số lượng vật tư bộ treo (BOM)
export function getRiggingTopology(state) {
    const type = state.beamType;
    const isNone = type === 'none';
    const isBasket = type === 'basket';
    const isFrame = type === 'frame' || type === 'container_spreader';
    const isCascade = type === 'cascaded' || type === 'modular_truss'
        || type === 'inline4' || type === 'inline8' || type === 'spatial8';
    const nLugs = (state.lugs && state.lugs.length) ? state.lugs.length : 4;

    const tier1 = [];
    const tier2 = [];
    const hangers = [];

    if (isNone) {
        for (let i = 0; i < nLugs; i++) {
            tier1.push({
                id: `L1-${i + 1}`, code: `L1-${i + 1}`, role: 'leg', index: i, tier: 1,
                titleVi: `Cáp chùm trực tiếp L1-${i + 1} (Móc ➔ Tai cẩu LP${i + 1})`,
                titleEn: `Direct Sling L1-${i + 1} (Hook ➔ Lug LP${i + 1})`,
                shortLabel: `L1-${i + 1}`, branch: `LP${i + 1}`
            });
        }
    } else {
        if (isBasket) {
            tier1.push({ id: 'L1-1', code: 'L1-1', role: 'upper', index: 0, tier: 1, titleVi: 'Cáp trên L1-1 (Móc ➔ Dầm Trước - Trái)', titleEn: 'Upper Sling L1-1 (Hook ➔ Front Beam Left)', shortLabel: 'L1-1', branch: 'Dầm Trước-Trái' });
            tier1.push({ id: 'L1-2', code: 'L1-2', role: 'upper', index: 3, tier: 1, titleVi: 'Cáp trên L1-2 (Móc ➔ Dầm Trước - Phải)', titleEn: 'Upper Sling L1-2 (Hook ➔ Front Beam Right)', shortLabel: 'L1-2', branch: 'Dầm Trước-Phải' });
            tier1.push({ id: 'L1-3', code: 'L1-3', role: 'upper', index: 1, tier: 1, titleVi: 'Cáp trên L1-3 (Móc ➔ Dầm Sau - Trái)', titleEn: 'Upper Sling L1-3 (Hook ➔ Rear Beam Left)', shortLabel: 'L1-3', branch: 'Dầm Sau-Trái' });
            tier1.push({ id: 'L1-4', code: 'L1-4', role: 'upper', index: 2, tier: 1, titleVi: 'Cáp trên L1-4 (Móc ➔ Dầm Sau - Phải)', titleEn: 'Upper Sling L1-4 (Hook ➔ Rear Beam Right)', shortLabel: 'L1-4', branch: 'Dầm Sau-Phải' });
        } else if (isFrame) {
            const cNames = ['Trước-Trái', 'Sau-Trái', 'Sau-Phải', 'Trước-Phải'];
            const cEn = ['Front-Left', 'Rear-Left', 'Rear-Right', 'Front-Right'];
            for (let i = 0; i < 4; i++) {
                tier1.push({
                    id: `L1-${i + 1}`, code: `L1-${i + 1}`, role: 'upper', index: i, tier: 1,
                    titleVi: `Cáp trên L1-${i + 1} (Móc ➔ Khung Góc ${cNames[i]})`,
                    titleEn: `Upper Sling L1-${i + 1} (Hook ➔ Frame Corner ${cEn[i]})`,
                    shortLabel: `L1-${i + 1}`, branch: `Góc ${i + 1}`
                });
            }
        } else {
            tier1.push({ id: 'L1-1', code: 'L1-1', role: 'upper', index: 1, tier: 1, titleVi: 'Cáp trên L1-1 (Móc ➔ Dầm Trái)', titleEn: 'Upper Sling L1-1 (Hook ➔ Beam Left)', shortLabel: 'L1-1', branch: 'Dầm Trái' });
            tier1.push({ id: 'L1-2', code: 'L1-2', role: 'upper', index: 0, tier: 1, titleVi: 'Cáp trên L1-2 (Móc ➔ Dầm Phải)', titleEn: 'Upper Sling L1-2 (Hook ➔ Beam Right)', shortLabel: 'L1-2', branch: 'Dầm Phải' });
        }

        if (isCascade) {
            if (type === 'cascaded' || type === 'modular_truss') {
                hangers.push({ id: 'H1', code: 'H1', role: 'hanger', index: 0, tier: 2, titleVi: 'H1 Dầm chính ➔ Dầm phụ + (đầu A)', titleEn: 'H1 Top ➔ Sub+ end A', shortLabel: 'H1', branch: 'Phụ+ A' });
                hangers.push({ id: 'H2', code: 'H2', role: 'hanger', index: 1, tier: 2, titleVi: 'H2 Dầm chính ➔ Dầm phụ + (đầu B)', titleEn: 'H2 Top ➔ Sub+ end B', shortLabel: 'H2', branch: 'Phụ+ B' });
                hangers.push({ id: 'H3', code: 'H3', role: 'hanger', index: 2, tier: 2, titleVi: 'H3 Dầm chính ➔ Dầm phụ − (đầu A)', titleEn: 'H3 Top ➔ Sub− end A', shortLabel: 'H3', branch: 'Phụ− A' });
                hangers.push({ id: 'H4', code: 'H4', role: 'hanger', index: 3, tier: 2, titleVi: 'H4 Dầm chính ➔ Dầm phụ − (đầu B)', titleEn: 'H4 Top ➔ Sub− end B', shortLabel: 'H4', branch: 'Phụ− B' });
            } else {
                hangers.push({ id: 'H1', code: 'H1', role: 'hanger', index: 0, tier: 2, titleVi: 'Cáp treo dầm H1 (Dầm Chính ➔ Dầm Phụ 1)', titleEn: 'Hanger H1 (Top Beam ➔ Sub-beam 1)', shortLabel: 'H1', branch: 'Dầm Phụ 1' });
                hangers.push({ id: 'H2', code: 'H2', role: 'hanger', index: 1, tier: 2, titleVi: 'Cáp treo dầm H2 (Dầm Chính ➔ Dầm Phụ 2)', titleEn: 'Hanger H2 (Top Beam ➔ Sub-beam 2)', shortLabel: 'H2', branch: 'Dầm Phụ 2' });
                if (type === 'spatial8' || type === 'inline8') {
                    hangers.push({ id: 'H3', code: 'H3', role: 'hanger', index: 2, tier: 2, titleVi: 'Cáp treo dầm H3', titleEn: 'Hanger H3', shortLabel: 'H3', branch: 'Dầm Phụ 3' });
                    hangers.push({ id: 'H4', code: 'H4', role: 'hanger', index: 3, tier: 2, titleVi: 'Cáp treo dầm H4', titleEn: 'Hanger H4', shortLabel: 'H4', branch: 'Dầm Phụ 4' });
                }
            }
        }

        for (let i = 0; i < nLugs; i++) {
            let parentBranch = '';
            let parentBranchEn = '';
            if (isBasket) {
                parentBranch = (i === 0 || i === 3) ? 'Nhánh Dầm Trước' : 'Nhánh Dầm Sau';
                parentBranchEn = (i === 0 || i === 3) ? 'Front Beam Branch' : 'Rear Beam Branch';
            } else if (isFrame) {
                parentBranch = `Khung Góc ${i + 1}`;
                parentBranchEn = `Frame Corner ${i + 1}`;
            } else {
                parentBranch = (i === 0 || i === 3) ? 'Đầu Dầm Trái' : 'Đầu Dầm Phải';
                parentBranchEn = (i === 0 || i === 3) ? 'Left Beam End' : 'Right Beam End';
            }
            tier2.push({
                id: `L2-${i + 1}`, code: `L2-${i + 1}`, role: 'leg', index: i, tier: 2,
                titleVi: `Cáp dưới L2-${i + 1} (${parentBranch} ➔ Tai cẩu LP${i + 1})`,
                titleEn: `Lower Leg L2-${i + 1} (${parentBranchEn} ➔ Lug LP${i + 1})`,
                shortLabel: `L2-${i + 1}`, branch: `LP${i + 1}`
            });
        }
    }

    return { tier1, tier2, hangers };
}

export function getRiggingBOM(state) {
    const type = state.beamType;
    const isNone = type === 'none';
    const isBasket = type === 'basket';
    const isFrame = type === 'frame' || type === 'container_spreader';
    const isCascade = type === 'cascaded' || type === 'modular_truss'
        || type === 'inline4' || type === 'inline8' || type === 'spatial8';
    const nLugs = (state.lugs && state.lugs.length) ? state.lugs.length : 4;

    const tier1Count = isNone ? nLugs : (isBasket || isFrame ? 4 : 2);
    const tier2Count = isNone ? 0 : nLugs;
    const hangerCount = !isCascade ? 0
        : (type === 'cascaded' || type === 'modular_truss' || type === 'spatial8' || type === 'inline8') ? 4
        : 2;
    const totalSlings = tier1Count + tier2Count + hangerCount;

    const topShackles = isNone ? nLugs : (isBasket || isFrame ? 4 : 2);
    const spreaderTopShackles = isNone ? 0 : (isCascade ? 4 : (isBasket || isFrame ? 4 : 2));
    const spreaderBottomShackles = isNone ? 0 : nLugs;
    const lugShackles = nLugs;
    const totalShackles = topShackles + spreaderTopShackles + spreaderBottomShackles + lugShackles;

    const beamCount = isNone ? 0 : (isBasket ? 2 : (isCascade ? 3 : 1));
    const beamDesc = isNone
        ? 'Không dùng dầm (Direct Bridle)'
        : (isBasket ? '2 Dầm ngáng đôi (Trước & Sau)' : (isCascade ? '3 Dầm ngáng (1 Chính + 2 Phụ)' : (isFrame ? '1 Khung ngáng 4 góc' : '1 Dầm ngáng Spreader')));
    const beamDescEn = isNone
        ? 'Direct Bridle (No Beam)'
        : (isBasket ? '2 Spreader Beams (Front & Rear)' : (isCascade ? '3 Cascaded Beams (1 Main + 2 Sub)' : (isFrame ? '1 Spreader Frame (4-point)' : '1 Spreader Beam')));

    const turnbuckleCount = (state.legDeltaL || []).filter(d => Math.abs(d) > 0.001).length;

    return {
        tier1Count, tier2Count, hangerCount, totalSlings,
        topShackles, spreaderTopShackles, spreaderBottomShackles, lugShackles, totalShackles,
        beamCount, beamDesc, beamDescEn, turnbuckleCount
    };
}
