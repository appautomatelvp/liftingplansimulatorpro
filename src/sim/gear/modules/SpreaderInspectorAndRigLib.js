// @purpose: Bảng chỉnh sửa thanh dầm ngáng (Spreader Inspector), thêm điểm bắt/cáp phụ và lưu/nạp bộ treo vào Thư viện người dùng
import { gearTitle, mainMemberId } from './GearCoreAndOverrides.js';

export function syncRigFitButton(state) {
    const btn = document.getElementById('btn-rig-fit');
    if (!btn) return;
    const auto = state.rigFit === 'auto';
    btn.textContent = auto ? 'Auto cáp' : 'Cố định';
    btn.classList.toggle('emerald', auto);
    btn.classList.toggle('text-amber-200', !auto);
}

export function addMemberPick(id, deps) {
    const {
        THREE, state, memberSpec, memberStore, preserveOtherCables,
        scheduleRebuildSpreaderVisuals, seedBeamsFromKinematic, renderGearFields
    } = deps;
    const spec = memberSpec(id);
    if (!spec) return;
    const rec = memberStore(id);
    if (!rec.picks) rec.picks = [];
    let off = 0;
    let guard = 0;
    while (rec.picks.some(p => Math.abs((p.off || 0) - off) < 0.18) && guard < 16) {
        off = (guard % 2 === 0 ? 1 : -1) * 0.28 * (Math.floor(guard / 2) + 1);
        guard++;
    }
    off = THREE.MathUtils.clamp(off, -spec.length / 2 + 0.1, spec.length / 2 - 0.1);
    rec.picks.push({ id: 'pk' + Date.now(), off: off });
    preserveOtherCables();
    scheduleRebuildSpreaderVisuals();
    if (state.poseLock) seedBeamsFromKinematic();
    renderGearFields();
    const status = document.getElementById('sim-status-text');
    if (status) status.textContent = `Đã thêm điểm bắt trên ${gearTitle(deps)}.`;
}

export function addMemberCable(id, deps) {
    const {
        state, memberSpec, memberStore, preserveOtherCables,
        scheduleRebuildSpreaderVisuals, seedBeamsFromKinematic, renderGearFields
    } = deps;
    const rec = memberStore(id);
    const picks = rec.picks || [];
    if (!picks.length) addMemberPick(id, deps);
    const pick = (memberStore(id).picks || []).slice(-1)[0];
    if (!pick) return;
    if (!state.gear.extraCables) state.gear.extraCables = [];
    if (state.gear.extraCables.length >= 8) {
        const status = document.getElementById('sim-status-text');
        if (status) status.textContent = 'Đã đủ 8 cáp thêm.';
        return;
    }
    const spec = memberSpec(id);
    state.gear.extraCables.push({
        id: 'ex' + Date.now(),
        memberId: id,
        pickId: pick.id,
        off: pick.off,
        to: spec && spec.axis === 'z' ? 'cargo' : 'hook',
        lug: state.gear.extraCables.length % Math.max(1, state.lugs.length),
        lengthM: null,
        swlT: 12,
        diaMm: 18,
        slingType: state.slingType || 'wire',
        broken: false
    });
    preserveOtherCables();
    scheduleRebuildSpreaderVisuals();
    if (state.poseLock) seedBeamsFromKinematic();
    renderGearFields();
    const status = document.getElementById('sim-status-text');
    if (status) status.textContent = 'Đã thêm một sợi cáp tại điểm bắt đang chọn.';
}

export function applyUserRig(snap, deps) {
    const { state, scheduleRebuildSpreaderVisuals, seedBeamsFromKinematic } = deps;
    state.beamType = snap.beamType || state.beamType;
    state.slingType = snap.slingType || state.slingType;
    state.hwType = snap.hwType || state.hwType;
    if (snap.slingLength) state.slingLength = snap.slingLength;
    state.rigFit = snap.rigFit === 'auto' ? 'auto' : 'fixed';
    state.gear.members = JSON.parse(JSON.stringify(snap.members || {}));
    state.gear.extraCables = JSON.parse(JSON.stringify(snap.extraCables || []));
    state.holdCableLength = false;
    state.heldCableL0 = null;
    if (state.rigFit !== 'auto') state.customBeamLengthMode = true;
    document.querySelectorAll('#beam-store .card-btn').forEach(c => c.classList.toggle('active', c.dataset.beam === snap.id));
    syncRigFitButton(state);
    scheduleRebuildSpreaderVisuals();
    if (state.poseLock) seedBeamsFromKinematic();
    const status = document.getElementById('sim-status-text');
    if (status) status.textContent = `Đã mở "${snap.name}" từ thư viện.`;
}

export function mountUserRigCard(snap, deps) {
    const container = document.getElementById('beam-store');
    if (!container || container.querySelector(`[data-beam="${snap.id}"]`)) return;
    const card = document.createElement('div');
    card.className = 'card-btn';
    card.dataset.beam = snap.id;
    const n = (snap.extraCables || []).length;
    card.innerHTML = `<div class="text-[11px] font-bold text-emerald-300 truncate">${snap.name}</div><div class="text-[9px] text-slate-400 truncate">${n} cáp thêm · ${snap.rigFit === 'auto' ? 'Auto' : 'Cố định'}</div>`;
    card.addEventListener('click', () => applyUserRig(snap, deps));
    container.appendChild(card);
}

