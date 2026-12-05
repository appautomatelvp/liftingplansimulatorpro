// @purpose: Điều khiển ngăn kéo phải (Right-Side Drawer) 6 tab và nút thu gọn bảng trái/phải
export function createDrawerState() {
    return { currentDrawerTab: 'cargo', isDrawerOpen: false };
}

export function syncDrawerHeaderLanguage(drawerState, deps) {
    const { state } = deps;
    const tabTitles = {
        crane: { icon: '🪝', title: '1. Biên Móc Cẩu Tham Khảo', sub: 'Hook SWL, Trần chiều cao (Headroom) & Hệ số động DAF', titleEn: '1. Hook Reference Envelope', subEn: 'User-defined Hook SWL, Max Headroom & Dynamic Factor (DAF)' },
        rig: { icon: '🟠', title: '2. Dầm Ngáng & Đòn Gánh', sub: 'Spreader, Lifting Beam, Tầng 1 & Tầng 2', titleEn: '2. Spreaders & Lifting Beams', subEn: 'Spreader beams, lifting beams, tiers 1 and 2' },
        gear: { icon: '⛓️', title: '3. Cáp Treo & Phụ Kiện', sub: 'Sling cáp/xích, Ma ní, Móc cẩu & Tải an toàn WLL', titleEn: '3. Slings & Hardware', subEn: 'Wire-rope and chain slings, shackles, hooks and rated WLL' },
        cargo: { icon: '📦', title: '4. Hàng Hóa & Trọng Tâm', sub: 'Kích thước, Khối lượng, Trọng tâm CoG & Hướng xoay', titleEn: '4. Cargo & Centre of Gravity', subEn: 'Dimensions, mass, centre of gravity (CoG) and orientation' },
        lugs: { icon: '📍', title: '5. Điểm Nâng & Tai Cẩu', sub: 'Vị trí Pad-eye, Bích hàn & Bảo vệ góc cáp', titleEn: '5. Lifting Points & Pad-eyes', subEn: 'Pad-eye locations, welded plates and sling corner protection' },
        site: { icon: '🌍', title: '6. Hiện Trường & Sàn Kê', sub: 'Sàn thử, Thời tiết, Đà kê dunnage & Hành trình A→B', titleEn: '6. Site & Ground Support', subEn: 'Testbed, weather, timber dunnage and A→B lift mission' }
    };
    const t = tabTitles[drawerState.currentDrawerTab] || tabTitles.cargo;
    const titleEl = document.getElementById('drawer-header-title');
    const iconEl = document.getElementById('drawer-header-icon');
    const subEl = document.getElementById('drawer-header-sub');
    if (titleEl) titleEl.textContent = state.lang === 'en' ? t.titleEn : t.title;
    if (iconEl) iconEl.textContent = t.icon;
    if (subEl) subEl.textContent = state.lang === 'en' ? t.subEn : t.sub;
}

export function syncSheetButtons(deps) {
    const { state } = deps;
    const leftBtn = document.getElementById('btn-collapse-left');
    const rightBtn = document.getElementById('btn-collapse-right');
    if (leftBtn) leftBtn.textContent = state.leftCollapsed ? (state.lang === 'en' ? 'Shapes' : 'Hình thái') : (state.lang === 'en' ? 'Close' : 'Đóng kiện');
    if (rightBtn) rightBtn.textContent = state.rightCollapsed ? (state.lang === 'en' ? 'Arrange' : 'Bố trí') : (state.lang === 'en' ? 'Close' : 'Đóng dụng cụ');
}

