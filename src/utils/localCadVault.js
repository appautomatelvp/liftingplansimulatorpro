// @purpose: Lưu trữ bền vững file 3D nặng (.GLB/.OBJ/.STL) do người dùng upload bằng IndexedDB nội bộ trình duyệt (0 đồng, chống tràn localStorage 5MB)

const DB_NAME = 'safelift3d_cad_vault_v1';
const STORE_NAME = 'models';
const DB_VERSION = 1;
const MAX_FILE_BYTES = 35 * 1024 * 1024; // 35 MB safety cap per local CAD asset

const _memoryFallback = new Map();

function hasIndexedDb() {
  return typeof indexedDB !== 'undefined' && typeof indexedDB.open === 'function';
}

function openVaultDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function runTx(mode, fn) {
  return openVaultDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB transaction failed'));
    tx.oncomplete = () => db.close();
  }));
}

export async function listLocalCadFiles() {
  try {
    const rows = hasIndexedDb() ? await runTx('readonly', (s) => s.getAll()) : [..._memoryFallback.values()];
    return rows
      .map(({ id, name, format, sizeBytes, updatedAt, meta }) => ({ id, name, format, sizeBytes, updatedAt, meta }))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch (err) {
    console.error('❌ [LocalCadVault - listLocalCadFiles]: Không đọc được kho CAD nội bộ', err);
    return [];
  }
}

export async function saveLocalCadFile({ id, name, format = 'glb', data, meta = {}, maxFiles = 15 } = {}) {
  const cleanName = String(name || 'custom-model.glb').trim().slice(0, 96);
  const sizeBytes = Number(data?.byteLength ?? data?.size ?? (typeof data === 'string' ? data.length : 0));
  if (!data || sizeBytes <= 0) throw new Error('CAD file payload is empty.');
  if (sizeBytes > MAX_FILE_BYTES) throw new Error('CAD file exceeds 35 MB local vault limit.');

  const existing = await listLocalCadFiles();
  const recordId = String(id || `cad_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const isUpdate = existing.some((r) => r.id === recordId);
  const limitCap = Math.max(1, Number(maxFiles) || 15);
  if (!isUpdate && existing.length >= limitCap) {
    throw new Error(`Local CAD Vault limit reached (${limitCap} files). Delete an older file first.`);
  }

  const record = {
    id: recordId,
    name: cleanName,
    format: String(format || 'glb').toLowerCase().slice(0, 8),
    sizeBytes,
    data,
    meta: meta && typeof meta === 'object' ? { ...meta } : {},
    updatedAt: Date.now()
  };

  try {
    if (hasIndexedDb()) await runTx('readwrite', (s) => s.put(record));
    else _memoryFallback.set(recordId, record);
    return { id: recordId, name: record.name, format: record.format, sizeBytes, updatedAt: record.updatedAt };
  } catch (err) {
    console.error('❌ [LocalCadVault - saveLocalCadFile]: Không lưu được file CAD vào IndexedDB', err);
    throw err;
  }
}

export async function loadLocalCadFile(id) {
  if (!id) return null;
  try {
    return hasIndexedDb() ? (await runTx('readonly', (s) => s.get(String(id)))) || null : (_memoryFallback.get(String(id)) || null);
  } catch (err) {
    console.error('❌ [LocalCadVault - loadLocalCadFile]: Không nạp được file CAD từ IndexedDB', err);
    return null;
  }
}

export async function deleteLocalCadFile(id) {
  if (!id) return;
  try {
    if (hasIndexedDb()) await runTx('readwrite', (s) => s.delete(String(id)));
    else _memoryFallback.delete(String(id));
  } catch (err) {
    console.error('❌ [LocalCadVault - deleteLocalCadFile]: Không xóa được file CAD khỏi IndexedDB', err);
    throw err;
  }
}

export async function clearLocalCadVault() {
  if (hasIndexedDb()) await runTx('readwrite', (s) => s.clear());
  else _memoryFallback.clear();
}
