// @purpose: Bộ 13 hình minh họa SVG kỹ thuật sạch bản quyền cho Tab 3 (5 loại dây cẩu + 8 phụ kiện) và bố cục 4 tiểu mục 3.1A–3.1D lưới 2 cột

export const RIGGING_EQUIPMENT_SVGS = {
  wire: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M18 4C14.5 4 13 7 13 9.5C13 12 15 13.5 18 13.5C21 13.5 23 12 23 9.5C23 7 21.5 4 18 4Z" stroke="#94a3b8" stroke-width="2.2"/>
    <rect x="15.2" y="12.5" width="5.6" height="4.2" rx="1.2" fill="#64748b" stroke="#e2e8f0" stroke-width="1"/>
    <path d="M18 16.8V32" stroke="#cbd5e1" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M16 19L20 21.5M16 23L20 25.5M16 27L20 29.5" stroke="#0f172a" stroke-width="1.2" stroke-linecap="round"/>
  </svg>`,
  chain: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="14" y="3.5" width="8" height="10" rx="4" stroke="#f59e0b" stroke-width="2.3"/>
    <rect x="16.3" y="10.5" width="3.4" height="10" rx="1.7" fill="#fbbf24" stroke="#78350f" stroke-width="1"/>
    <rect x="14" y="17.5" width="8" height="10" rx="4" stroke="#f59e0b" stroke-width="2.3"/>
    <rect x="16.3" y="24.5" width="3.4" height="8" rx="1.7" fill="#fbbf24" stroke="#78350f" stroke-width="1"/>
  </svg>`,
  web: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M15.5 5C15.5 3.6 20.5 3.6 20.5 5V10.5H15.5V5Z" stroke="#34d399" stroke-width="2"/>
    <rect x="13" y="10.5" width="10" height="15" rx="1.5" fill="#10b981" fill-opacity="0.32" stroke="#34d399" stroke-width="1.8"/>
    <path d="M16 12V24M20 12V24" stroke="#064e3b" stroke-width="1.1" stroke-dasharray="2 2"/>
    <path d="M15.5 25.5H20.5V31C20.5 32.4 15.5 32.4 15.5 31V25.5Z" stroke="#34d399" stroke-width="2"/>
  </svg>`,
  round_sling: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <ellipse cx="18" cy="18" rx="9.5" ry="13" stroke="#fbbf24" stroke-width="4.2"/>
    <ellipse cx="18" cy="18" rx="9.5" ry="13" stroke="#78350f" stroke-width="1" stroke-dasharray="3 2.5"/>
    <rect x="14.5" y="27.5" width="7" height="3.2" rx="1" fill="#f59e0b"/>
  </svg>`,
  grommet: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <circle cx="18" cy="18" r="11.5" stroke="#38bdf8" stroke-width="4"/>
    <circle cx="18" cy="18" r="11.5" stroke="#0c4a6e" stroke-width="1.2" stroke-dasharray="2.5 2"/>
    <circle cx="18" cy="18" r="7.5" stroke="#bae6fd" stroke-width="0.9" stroke-opacity="0.7"/>
  </svg>`,
  bow_shackle: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M12.5 24.5C8 20.5 8 11.5 12 7.5C15.2 4.3 20.8 4.3 24 7.5C28 11.5 28 20.5 23.5 24.5" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <line x1="8.5" y1="25.5" x2="27.5" y2="25.5" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="28" cy="25.5" r="2.1" fill="#f87171"/>
  </svg>`,
  d_shackle: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M12 25.5V11.5C12 7.8 14.7 5.5 18 5.5C21.3 5.5 24 7.8 24 11.5V25.5" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <line x1="9" y1="26" x2="27" y2="26" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="27.5" cy="26" r="2" fill="#f87171"/>
  </svg>`,
  clevis_hook: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M13 6H23V12.5H13V6Z" stroke="#f87171" stroke-width="2" fill="#7f1d1d" fill-opacity="0.35"/>
    <line x1="11.5" y1="9.2" x2="24.5" y2="9.2" stroke="#fca5a5" stroke-width="2" stroke-linecap="round"/>
    <path d="M18 12.5V16.5C18 18.2 22.8 19.5 22.8 24C22.8 28.2 19.5 31 15.8 31C12.2 31 10.5 28.3 11 25" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="13" y1="22.5" x2="17.8" y2="18.2" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,
  eye_hook: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <circle cx="18" cy="8.5" r="4.2" stroke="#fbbf24" stroke-width="2.4"/>
    <path d="M18 12.8V16.8C18 18.5 23 19.8 23 24.2C23 28.4 19.6 31 16 31C12.4 31 10.5 28.4 11.2 25" stroke="#f59e0b" stroke-width="3.2" stroke-linecap="round"/>
    <line x1="13" y1="22.5" x2="17.8" y2="18.5" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,
  swivel_hook: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <circle cx="18" cy="7.5" r="3.4" stroke="#fb923c" stroke-width="2.1"/>
    <rect x="14.5" y="11" width="7" height="4.2" rx="1.2" fill="#f97316"/>
    <path d="M10.5 13.1C12.5 15.6 23.5 15.6 25.5 13.1" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M18 15.5V18C18 19.5 22.6 20.6 22.6 24.8C22.6 28.5 19.5 31 16 31C12.5 31 10.8 28.5 11.3 25.5" stroke="#fb923c" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  eye_bolt: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <circle cx="18" cy="11.5" r="6" stroke="#38bdf8" stroke-width="2.8"/>
    <rect x="14" y="17.8" width="8" height="2.6" rx="1" fill="#7dd3fc"/>
    <path d="M18 20.5V31.5" stroke="#bae6fd" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M15.8 23.2H20.2M15.8 26.2H20.2M15.8 29.2H20.2" stroke="#0c4a6e" stroke-width="1.1"/>
  </svg>`,
  plate_clamp: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <circle cx="18" cy="7.5" r="3.2" stroke="#fde047" stroke-width="2.2"/>
    <path d="M11 12.5H25V27.5H20.2V19H15.8V27.5H11V12.5Z" fill="#eab308" fill-opacity="0.3" stroke="#facc15" stroke-width="2"/>
    <circle cx="21.5" cy="23.5" r="2.2" fill="#fef08a"/>
    <rect x="16.8" y="21" width="2.4" height="10.5" fill="#94a3b8"/>
  </svg>`,
  load_cell: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <circle cx="18" cy="6.2" r="2.8" stroke="#34d399" stroke-width="2"/>
    <rect x="10.5" y="10" width="15" height="16" rx="2.5" fill="#064e3b" fill-opacity="0.55" stroke="#34d399" stroke-width="2"/>
    <rect x="13" y="13" width="10" height="5.2" rx="1" fill="#10b981"/>
    <circle cx="15" cy="22" r="1.2" fill="#a7f3d0"/><circle cx="21" cy="22" r="1.2" fill="#a7f3d0"/>
    <circle cx="18" cy="29.8" r="2.8" stroke="#34d399" stroke-width="2"/>
  </svg>`
};

