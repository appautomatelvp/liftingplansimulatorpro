// @purpose: Tạo, thu hồi và mở đường dẫn Chia Sẻ Xem Trước 3D Chỉ Đọc (/share/:id) trên Firestore sharedPlans/{shareId}, lọc sạch PII và hỗ trợ tạo bản sao chỉnh sửa
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { prepareFirestorePayload } from '../utils/firestoreSanitize.js';

export const MAX_SHARE_SNAPSHOT_BYTES = 48 * 1024;
const SHARE_ID_RE = /^[a-zA-Z0-9_-]{8,32}$/;
const PII_KEYS = new Set(['email', 'phone', 'authorEmail', 'deviceFingerprint', 'token', 'password']);

export function parseShareIdFromPath(pathname = '') {
  const m = String(pathname || '').match(/^\/share\/([a-zA-Z0-9_-]{8,32})\/?$/);
  return m ? m[1] : null;
}

export function generateShareId() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = 'sl3d_';
  for (let i = 0; i < 10; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function stripPiiDeep(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(stripPiiDeep);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (PII_KEYS.has(k)) continue;
    out[k] = stripPiiDeep(v);
  }
  return out;
}

export function buildPublicSharePayload({ ownerUid, title, description = '', snapshot, customCargoDef = null }) {
  const snapStr = typeof snapshot === 'string' ? snapshot : JSON.stringify(stripPiiDeep(snapshot || {}));
  if (snapStr.length > MAX_SHARE_SNAPSHOT_BYTES) {
    throw new Error('Shared lift plan snapshot exceeds 48 KB limit.');
  }
  const cargoJson = customCargoDef ? JSON.stringify(stripPiiDeep(customCargoDef)) : '';
  return prepareFirestorePayload({
    ownerUid: String(ownerUid || ''),
    active: true,
    title: String(title || 'SafeLift3D Shared Lift Plan').trim().slice(0, 100),
    description: String(description || '').trim().slice(0, 300),
    snapshot: snapStr,
    customCargoJson: cargoJson.slice(0, 24576)
  });
}

export async function createSharedPlanLink(db, profile, planInput, { origin = 'https://safelift3d.com' } = {}) {
  if (!db || !profile?.uid) throw new Error('Sign in required to create a 3D preview link.');
  const shareId = generateShareId();
  const payload = buildPublicSharePayload({ ...planInput, ownerUid: profile.uid });
  try {
    await setDoc(doc(db, 'sharedPlans', shareId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    const base = String(origin || 'https://safelift3d.com').replace(/\/$/, '');
    return { shareId, url: `${base}/share/${shareId}` };
  } catch (err) {
    console.error('❌ [SharedPlan - createSharedPlanLink]: Không tạo được link chia sẻ 3D', err);
    throw err;
  }
}

export async function readSharedPlanById(db, shareId) {
  if (!db || !SHARE_ID_RE.test(String(shareId || ''))) return null;
  try {
    const snap = await getDoc(doc(db, 'sharedPlans', String(shareId)));
    if (!snap.exists()) return null;
    const data = snap.data();
    return data?.active ? { id: snap.id, ...data } : null;
  } catch (err) {
    console.error('❌ [SharedPlan - readSharedPlanById]: Không đọc được phương án chia sẻ', err);
    return null;
  }
}

export async function revokeSharedPlan(db, shareId) {
  if (!db || !SHARE_ID_RE.test(String(shareId || ''))) return;
  try {
    await updateDoc(doc(db, 'sharedPlans', String(shareId)), { active: false, updatedAt: serverTimestamp() });
  } catch {
    await deleteDoc(doc(db, 'sharedPlans', String(shareId))).catch(() => {});
  }
}

export function mountReadOnlyShareBanner({ plan, onClone = null, lang = 'vi' } = {}) {
  if (typeof document === 'undefined' || !plan) return { dispose() {} };
  document.getElementById('safelift-share-banner')?.remove();
  const vi = lang !== 'en';
  const bar = document.createElement('div');
  bar.id = 'safelift-share-banner';
  bar.style.cssText = 'position:fixed;top:46px;left:50%;transform:translateX(-50%);z-index:900;background:#171a20;border:1px solid #f5c518;color:#f3f4f6;padding:6px 14px;border-radius:999px;display:flex;align-items:center;gap:12px;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,0.6)';
  const titleEl = document.createElement('strong');
  titleEl.textContent = `🔗 ${vi ? 'Xem chỉ đọc 3D:' : 'Read-Only 3D Preview:'} ${plan.title || 'Lift Plan'}`;
  const cloneBtn = document.createElement('button');
  cloneBtn.type = 'button';
  cloneBtn.className = 'cc-btn primary';
  cloneBtn.style.minHeight = '28px';
  cloneBtn.textContent = vi ? '📋 Tạo bản sao chỉnh sửa' : '📋 Clone to Edit';
  cloneBtn.addEventListener('click', () => {
    if (typeof onClone === 'function') onClone(plan);
    else window.location.assign('/app/');
  });
  bar.append(titleEl, cloneBtn);
  document.body.append(bar);
  return { dispose: () => bar.remove() };
}
