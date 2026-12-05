// @purpose: Cho phép người dùng tự xóa toàn bộ dữ liệu nâng hạ & tài khoản Firebase Auth (tuân thủ dữ liệu cá nhân PRODUCTION)
import { deleteUser, getAuth } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, limit, query } from 'firebase/firestore';
import { createWorkspaceSubModal } from './workspace_views.js';

const USER_COLLECTIONS = ['liftPlans', 'equipment', 'customCargos'];

export async function purgeUserOwnedFirestoreData(db, uid) {
  if (!db || !uid) return 0;
  let deleted = 0;
  for (const col of USER_COLLECTIONS) {
    const snap = await getDocs(query(collection(db, 'users', uid, col), limit(200)));
    for (const item of snap.docs) {
      await deleteDoc(doc(db, 'users', uid, col, item.id));
      deleted += 1;
    }
  }
  return deleted;
}

export async function deleteMyAccountAndData({ db, auth = getAuth(), uid }) {
  const user = auth?.currentUser;
  if (!user) throw new Error('No active authenticated user.');
  await purgeUserOwnedFirestoreData(db, uid || user.uid);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(`lp-user-rigs-migrated:${uid || user.uid}`);
      localStorage.removeItem('lp-user-rigs');
    }
  } catch { /* ignore storage restrictions */ }
  await deleteUser(user);
}

export function openDeleteAccountConfirmModal({ backdrop, db, profile, lang, onDeleted, onError }) {
  const isVi = lang === 'vi';
  const html = `<section class="saas-workspace-form" role="dialog" aria-modal="true" aria-labelledby="saas-del-acc-title">
    <button type="button" data-del-close class="saas-workspace-close" aria-label="Close">×</button>
    <span class="saas-workspace-kicker">PRIVACY &amp; ACCOUNT</span>
    <h3 id="saas-del-acc-title">${isVi ? 'Xóa vĩnh viễn tài khoản & dữ liệu?' : 'Permanently delete account & data?'}</h3>
    <p>${isVi
      ? 'Toàn bộ phương án nâng, kho thiết bị cá nhân, kiện 3D tự tạo và tài khoản đăng nhập của bạn sẽ bị xóa vĩnh viễn và không thể khôi phục.'
      : 'All your saved lift plans, personal rigging gear, custom 3D cargos, and sign-in account will be permanently deleted.'}</p>
    <div class="saas-workspace-form-error" data-del-error hidden></div>
    <div class="saas-workspace-form-actions">
      <button type="button" data-del-close>${isVi ? 'Giữ lại' : 'Cancel'}</button>
      <button type="button" class="is-danger" data-del-confirm>${isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}</button>
    </div>
  </section>`;

  const { layer, close } = createWorkspaceSubModal(backdrop, {
    html,
    closeSelector: '[data-del-close]',
    initialFocusSelector: '[data-del-close]'
  });

  const confirmBtn = layer.querySelector('[data-del-confirm]');
  const errEl = layer.querySelector('[data-del-error]');
  confirmBtn?.addEventListener('click', async () => {
    confirmBtn.disabled = true;
    try {
      await deleteMyAccountAndData({ db, uid: profile?.uid });
      close();
      onDeleted?.();
    } catch (error) {
      console.error('❌ [ACCOUNT - DELETE]: Không thể tự xóa tài khoản', error);
      const needsRecent = error?.code === 'auth/requires-recent-login';
      const msg = needsRecent
        ? (isVi ? 'Vì bảo mật, hãy đăng xuất rồi đăng nhập lại trước khi xóa tài khoản.' : 'For security, sign out and sign in again before deleting your account.')
        : (error?.message || (isVi ? 'Không thể xóa tài khoản lúc này.' : 'Unable to delete account right now.'));
      if (errEl) { errEl.hidden = false; errEl.textContent = msg; }
      confirmBtn.disabled = false;
      onError?.(msg);
    }
  });
}
