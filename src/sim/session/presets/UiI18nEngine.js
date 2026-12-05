// @purpose: Bộ máy dịch song ngữ VI/EN tự động theo DOM MutationObserver và đồng bộ nút âm thanh
import { UI_DICT_CORE_NAV } from './UiDictCoreNav.js';
import { UI_DICT_CARGO_RIGGING } from './UiDictCargoRigging.js';
import { UI_DICT_PHYSICS_CONTROLS } from './UiDictPhysicsControls.js';
import { UI_DICT_TOOLS_AND_MISC } from './UiDictToolsAndMisc.js';
import { UI_DICT_V4_RELEASE } from './UiDictV4Release.js';

export const I18N_ATTRIBUTES = [
    ['title', 'viTitle'],
    ['placeholder', 'viPlaceholder'],
    ['aria-label', 'viAriaLabel'],
    ['alt', 'viAlt']
];

export function buildUiDictionaries() {
    const UI_EN = Object.assign(
        {},
        UI_DICT_CORE_NAV,
        UI_DICT_CARGO_RIGGING,
        UI_DICT_PHYSICS_CONTROLS,
        UI_DICT_TOOLS_AND_MISC,
        UI_DICT_V4_RELEASE
    );
    const extraUiEn = (typeof window !== 'undefined' && window.SafeLift?.i18n?.extraUiEn) || null;
    if (extraUiEn) Object.assign(UI_EN, extraUiEn);

    const UI_VI = Object.entries(UI_EN).reduce((dict, [vi, en]) => {
        if (!Object.prototype.hasOwnProperty.call(dict, en)) dict[en] = vi;
        return dict;
    }, Object.create(null));

    return { UI_EN, UI_VI, localeObserverStarted: false };
}

export function libText(s, i18nCtx, state) {
    if (!s) return '';
    if (state.lang !== 'en') return s;
    return i18nCtx.UI_EN[s] || s;
}

export function applyTextTranslation(node, i18nCtx, state) {
    const { UI_EN, UI_VI } = i18nCtx;
    const raw = node && node.nodeValue;
    if (!raw || !raw.trim()) return;
    const phrase = raw.trim();
    const normalized = phrase.replace(/\s+/g, ' ');
    if (!node.__vi) {
        node.__vi = UI_EN[phrase] ? phrase
            : (UI_EN[normalized] ? normalized
                : (UI_VI[phrase] || UI_VI[normalized] || phrase));
    }
    const en = UI_EN[node.__vi];
    if (!en) return;
    const lead = raw.match(/^\s*/)[0];
    const tail = raw.match(/\s*$/)[0];
    const translated = lead + (state.lang === 'en' ? en : node.__vi) + tail;
    if (raw !== translated) node.nodeValue = translated;
}

export function applyAttributeTranslations(el, i18nCtx, state) {
    const { UI_EN, UI_VI } = i18nCtx;
    I18N_ATTRIBUTES.forEach(([attribute, sourceKey]) => {
        const current = el.getAttribute(attribute);
        if (!current) return;
        if (!el.dataset[sourceKey]) {
            el.dataset[sourceKey] = UI_EN[current] ? current : (UI_VI[current] || current);
        }
        const translated = UI_EN[el.dataset[sourceKey]];
        if (translated) {
            const value = state.lang === 'en' ? translated : el.dataset[sourceKey];
            if (current !== value) el.setAttribute(attribute, value);
        }
    });
}

export function applyPhrases(root, i18nCtx, state) {
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => applyTextTranslation(n, i18nCtx, state));
    (root || document.body).querySelectorAll('[title], [placeholder], [aria-label], [alt]')
        .forEach(el => applyAttributeTranslations(el, i18nCtx, state));
}

export function observeLiveTranslations(i18nCtx, state) {
    if (i18nCtx.localeObserverStarted || typeof MutationObserver === 'undefined' || !document.body) return;
    i18nCtx.localeObserverStarted = true;
    const observer = new MutationObserver(records => {
        records.forEach(record => {
            if (record.type === 'characterData') {
                applyTextTranslation(record.target, i18nCtx, state);
                return;
            }
            if (record.type === 'attributes') {
                applyAttributeTranslations(record.target, i18nCtx, state);
                return;
            }
            record.addedNodes.forEach(node => {
                if (node.nodeType === Node.TEXT_NODE) {
                    applyTextTranslation(node, i18nCtx, state);
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    applyPhrases(node, i18nCtx, state);
                }
            });
        });
    });
    observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['title', 'placeholder', 'aria-label', 'alt']
    });
}

export function syncSoundButton(deps) {
    const { state, simAudio } = deps;
    const btn = document.getElementById('btn-sound-toggle');
    if (!btn || !simAudio) return;
    const muted = simAudio.isMuted();
    btn.textContent = muted
        ? (state.lang === 'en' ? '🔇 Muted' : '🔇 Tắt')
        : (state.lang === 'en' ? '🔊 Audio' : '🔊 Âm thanh');
    btn.classList.toggle('active', !muted);
    btn.classList.toggle('text-slate-400', muted);
    btn.title = muted
        ? (state.lang === 'en' ? 'Unmute sound effects (M)' : 'Bật âm thanh mô phỏng (M)')
        : (state.lang === 'en' ? 'Mute sound effects (M)' : 'Tắt âm thanh mô phỏng (M)');
}