const CARD_META = {
  wire: { title: 'Wire Rope', vi: 'Cáp thép xoắn', en: 'Twisted wire rope' },
  chain: { title: 'Chain Sling', vi: 'Dây xích G80/100', en: 'G80/G100 chain' },
  web: { title: 'Web Sling', vi: 'Cáp vải bẹ dẹt', en: 'Flat webbing sling' },
  round_sling: { title: 'Round Sling', vi: 'Cáp vải tròn kín', en: 'Endless round sling' },
  grommet: { title: 'Grommet', vi: 'Vòng cáp bện kín', en: 'Cable-laid grommet' },
  bow_shackle: { title: 'Bow Shackle', vi: 'Ma ní móng ngựa', en: 'Bow / omega shackle' },
  d_shackle: { title: 'D-Shackle', vi: 'Ma ní chữ D', en: 'Dee shackle' },
  clevis_hook: { title: 'Clevis Hook', vi: 'Móc chốt xỏ', en: 'Clevis sling hook' },
  eye_hook: { title: 'Eye Hook', vi: 'Móc khuyên tròn', en: 'Eye sling hook' },
  swivel_hook: { title: 'Swivel Hook', vi: 'Móc xoay 360°', en: '360° swivel hook' },
  eye_bolt: { title: 'Eye Bolt', vi: 'Bu-lông tai mắt', en: 'Lifting eye bolt' },
  plate_clamp: { title: 'Plate Clamp', vi: 'Kẹp tôn đứng', en: 'Vertical plate clamp' },
  load_cell: { title: 'Load Cell', vi: 'Cân cẩu điện tử', en: 'Digital load shackle' }
};

export function getRiggingEquipmentSvg(key) {
  return RIGGING_EQUIPMENT_SVGS[key] || RIGGING_EQUIPMENT_SVGS.wire;
}

function hydrateCardWithSvg(card, key, isEn) {
  const meta = CARD_META[key];
  if (!card || !meta) return;
  card.classList.add('rig-svg-card');
  card.classList.remove('text-center');
  card.innerHTML = `
    <span class="rig-svg-icon-box">${getRiggingEquipmentSvg(key)}</span>
    <span class="rig-svg-meta">
      <span class="rig-svg-name">${meta.title}</span>
      <span class="rig-svg-desc">${isEn ? meta.en : meta.vi}</span>
    </span>
  `;
}

export function initRiggingEquipmentSvgCards(doc = document, win = window) {
  if (!doc) return null;
  const gearPage = doc.getElementById('drawer-page-gear');
  const slingStore = doc.getElementById('sling-store');
  const hwStore = doc.getElementById('hw-store');
  if (!gearPage || !slingStore || !hwStore) return null;

  const isEnNow = () => win?.__LIFTING_RUNTIME__?.api?.getState?.()?.lang === 'en';

  const refreshIconsAndLabels = () => {
    const isEn = isEnNow();
    slingStore.querySelectorAll('.card-btn[data-sling]').forEach((card) => {
      hydrateCardWithSvg(card, card.dataset.sling, isEn);
    });
    hwStore.querySelectorAll('.card-btn[data-hw]').forEach((card) => {
      hydrateCardWithSvg(card, card.dataset.hw, isEn);
    });
    gearPage.querySelectorAll('[data-rig-sub-vi]').forEach((el) => {
      el.textContent = isEn ? el.dataset.rigSubEn : el.dataset.rigSubVi;
    });
  };

  // Re-order 3.2 Hitch/Playbook right below 3.1D hardware store for clean top-to-bottom flow
  const hitchMount = doc.getElementById('hitch-playbook-mount');
  if (hitchMount && hitchMount.previousElementSibling !== hwStore) {
    hwStore.insertAdjacentElement('afterend', hitchMount);
  }

  refreshIconsAndLabels();
  win?.addEventListener?.('safelift:language-changed', refreshIconsAndLabels);
  return { refresh: refreshIconsAndLabels };
}