export function saveCurrentRigToLibrary(deps) {
    const { state } = deps;
    const snap = {
        id: 'userrig' + Date.now(),
        name: 'Bộ treo ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        beamType: state.beamType,
        slingType: state.slingType,
        hwType: state.hwType,
        slingLength: state.slingLength,
        rigFit: state.rigFit,
        members: JSON.parse(JSON.stringify(state.gear.members || {})),
        extraCables: JSON.parse(JSON.stringify(state.gear.extraCables || []))
    };
    const key = 'lp-user-rigs';
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    list.unshift(snap);
    localStorage.setItem(key, JSON.stringify(list.slice(0, 24)));
    mountUserRigCard(snap, deps);
    const status = document.getElementById('sim-status-text');
    if (status) status.textContent = `Đã lưu "${snap.name}" vào thư viện phương án dầm.`;
}

export function restoreUserRigs(deps) {
    try {
        JSON.parse(localStorage.getItem('lp-user-rigs') || '[]').forEach(snap => mountUserRigCard(snap, deps));
    } catch (err) { /* thư viện trống */ }
}

export function appendSpreaderInspector(box, deps) {
    const {
        THREE, state, L, memberSpec, memberStore, memberDiameter,
        createSliderRow, preserveOtherCables, scheduleRebuildSpreaderVisuals,
        seedBeamsFromKinematic, renderGearFields
    } = deps;
    const sel = state.gear.selection[0];
    const id = sel && sel.memberId ? sel.memberId : mainMemberId(deps);
    const spec = id ? memberSpec(id) : null;
    if (!spec) return;
    const rec = memberStore(id);
    const addRow = (label, value, min, max, step, onChange) => {
        const row = createSliderRow({
            label, value, min, max, step,
            decimals: step < 1 ? 2 : 0,
            unit: label.includes('(mm)') ? ' mm' : (label.includes('(m)') ? ' m' : (label.includes('(t)') ? ' t' : '')),
            accent: label.includes('WLL') || label.includes('Tự trọng') ? 'amber' : 'sky',
            onInput: (v) => {
                preserveOtherCables();
                onChange(THREE.MathUtils.clamp(v, min, max));
                scheduleRebuildSpreaderVisuals();
                if (state.poseLock) seedBeamsFromKinematic();
            },
            onChange: (v) => {
                preserveOtherCables();
                onChange(THREE.MathUtils.clamp(v, min, max));
                scheduleRebuildSpreaderVisuals();
                if (state.poseLock) seedBeamsFromKinematic();
                renderGearFields();
            }
        });
        box.appendChild(row.wrap);
    };
    const spanMax = spec.axis === 'z' ? 6 : 14;
    const spanMin = spec.axis === 'z' ? 0.6 : 1;
    addRow('Chiều dài thanh đang chọn (m)', spec.length, spanMin, spanMax, 0.05, v => {
        state.customBeamLengthMode = true;
        rec.lengthM = v;
    });
    addRow('Đường kính thanh đang chọn (mm)', (rec.odMm != null ? rec.odMm : memberDiameter(id) * 1000), 80, 400, 5, v => { rec.odMm = v; });
    addRow('WLL thanh đang chọn (t)', rec.swlT != null ? rec.swlT : (state.gear.beam.swlT || 40), 1, 2000, 0.5, v => { rec.swlT = v; });
    addRow('Tự trọng thanh đang chọn (t)', rec.massT != null ? rec.massT : 0.3, 0.02, 20, 0.05, v => { rec.massT = v; });
    const picks = rec.picks || [];
    picks.forEach((p, i) => {
        addRow(`Điểm bắt thêm ${i + 1} (m)`, p.off || 0, -spanMax / 2, spanMax / 2, 0.05, v => {
            p.off = v;
            (state.gear.extraCables || []).forEach(ex => { if (ex.pickId === p.id) ex.off = v; });
        });
    });
    (state.gear.extraCables || []).forEach((ex, i) => {
        if (ex.memberId !== id) return;
        addRow(`Cáp thêm ${i + 1} · dài (m)`, ex.lengthM != null ? ex.lengthM : 1, 0.2, 40, 0.05, v => {
            ex.lengthM = v;
            ex.userSet = true;
        });
    });
    const addPickBtn = document.createElement('button');
    addPickBtn.type = 'button';
    addPickBtn.className = 'w-full text-[11px] font-bold rounded bg-sky-800 hover:bg-sky-700 px-2 py-1';
    addPickBtn.textContent = L('Add a pick on this bar', 'Thêm điểm bắt trên thanh này');
    addPickBtn.addEventListener('click', () => { addMemberPick(id, deps); });
    const addCableBtn = document.createElement('button');
    addCableBtn.type = 'button';
    addCableBtn.className = 'w-full text-[11px] font-bold rounded bg-amber-800 hover:bg-amber-700 px-2 py-1';
    addCableBtn.textContent = L('Add a rope on the latest pick', 'Thêm cáp vào điểm bắt mới nhất');
    addCableBtn.addEventListener('click', () => { addMemberCable(id, deps); });
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'w-full text-[11px] font-bold rounded bg-emerald-800 hover:bg-emerald-700 px-2 py-1';
    saveBtn.textContent = L('Save this rig to the library', 'Lưu bộ treo này vào thư viện');
    saveBtn.addEventListener('click', () => saveCurrentRigToLibrary(deps));
    box.appendChild(addPickBtn);
    box.appendChild(addCableBtn);
    box.appendChild(saveBtn);
}