export function applyLang(i18nCtx, deps) {
    const {
        state, L, bi, syncResetButtonState, toggleLeftPanel, toggleRightPanel,
        syncOogCargoUI, openGearEditor, updateUnitDisplayElements,
        syncCableControlsSelection, syncSlingSlidersFromState,
        computeRiggingMassBreakdown, syncDrawerHeaderLanguage
    } = deps;
    applyPhrases(document.body, i18nCtx, state);
    observeLiveTranslations(i18nCtx, state);
    const api = (typeof window !== 'undefined' && window.SafeLift && window.SafeLift.i18n) ? window.SafeLift.i18n : null;
    if (api && typeof api.setLang === 'function') api.setLang(state.lang);
    if (api && typeof api.applyDataI18n === 'function') {
        api.applyDataI18n(document);
    } else {
        document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = bi(el.dataset.i18n); });
    }
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        if (el.dataset.i18nTitle) el.setAttribute('title', bi(el.dataset.i18nTitle));
    });
    const buttons = {
        'btn-reset-initial': ['Hạ đất', 'Set down'],
        'btn-set-baseline': ['📌 Đặt Mốc Đầu', '📌 Set Home'],
        'btn-reset-all': ['🔴 Reset', '🔴 Reset'],
        'btn-hoist-down': ['Hạ', 'Lower'],
        'btn-hoist-up': ['Kéo', 'Hoist'],
        'btn-pretension': ['⚡ Nhớm cáp', '⚡ Snug rig'],
        'btn-test-lift': ['Nhấc thử', 'Trial lift'],
        'btn-swing-test': ['Đong đưa', 'Swing'],
        'btn-slew-left': ['⟲', '⟲'],
        'btn-slew-right': ['⟳', '⟳'],
        'btn-rec': ['Ghi', 'Record'],
        'btn-replay': ['Xem', 'Play'],
        'btn-replay-stop': ['Dừng', 'Stop'],
        'btn-auto-level': ['Cân bằng', 'Level'],
        'btn-cable-auto-balance': ['⚖️ Auto cân bằng (tính lại chiều dài cáp)', '⚖️ Auto-balance (recalc cable lengths)'],
        'btn-xray': ['X-Ray', 'X-Ray'],
        'btn-toggle-cad-edges': ['CAD', 'CAD'],
        'btn-toggle-vectors': ['Lực', 'Force'],
        'btn-toggle-lp-labels': ['LP', 'LP'],
        'btn-toggle-cog-label': ['CoG', 'CoG']
    };
    Object.keys(buttons).forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const pair = buttons[id];
        el.textContent = state.lang === 'en' ? pair[1] : pair[0];
        el.title = el.textContent;
    });
    syncResetButtonState();
    document.querySelectorAll('.cam-btn').forEach(btn => {
        const map = {
            iso: ['📐 Iso', '📐 Iso'], hook: ['🪝 Móc', '🪝 Hook'],
            front: ['⬆️ Đứng', '⬆️ Front'], side: ['➡️ Bên', '➡️ Side'],
            top: ['📄 Bằng', '📄 Plan'], crane: ['🏗️ Cẩu', '🏗️ Crane']
        };
        const pair = map[btn.dataset.cam];
        if (!pair) return;
        btn.textContent = state.lang === 'en' ? pair[1] : pair[0];
        btn.title = btn.textContent;
    });
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) {
        langBtn.textContent = state.lang === 'vi' ? 'EN' : 'VI';
        const viAction = state.lang === 'vi' ? 'Chuyển ngôn ngữ sang Tiếng Anh' : 'Chuyển ngôn ngữ sang Tiếng Việt';
        const enAction = state.lang === 'vi' ? 'Switch language to English' : 'Switch language to Vietnamese';
        langBtn.setAttribute('aria-label', state.lang === 'vi' ? viAction : enAction);
        langBtn.dataset.viAriaLabel = viAction;
        langBtn.dataset.viTitle = viAction;
        langBtn.title = langBtn.getAttribute('aria-label');
    }
    toggleLeftPanel(state.leftCollapsed);
    toggleRightPanel(state.rightCollapsed);
    const full = document.getElementById('btn-fullscreen-view');
    if (full) {
        const hidden = state.leftCollapsed && state.rightCollapsed;
        full.textContent = hidden ? (state.lang === 'en' ? 'Sheets' : 'Bảng') : 'Full';
        full.title = hidden
            ? L('Open the data sheet', 'Mở bảng thông số')
            : L('Close the sheets and keep the view', 'Đóng bảng, chỉ xem mô phỏng');
    }
    const allHidden = !state.showVectors && !state.showLPLabels && !state.showCoGLabel;
    const hideBtn = document.getElementById('btn-hide-all-indicators');
    if (hideBtn) hideBtn.textContent = allHidden
        ? (state.lang === 'en' ? 'Marks' : 'Nhãn')
        : (state.lang === 'en' ? 'Hide' : 'Ẩn');
    syncSoundButton(deps);
    if (typeof syncOogCargoUI === 'function') syncOogCargoUI(false);
    if (typeof document !== 'undefined' && typeof window !== 'undefined' && window.SafeLift?.cargoDerivedLast) {
        const dynEl = document.querySelector('[data-i18n-dynamic="cargo-derived"]');
        const fmt = window.SafeLift.i18n?.formatCargoDerivedLabel;
        if (dynEl && typeof fmt === 'function') {
            dynEl.textContent = fmt({ ...window.SafeLift.cargoDerivedLast, lang: state.lang });
        }
    }
    if (state.gear.selection.length) openGearEditor();
    if (typeof updateUnitDisplayElements === 'function') updateUnitDisplayElements();
    if (typeof syncCableControlsSelection === 'function') syncCableControlsSelection();
    if (typeof syncSlingSlidersFromState === 'function') syncSlingSlidersFromState();
    if (typeof computeRiggingMassBreakdown === 'function') computeRiggingMassBreakdown();
    syncDrawerHeaderLanguage();
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('safelift:language-changed', { detail: { lang: state.lang } }));
    }
}
