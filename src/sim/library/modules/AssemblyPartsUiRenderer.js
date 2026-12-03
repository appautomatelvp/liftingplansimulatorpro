// @purpose: Dựng giao diện danh sách phương tiện đỡ và các kiện hàng trong Studio Tổ hợp 3D
export function renderAssemblyPartsUI(deps) {
    const { getAssemblyEngine, updateAssembly3DPreview } = deps;
    const container = document.getElementById('assembly-parts-container');
    const assemblyEngine = getAssemblyEngine();
    if (!container || !assemblyEngine) return;
    container.innerHTML = '';

    const rerender = () => renderAssemblyPartsUI(deps);

    const basePart = assemblyEngine.basePart;
    if (basePart) {
        const baseCard = document.createElement('div');
        baseCard.className = 'bg-slate-950/80 border border-amber-500/50 rounded-lg p-2 text-xs space-y-1.5';
        baseCard.innerHTML = `
            <div class="flex items-center justify-between pb-1 border-b border-slate-800">
                <div class="flex items-center gap-1 font-bold text-amber-300">
                    <span>🚢</span>
                    <span>Phương Tiện Đỡ (Base Carrier)</span>
                </div>
                <div class="flex items-center gap-1.5">
                    <span class="text-[10px] text-slate-400">Màu:</span>
                    <input type="color" class="w-5 h-5 rounded cursor-pointer bg-transparent border-0 base-color" value="${basePart.color || '#f59e0b'}">
                </div>
            </div>
            <div class="grid grid-cols-2 gap-1.5 text-[10px]">
                <div>
                    <label class="text-slate-400 block mb-0.5">Kiểu Phương Tiện:</label>
                    <select class="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-slate-200 base-type">
                        <option value="flatrack" ${basePart.type === 'flatrack' ? 'selected' : ''}>Flat Rack Container</option>
                        <option value="platform" ${basePart.type === 'platform' ? 'selected' : ''}>Sàn Kê Platform Deck</option>
                        <option value="opentop" ${basePart.type === 'opentop' ? 'selected' : ''}>Container Hở Mái (Open Top)</option>
                        <option value="container" ${basePart.type === 'container' ? 'selected' : ''}>Container Tiêu Chuẩn</option>
                    </select>
                </div>
                <div>
                    <label class="text-slate-400 block mb-0.5">Khối Lượng Bản Thân (T):</label>
                    <input type="number" step="0.1" min="0.5" class="w-full bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-amber-300 font-mono font-bold base-mass" value="${basePart.massT}">
                </div>
            </div>
            <div class="grid grid-cols-3 gap-1 text-[10px]">
                <div>
                    <label class="text-slate-400 block mb-0.5">Dài L (m):</label>
                    <input type="number" step="0.1" min="1.0" class="w-full bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-sky-300 font-mono text-center base-L" value="${basePart.dimensions.L}">
                </div>
                <div>
                    <label class="text-slate-400 block mb-0.5">Rộng W (m):</label>
                    <input type="number" step="0.1" min="1.0" class="w-full bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-sky-300 font-mono text-center base-W" value="${basePart.dimensions.W}">
                </div>
                <div>
                    <label class="text-slate-400 block mb-0.5">Cao H (m):</label>
                    <input type="number" step="0.05" min="0.2" class="w-full bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-sky-300 font-mono text-center base-H" value="${basePart.dimensions.H}">
                </div>
            </div>
        `;

        baseCard.querySelector('.base-type').addEventListener('change', (e) => {
            basePart.type = e.target.value;
            if (e.target.value === 'platform') basePart.dimensions.H = 0.35;
            else if (basePart.dimensions.H < 2.0) basePart.dimensions.H = 2.59;
            rerender();
            updateAssembly3DPreview();
        });
        baseCard.querySelector('.base-mass').addEventListener('input', (e) => {
            basePart.massT = parseFloat(e.target.value) || 1.0;
            updateAssembly3DPreview();
        });
        baseCard.querySelector('.base-color').addEventListener('input', (e) => {
            basePart.color = e.target.value;
            updateAssembly3DPreview();
        });
        baseCard.querySelector('.base-L').addEventListener('input', (e) => {
            basePart.dimensions.L = parseFloat(e.target.value) || 1.0;
            updateAssembly3DPreview();
        });
        baseCard.querySelector('.base-W').addEventListener('input', (e) => {
            basePart.dimensions.W = parseFloat(e.target.value) || 1.0;
            updateAssembly3DPreview();
        });
        baseCard.querySelector('.base-H').addEventListener('input', (e) => {
            basePart.dimensions.H = parseFloat(e.target.value) || 0.2;
            updateAssembly3DPreview();
        });

        container.appendChild(baseCard);
    }

    assemblyEngine.cargoParts.forEach((part, idx) => {
        const partCard = document.createElement('div');
        partCard.className = 'bg-slate-900/90 border border-sky-500/40 rounded-lg p-2 text-xs space-y-1.5 relative group';
        partCard.innerHTML = `
            <div class="flex items-center justify-between pb-1 border-b border-slate-800">
                <div class="flex items-center gap-1.5 flex-1 mr-2">
                    <span class="text-xs">📦</span>
                    <input type="text" class="bg-transparent border-b border-dashed border-slate-600 focus:border-sky-400 text-sky-200 font-bold text-xs outline-none flex-1 truncate part-name" value="${part.name}">
                </div>
                <div class="flex items-center gap-2">
                    <div class="flex items-center gap-1">
                        <span class="text-[9px] text-slate-400">Tấn:</span>
                        <input type="number" step="0.5" min="0.1" class="w-12 bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-amber-300 font-mono font-bold text-[10px] text-center part-mass" value="${part.massT}">
                    </div>
                    <input type="color" class="w-5 h-5 rounded cursor-pointer bg-transparent border-0 part-color" value="${part.color || '#0284c7'}">
                    <button type="button" class="text-rose-400 hover:text-rose-300 text-xs px-1 py-0.5 rounded hover:bg-rose-950/50 part-delete" title="Xóa kiện này">🗑️</button>
                </div>
            </div>
            <div class="grid grid-cols-3 gap-1 text-[10px]">
                <div>
                    <span class="text-slate-400 block text-[9px]">Dài L (m):</span>
                    <input type="number" step="0.1" min="0.2" class="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-sky-300 font-mono text-center part-L" value="${part.dimensions.L}">
                </div>
                <div>
                    <span class="text-slate-400 block text-[9px]">Rộng W (m):</span>
                    <input type="number" step="0.1" min="0.2" class="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-sky-300 font-mono text-center part-W" value="${part.dimensions.W}">
                </div>
                <div>
                    <span class="text-slate-400 block text-[9px]">Cao H (m):</span>
                    <input type="number" step="0.1" min="0.2" class="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-sky-300 font-mono text-center part-H" value="${part.dimensions.H}">
                </div>
            </div>
            <div class="grid grid-cols-3 gap-1 text-[10px]">
                <div>
                    <span class="text-slate-400 block text-[9px]">Dọc X (m):</span>
                    <input type="number" step="0.05" class="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-white font-mono text-center part-pos-x" value="${part.pos.x.toFixed(2)}">
                </div>
                <div>
                    <span class="text-slate-400 block text-[9px]">Cao Y (m):</span>
                    <input type="number" step="0.05" class="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-white font-mono text-center part-pos-y" value="${part.pos.y.toFixed(2)}">
                </div>
                <div>
                    <span class="text-slate-400 block text-[9px]">Ngang Z (m):</span>
                    <input type="number" step="0.05" class="w-full bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-white font-mono text-center part-pos-z" value="${part.pos.z.toFixed(2)}">
                </div>
            </div>
            <div class="flex items-center justify-between gap-1 pt-1 border-t border-slate-800 text-[10px]">
                <div class="flex items-center gap-1 text-slate-300">
                    <span>Xoay:</span>
                    <input type="range" min="-180" max="180" step="5" class="w-16 accent-amber-400 part-rot-y" value="${part.rot.y || 0}">
                    <span class="font-mono text-amber-300 w-8 text-right part-rot-val">${part.rot.y || 0}°</span>
                </div>
                <div class="flex items-center gap-1">
                    <button type="button" class="px-1.5 py-0.5 rounded bg-sky-950 hover:bg-sky-900 text-sky-300 border border-sky-600/50 text-[9px] font-bold part-snap-deck" title="Tự động đặt kiện tiếp xúc sát mặt sàn container">
                        🧲 Snap sàn
                    </button>
                    <button type="button" class="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 text-[9px] font-bold part-center" title="Căn thẳng trục giữa X và Z">
                        🎯 Căn giữa
                    </button>
                </div>
            </div>
        `;

        partCard.querySelector('.part-name').addEventListener('input', (e) => {
            part.name = e.target.value.trim() || `Kiện #${idx + 1}`;
        });
        partCard.querySelector('.part-mass').addEventListener('input', (e) => {
            part.massT = parseFloat(e.target.value) || 0.1;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-color').addEventListener('input', (e) => {
            part.color = e.target.value;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-L').addEventListener('input', (e) => {
            part.dimensions.L = parseFloat(e.target.value) || 0.5;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-W').addEventListener('input', (e) => {
            part.dimensions.W = parseFloat(e.target.value) || 0.5;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-H').addEventListener('input', (e) => {
            part.dimensions.H = parseFloat(e.target.value) || 0.5;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-pos-x').addEventListener('input', (e) => {
            part.pos.x = parseFloat(e.target.value) || 0;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-pos-y').addEventListener('input', (e) => {
            part.pos.y = parseFloat(e.target.value) || 0;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-pos-z').addEventListener('input', (e) => {
            part.pos.z = parseFloat(e.target.value) || 0;
            updateAssembly3DPreview();
        });
        const rotRange = partCard.querySelector('.part-rot-y');
        const rotVal = partCard.querySelector('.part-rot-val');
        rotRange.addEventListener('input', (e) => {
            const r = parseInt(e.target.value, 10) || 0;
            part.rot.y = r;
            if (rotVal) rotVal.textContent = `${r}°`;
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-snap-deck').addEventListener('click', () => {
            assemblyEngine.snapPartToDeck(part.id);
            rerender();
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-center').addEventListener('click', () => {
            assemblyEngine.centerPart(part.id);
            rerender();
            updateAssembly3DPreview();
        });
        partCard.querySelector('.part-delete').addEventListener('click', () => {
            assemblyEngine.removePart(part.id);
            rerender();
            updateAssembly3DPreview();
        });

        container.appendChild(partCard);
    });
}
