// @purpose: Giao diện mở rộng chọn đủ 6 dòng thiết bị QC/STS, thanh trượt Tandem Gap (120-1600mm), Xoay Móc Ramshorn 360°, Flippers & Twistlock trong /app/
import {
  STS_SUITE_FAMILIES, STS_SUITE_MODES, STS_SUITE_SPECS,
  normalizeStsFleet
} from '../../../core/sts/StsSuiteSpecs.js';
import {
  isFixedFrameQcEquipment,
  resolveDefaultQcSubRigMode,
  normalizeQcSubRigMode
} from '../../../core/sts/StsHookBeamRigSolver.js';
import { resolveCanonicalStsTwinState } from '../../../core/sts/StsTwinCargoSyncHelper.js';

export function syncStsSuiteControlsUi(stsPanel, state, isoTargets, deps, refreshUi) {
  if (!stsPanel || typeof document === 'undefined') return;
  const isEn = state.lang === 'en';
  const fleet = normalizeStsFleet(state.stsFleetFamily || (state.stsAttachMode === 'ohf' ? 'ohf' : 'twin_sts'));

  let wrap = document.getElementById('sts-fleet-cad-selector-wrap');
  if (!wrap) {
    wrap = document.createElement('div');
    wrap.id = 'sts-fleet-cad-selector-wrap';
    wrap.className = 'flex flex-col gap-1.5 pt-1.5 border-t border-slate-800/80';
    wrap.innerHTML = `
      <label for="sts-fleet-family-select" class="text-[10px] font-semibold uppercase tracking-wider text-amber-300/90">${
        isEn ? 'QC/STS Equipment Suite (6 ISO Families)' : 'Hệ Thiết Bị QC / STS (Đủ 6 Dòng ISO)'
      }</label>
      <select id="sts-fleet-family-select" class="w-full h-8 px-2 rounded bg-slate-950/90 border border-slate-700 text-[11px] text-slate-100 focus:border-amber-500 outline-none"></select>
      <label for="sts-fleet-cad-select" class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">${
        isEn ? 'ISO Telescopic Size (6 Modes)' : 'Cỡ Ống Lồng Chuẩn ISO (6 Cỡ)'
      }</label>
      <select id="sts-fleet-cad-select" class="w-full h-8 px-2 rounded bg-slate-950/90 border border-slate-700 text-[11px] text-slate-100 focus:border-amber-500 outline-none"></select>
      <div id="sts-tandem-gap-wrap" class="hidden flex-col gap-1">
        <div class="flex justify-between text-[10px] text-slate-300"><span>Tandem Gap (2×40 / 4×20)</span><b id="v-sts-tandem-gap" class="text-amber-300">400 mm</b></div>
        <input id="inp-sts-tandem-gap" type="range" min="120" max="1600" step="20" value="400" class="w-full accent-amber-500" />
      </div>
      <div id="sts-sub-rig-wrap" class="hidden flex-col gap-1">
        <label for="sts-sub-rig-select" class="text-[10px] font-semibold uppercase tracking-wider text-amber-300/90">${
          isEn ? 'Sub-Rigging Mode (Below Hook/Headblock)' : 'Kiểu Đấu Cáp Dưới Móc / Đầu Trâu'
        }</label>
        <select id="sts-sub-rig-select" class="w-full h-8 px-2 rounded bg-slate-950/90 border border-slate-700 text-[11px] text-slate-100 focus:border-amber-500 outline-none">
          <option value="ramshorn_4leg">${isEn ? 'Ramshorn 4-Leg Direct Slings' : '4 Nhánh Trực Tiếp Móc Đầu Trâu'}</option>
          <option value="ramshorn_spreader">${isEn ? 'Ramshorn + Modular Spreader Beam (40ft Safe)' : 'Đầu Trâu + Dầm Ngáng Modular (An Toàn 40ft)'}</option>
          <option value="ramshorn_basket">${isEn ? 'Ramshorn + Twin Basket Cradle Bars' : 'Đầu Trâu + Khung Đỡ Đôi Basket'}</option>
          <option value="aux_4lug">${isEn ? '4 Auxiliary Corner Pad-Eyes' : '4 Tai Cẩu Phụ Trên Khung'}</option>
        </select>
      </div>
      <div id="sts-ramshorn-swivel-wrap" class="hidden flex-col gap-1">
        <div class="flex justify-between text-[10px] text-slate-300"><span>${isEn ? 'Ramshorn Hook Swivel' : 'Xoay Móc Đôi Ramshorn'}</span><b id="v-sts-ramshorn-swivel" class="text-amber-300">0°</b></div>
        <input id="inp-sts-ramshorn-swivel" type="range" min="0" max="360" step="5" value="0" class="w-full accent-amber-500" />
        <div class="grid grid-cols-4 gap-1">
          <button type="button" data-ramshorn-preset="0" class="h-6 rounded border border-slate-700 bg-slate-950 text-[10px] font-semibold text-slate-200">0°</button>
          <button type="button" data-ramshorn-preset="45" class="h-6 rounded border border-slate-700 bg-slate-950 text-[10px] font-semibold text-slate-200">45°</button>
          <button type="button" data-ramshorn-preset="90" class="h-6 rounded border border-slate-700 bg-slate-950 text-[10px] font-semibold text-slate-200">90°</button>
          <button type="button" data-ramshorn-preset="180" class="h-6 rounded border border-slate-700 bg-slate-950 text-[10px] font-semibold text-slate-200">180°</button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button type="button" id="btn-sts-flippers-toggle" data-smart-toggle="flippers" data-state="stowed" class="h-8 px-2 rounded border border-slate-700 bg-slate-950/90 text-[10px] font-bold text-slate-200"></button>
        <button type="button" id="btn-sts-locks-toggle" data-smart-toggle="twistlock" data-state="locked" class="h-8 px-2 rounded border border-slate-700 bg-slate-950/90 text-[10px] font-bold text-slate-200"></button>
      </div>`;

    const famSel = wrap.querySelector('#sts-fleet-family-select');
    STS_SUITE_FAMILIES.forEach((fid) => {
      const sp = STS_SUITE_SPECS[fid];
      const opt = document.createElement('option');
      opt.value = fid;
      opt.textContent = `${isEn ? sp.nameEn : sp.nameVi} · ${sp.tareT}t`;
      famSel.appendChild(opt);
    });

    const modeSel = wrap.querySelector('#sts-fleet-cad-select');
    Object.values(STS_SUITE_MODES).forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.code;
      opt.textContent = isEn ? m.labelEn : m.labelVi;
      modeSel.appendChild(opt);
    });

    const applyUpdate = () => {
      const prevFixed = isFixedFrameQcEquipment(state.stsFleetFamily);
      const nextFleet = normalizeStsFleet(famSel.value);
      const nextFixed = isFixedFrameQcEquipment(nextFleet);
      const nextMode = String(modeSel.value || '');
      const sync = resolveCanonicalStsTwinState({
        fleetRaw: nextFleet, modeRaw: nextMode, stsTwinLift: nextMode.startsWith('2x20ft'),
        transportMode: state.transportMode, stsTwinGapM: state.stsTwinGapM, stsTandemGapM: state.stsTandemGapM
      });
      const t = sync.targets;
      const twinChanged = Boolean(state.stsTwinLift) !== t.isTwin;
      state.stsFleetFamily = nextFleet;
      state.stsIsoMode = t.effMode;
      state.stsSizeFt = t.sizeFt;
      state.stsTwinLift = t.isTwin;
      if (nextFleet === 'ohf') state.stsAttachMode = 'ohf';
      else if (nextFixed) {
        state.stsAttachMode = 'cable';
        if ((deps.phy?.groundClearance || 0) < 0.05) state.poseLock = true;
        state.stsSubRigMode = resolveDefaultQcSubRigMode({
          fleet: nextFleet, cargoLengthM: state.L, cargoWeightT: state.weight,
          isContainer: (state.cargoCategory || state.cargoType || 'container') !== 'project_cargo'
        });
      } else if (state.stsAttachMode === 'ohf') state.stsAttachMode = 'direct';

      state.stsFleetTareT = t.tareT;
      state.stsFleetSwlT = t.swlT;
      if (state.gear?.beam) {
        state.gear.beam.lengthM = +(t.xOuter * 2).toFixed(4);
        state.gear.beam.widthM = nextFixed ? t.extWidthM : 2.259;
        state.gear.beam.weightT = t.tareT;
        state.gear.beam.swlT = t.swlT;
      }
      if (state.beamType === 'container_spreader' && (!nextFixed && (twinChanged || t.isTwin || state.stsSizeLinked !== false) || nextFixed || prevFixed)) {
        if (!nextFixed && (twinChanged || t.isTwin || state.stsSizeLinked !== false)) state.L = sync.cargoEnvelopeL;
        deps.rebuildCargoAndRig?.(false);
      }
      deps.rebuildSpreaderVisuals?.();
      deps.seatStsSpreaderToCargo?.();
      deps.updateRiggingBOMUI?.();
      refreshUi?.();
    };

    const subSel = wrap.querySelector('#sts-sub-rig-select');
    const applySwivel = (degVal) => {
      const d = Number(degVal) || 0;
      const phyRef = deps.phy || (typeof window !== 'undefined' ? window.__LIFTING_RUNTIME__?.phy : null);
      if (typeof window !== 'undefined' && window.GFX?.SpecialtyMeshes?.applyLiveRamshornSwivel) {
        window.GFX.SpecialtyMeshes.applyLiveRamshornSwivel({ state, phy: phyRef, deg: d });
      } else {
        state.stsHookSwivelDeg = d;
        deps.rebuildSpreaderVisuals?.();
      }
      refreshUi?.();
    };

    famSel.addEventListener('change', applyUpdate);
    modeSel.addEventListener('change', applyUpdate);
    subSel.addEventListener('change', () => {
      state.stsSubRigMode = normalizeQcSubRigMode(subSel.value, state.stsFleetFamily);
      if ((deps.phy?.groundClearance || 0) < 0.05) state.poseLock = true;
      deps.rebuildCargoAndRig?.(false);
      deps.rebuildSpreaderVisuals?.();
      deps.seatStsSpreaderToCargo?.();
      deps.updateRiggingBOMUI?.();
      refreshUi?.();
    });
    wrap.querySelector('#inp-sts-tandem-gap').addEventListener('input', (e) => {
      state.stsTandemGapM = Number(e.target.value) / 1000;
      applyUpdate();
    });
    wrap.querySelector('#inp-sts-ramshorn-swivel').addEventListener('input', (e) => applySwivel(e.target.value));
    wrap.querySelectorAll('[data-ramshorn-preset]').forEach((btn) => {
      btn.addEventListener('click', () => applySwivel(btn.getAttribute('data-ramshorn-preset')));
    });
    wrap.querySelector('#btn-sts-flippers-toggle').addEventListener('click', () => {
      state.stsFlippersDown = !(state.stsFlippersDown === true);
      deps.rebuildSpreaderVisuals?.();
      refreshUi?.();
    });
    wrap.querySelector('#btn-sts-locks-toggle').addEventListener('click', () => {
      state.stsTwistlocksLocked = state.stsTwistlocksLocked === false;
      deps.rebuildSpreaderVisuals?.();
      refreshUi?.();
    });
    stsPanel.appendChild(wrap);
  }

  const famSel = document.getElementById('sts-fleet-family-select');
  if (famSel && famSel.value !== fleet) famSel.value = fleet;
  const modeSel = document.getElementById('sts-fleet-cad-select');
  const fixedQc = isFixedFrameQcEquipment(fleet);
  const cadLabel = wrap.querySelector('label[for="sts-fleet-cad-select"]');
  if (cadLabel) cadLabel.classList.toggle('hidden', fixedQc);
  if (modeSel) {
    modeSel.classList.toggle('hidden', fixedQc);
    if (isoTargets && modeSel.value !== isoTargets.effMode) modeSel.value = isoTargets.effMode;
  }
  const subWrap = document.getElementById('sts-sub-rig-wrap');
  const subSel = document.getElementById('sts-sub-rig-select');
  if (subWrap) {
    subWrap.classList.toggle('hidden', !fixedQc);
    subWrap.classList.toggle('flex', fixedQc);
  }
  if (subSel && fixedQc) {
    subSel.value = normalizeQcSubRigMode(state.stsSubRigMode || resolveDefaultQcSubRigMode({ fleet, cargoLengthM: state.L, cargoWeightT: state.weight }), fleet);
  }

  const tgWrap = document.getElementById('sts-tandem-gap-wrap');
  if (tgWrap) {
    const on = fleet === 'tandem_sts';
    tgWrap.classList.toggle('hidden', !on);
    tgWrap.classList.toggle('flex', on);
  }
  const tgVal = document.getElementById('v-sts-tandem-gap');
  if (tgVal) tgVal.textContent = `${Math.round((Number(state.stsTandemGapM) || 0.4) * 1000)} mm`;

  const swWrap = document.getElementById('sts-ramshorn-swivel-wrap');
  if (swWrap) {
    const on = fleet === 'hook_beam';
    swWrap.classList.toggle('hidden', !on);
    swWrap.classList.toggle('flex', on);
  }
  const swVal = document.getElementById('v-sts-ramshorn-swivel');
  if (swVal) swVal.textContent = `${Math.round(Number(state.stsHookSwivelDeg) || 0)}°`;
  const swSlider = document.getElementById('inp-sts-ramshorn-swivel');
  if (swSlider) swSlider.value = String(Math.round(Number(state.stsHookSwivelDeg) || 0));

  const fBtn = document.getElementById('btn-sts-flippers-toggle');
  if (fBtn) {
    fBtn.classList.toggle('hidden', fixedQc);
    const down = state.stsFlippersDown === true;
    fBtn.dataset.state = down ? 'deployed' : 'stowed';
    fBtn.textContent = down ? (isEn ? '▼ Flippers: OPEN 0°' : '▼ Flipper: MỞ 0°') : (isEn ? '▲ Flippers: STOWED 180°' : '▲ Flipper: THU 180°');
  }
  const lBtn = document.getElementById('btn-sts-locks-toggle');
  if (lBtn) {
    lBtn.classList.toggle('hidden', fixedQc);
    const lk = state.stsTwistlocksLocked !== false;
    lBtn.dataset.state = lk ? 'locked' : 'unlocked';
    lBtn.textContent = lk ? (isEn ? '🔒 STS Lock: LOCKED 90°' : '🔒 Gù STS: KHÓA 90°') : (isEn ? '🔓 STS Lock: UNLOCKED 0°' : '🔓 Gù STS: MỞ 0°');
  }
}
