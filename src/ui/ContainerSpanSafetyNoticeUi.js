// @purpose: Hiển thị hộp cảnh báo đỏ nổi bật ngay Tab 2 Rigging & nút chuyển nhanh sang Dầm ngáng chuẩn khi kéo container >= 40ft có hàng bằng chùm cáp / basket
import { evaluateLongContainerRiggingHazard } from '../core/ContainerSpanRiggingSafetyRule.js';
import { getIsoContainerSpec } from '../core/IsoContainerCatalog.js';

const BOUND_KEY = '__safeLiftLongContainerNoticeBound__';

export function evaluateLongContainerHazardFromState(state = {}) {
  const spec = getIsoContainerSpec(state.isoCode || state.cargoType);
  return evaluateLongContainerRiggingHazard({
    cargoType: state.cargoType,
    isoCode: state.isoCode,
    lengthM: state.L || spec?.ext?.L || 0,
    grossWeightT: state.weight || 0,
    tareWeightT: spec?.tareT,
    cargoInteriorMode: state.cargoInteriorMode,
    oogHasCargo: state.oogHasCargo,
    beamType: state.beamType
  });
}

export function initContainerSpanSafetyNoticeUi(doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  if (!doc || !win) return null;
  if (doc[BOUND_KEY]) return doc[BOUND_KEY];

  const beamStore = doc.getElementById('beam-store');
  if (!beamStore?.parentElement) return null;

  let box = doc.getElementById('long-container-rig-warning');
  if (!box) {
    box = doc.createElement('div');
    box.id = 'long-container-rig-warning';
    box.className = 'hidden mt-2 p-2.5 rounded-lg border border-red-500/80 bg-red-950/85 text-red-100 text-[11px] leading-snug shadow-lg';
    box.setAttribute('role', 'alert');
    beamStore.parentElement.appendChild(box);
  }

  let lastSig = '';
  const syncNotice = (force = false) => {
    const rt = win.__LIFTING_RUNTIME__;
    const st = rt?.state || rt?.api?.getState?.();
    if (!st) return null;
    const isEn = st.lang === 'en';
    const hazard = evaluateLongContainerHazardFromState(st);
    const sig = `${hazard.violated}|${st.lang}|${st.isoCode}|${st.cargoType}|${st.beamType}|${Number(st.weight || 0).toFixed(1)}|${st.oogHasCargo}|${st.cargoInteriorMode}`;
    if (!force && sig === lastSig) return hazard;
    lastSig = sig;

    if (!hazard.violated) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return hazard;
    }

    box.classList.remove('hidden');
    const title = isEn ? `⛔ PROHIBITED ON LOADED ${hazard.footLabel} CONTAINER` : `⛔ CẤM KÉO CONTAINER ${hazard.footLabel} CÓ HÀNG BẰNG KIỂU NÀY`;
    const btnText = isEn ? '⚡ Switch to Modular Spreader Beam' : '⚡ Đổi Ngay Sang Dầm Ngáng Chuẩn 40ft';
    box.innerHTML = `
      <div class="font-black text-red-300 text-[11.5px] mb-1">${title}</div>
      <div class="text-red-100/95 mb-1.5">${isEn ? hazard.detailEn : hazard.detailVi}</div>
      <div class="text-amber-200 font-semibold text-[10.5px] mb-2">💡 ${isEn ? hazard.remedyEn : hazard.remedyVi}</div>
      <button type="button" id="btn-fix-40ft-beam" class="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[10.5px] shadow cursor-pointer transition">${btnText}</button>
    `;
    const fixBtn = doc.getElementById('btn-fix-40ft-beam');
    if (fixBtn) {
      fixBtn.onclick = () => {
        const spBtn = doc.querySelector('#beam-store .card-btn[data-beam="spreader"]');
        if (spBtn) spBtn.click();
        else if (rt?.api?.getState?.()) {
          rt.api.getState().beamType = 'spreader';
          rt.api.rebuildCargoAndRig?.(true);
        }
        syncNotice(true);
      };
    }
    return hazard;
  };

  const timer = win.setInterval(() => syncNotice(false), 350);
  win.addEventListener('safelift:language-changed', () => syncNotice(true));
  syncNotice(true);

  const api = {
    syncNotice,
    destroy: () => {
      win.clearInterval(timer);
      box?.remove?.();
      delete doc[BOUND_KEY];
    }
  };
  doc[BOUND_KEY] = api;
  return api;
}
