// @purpose: CRUD đọc/lưu/nhân bản/xóa kiện hàng 3D tự tạo trong Firestore users/{uid}/customCargos/{slot} qua bộ giáp prepareFirestorePayload
import {
  collection, deleteDoc, doc, getDocs, limit, orderBy, query, runTransaction, serverTimestamp
} from 'firebase/firestore';
import { prepareFirestorePayload } from '../utils/firestoreSanitize.js';
import { computeCustomCargoMassAndCoG, validateCustomCargoDef } from '../core/CustomCargoSchema.js';
import { computeCadSolidStats, normalizeCadSolidDef } from '../core/CadSolidSchema.js';
import { recordUsageWrite } from './telemetry_usage.js';

export const MAX_CUSTOM_CARGO_BYTES = 24 * 1024;
export const DEFAULT_CUSTOM_CARGO_SLOTS = 20;

const isCadV2 = (raw) => Boolean(raw && (raw.schemaVersion === 2 || (Array.isArray(raw.blocks) && raw.blocks[0]?.dims)));

export function serializeCustomCargoRecord(rawDef, uid) {
  const v2 = isCadV2(rawDef);
  const def = v2 ? normalizeCadSolidDef(rawDef) : validateCustomCargoDef(rawDef);
  const stats = v2 ? computeCadSolidStats(def) : computeCustomCargoMassAndCoG(def);
  const payloadJson = JSON.stringify(def);
  if (payloadJson.length > MAX_CUSTOM_CARGO_BYTES) {
    throw new Error(`Custom 3D cargo exceeds ${Math.round(MAX_CUSTOM_CARGO_BYTES / 1024)} KB limit.`);
  }
  return prepareFirestorePayload({
    ownerUid: String(uid || ''),
    schemaVersion: 1,
    name: def.name,
    totalMassT: stats.totalMassT,
    L: stats.L,
    W: stats.W,
    H: stats.H,
    blockCount: def.blocks.length,
    lugCount: v2 ? def.padeyes.length : def.lugs.length,
    payloadJson
  });
}

export function parseCustomCargoRecord(record) {
  if (!record || typeof record !== 'object') return null;
  try {
    const raw = typeof record.payloadJson === 'string' ? JSON.parse(record.payloadJson) : record.def;
    return isCadV2(raw) ? normalizeCadSolidDef(raw) : validateCustomCargoDef(raw);
  } catch (err) {
    console.error('❌ [CustomCargo - parseCustomCargoRecord]: Dữ liệu kiện 3D lỗi định dạng', err);
    return null;
  }
}

export async function listCustomCargos(db, uid, maxItems = DEFAULT_CUSTOM_CARGO_SLOTS) {
  if (!db || !uid) return [];
  try {
    const q = query(
      collection(db, 'users', uid, 'customCargos'),
      orderBy('updatedAt', 'desc'),
      limit(Math.max(1, Math.min(200, Number(maxItems) || DEFAULT_CUSTOM_CARGO_SLOTS)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error('❌ [CustomCargo - listCustomCargos]: Không tải được kho kiện 3D', err);
    throw err;
  }
}

export async function saveCustomCargo(db, profile, rawDef, { existingId = null, maxSlots = DEFAULT_CUSTOM_CARGO_SLOTS } = {}) {
  const uid = profile?.uid;
  if (!db || !uid) throw new Error('Sign in required to save custom 3D cargo.');
  const base = serializeCustomCargoRecord(rawDef, uid);

  if (existingId) {
    const ref = doc(db, 'users', uid, 'customCargos', String(existingId));
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists() || snap.data().ownerUid !== uid) throw new Error('Custom 3D cargo record not found.');
      tx.update(ref, { ...base, createdAt: snap.data().createdAt, updatedAt: serverTimestamp() });
    });
    await recordUsageWrite(db, uid, {}).catch(() => {});
    return String(existingId);
  }

  const slotCap = Math.max(1, Math.min(200, Number(maxSlots) || DEFAULT_CUSTOM_CARGO_SLOTS));
  const snap = await getDocs(query(collection(db, 'users', uid, 'customCargos'), limit(slotCap)));
  const used = new Set(snap.docs.map((d) => d.id));
  const freeSlot = Array.from({ length: slotCap }, (_, i) => String(i + 1)).find((s) => !used.has(s));
  if (!freeSlot) {
    throw new Error(`Custom 3D cargo limit reached (${slotCap} slots). Delete an item or upgrade your plan.`);
  }
  const ref = doc(db, 'users', uid, 'customCargos', freeSlot);
  await runTransaction(db, async (tx) => {
    if ((await tx.get(ref)).exists()) throw new Error('Slot collision while saving custom cargo. Please retry.');
    tx.set(ref, { ...base, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  });
  await recordUsageWrite(db, uid, {}).catch(() => {});
  return freeSlot;
}

export async function deleteCustomCargo(db, uid, id) {
  if (!db || !uid || !id) return;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customCargos', String(id)));
  } catch (err) {
    console.error('❌ [CustomCargo - deleteCustomCargo]: Không xóa được kiện 3D', err);
    throw err;
  }
}