export function openRightDrawer(tabName, drawerState, deps) {
    const { state } = deps;
    const wasOpen = Boolean(drawerState.isDrawerOpen);
    if (tabName) drawerState.currentDrawerTab = tabName;
    const drawer = document.getElementById('right-side-drawer');
    if (!drawer) return;

    if (window.UI?.layout) window.UI.layout.closeAllMenus();

    const topBar = document.getElementById('top-bar');
    const topH = (topBar ? topBar.offsetHeight : 44) || 44;
    drawer.style.top = `${topH}px`;
    drawer.style.bottom = '0px';

    document.querySelectorAll('.drawer-page').forEach(page => page.classList.remove('active'));
    const targetPage = document.getElementById(`drawer-page-${drawerState.currentDrawerTab}`);
    if (targetPage) targetPage.classList.add('active');

    const bodyContainer = drawer.querySelector('.drawer-body-container') || drawer.querySelector('div:last-child');
    if (bodyContainer) bodyContainer.scrollTop = 0;
    drawer.scrollTop = 0;
    if (targetPage) targetPage.scrollTop = 0;

    document.querySelectorAll('.drawer-inner-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.drawerTab === drawerState.currentDrawerTab);
    });
    document.querySelectorAll('.drawer-nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.drawerTab === drawerState.currentDrawerTab);
    });

    syncDrawerHeaderLanguage(drawerState, deps);

    drawer.classList.remove('drawer-closed');
    drawer.classList.add('drawer-open');
    if (typeof document !== 'undefined' && document.body) {
        document.body.classList.add('drawer-open');
    }
    drawerState.isDrawerOpen = true;

    state.leftCollapsed = (drawerState.currentDrawerTab !== 'cargo' && drawerState.currentDrawerTab !== 'lugs');
    state.rightCollapsed = !state.leftCollapsed;
    syncSheetButtons(deps);

    requestAnimationFrame(() => {
        if (typeof window.invalidateUiSafeNdcCache === 'function') {
            window.invalidateUiSafeNdcCache();
        }
        if (typeof window.markCameraViewSettled === 'function') {
            window.markCameraViewSettled();
        } else if (state.cameraFollow) {
            state.cameraFollow.suppressUiReframe = true;
            state.cameraFollow.stableView = true;
            if (state.cameraFollow.behavior === 'flycam') state.cameraFollow.behavior = 'cinema';
            if (typeof window.syncCameraFollowUI === 'function') window.syncCameraFollowUI();
        }
        if (wasOpen) return;
        if (state.cameraFollow && state.cameraFollow.bootThirdsPending) return;
        if (typeof window.reframeAutoToUiSafeCenter === 'function') {
            window.reframeAutoToUiSafeCenter({ duration: 0.65, delay: 320 });
        }
    });
}

export function closeRightDrawer(drawerState, deps) {
    const { state } = deps;
    const drawer = document.getElementById('right-side-drawer');
    if (!drawer) return;
    const wasOpen = drawerState.isDrawerOpen || drawer.classList.contains('drawer-open');
    drawer.classList.add('drawer-closed');
    drawer.classList.remove('drawer-open');
    if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('drawer-open');
    }
    drawerState.isDrawerOpen = false;

    document.querySelectorAll('.drawer-nav-btn').forEach(btn => btn.classList.remove('active'));
    state.leftCollapsed = true;
    state.rightCollapsed = true;
    syncSheetButtons(deps);
    if (wasOpen && typeof window.reframeAutoToUiSafeCenter === 'function') {
        window.reframeAutoToUiSafeCenter({ duration: 0.4, delay: 300 });
    }
}

export function toggleRightDrawer(tabName, drawerState, deps) {
    if (drawerState.isDrawerOpen && drawerState.currentDrawerTab === tabName) {
        closeRightDrawer(drawerState, deps);
    } else {
        openRightDrawer(tabName, drawerState, deps);
    }
}

export function bindDrawerResizeListener(drawerState) {
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', () => {
            if (drawerState.isDrawerOpen) {
                const topBar = document.getElementById('top-bar');
                const drawer = document.getElementById('right-side-drawer');
                if (drawer && topBar) {
                    const topH = (topBar ? topBar.offsetHeight : 44) || 44;
                    drawer.style.top = `${topH}px`;
                    drawer.style.bottom = '0px';
                }
            }
        });
    }
}

export function toggleLeftPanel(forceState, drawerState, deps) {
    if (typeof forceState === 'boolean') {
        if (forceState) closeRightDrawer(drawerState, deps);
        else openRightDrawer('cargo', drawerState, deps);
    } else {
        toggleRightDrawer('cargo', drawerState, deps);
    }
}

export function toggleRightPanel(forceState, drawerState, deps) {
    if (typeof forceState === 'boolean') {
        if (forceState) closeRightDrawer(drawerState, deps);
        else openRightDrawer('rig', drawerState, deps);
    } else {
        toggleRightDrawer('rig', drawerState, deps);
    }
}
