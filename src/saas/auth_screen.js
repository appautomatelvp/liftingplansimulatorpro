import { saasT } from './i18n.js';
import { AUTH_COPY as COPY, consumeRateLimit, messageFor } from './auth_rate_limit.js';
import { openDeveloperContact } from './contact_dialog.js';
import { isGmailAddress } from './gmail_gate_and_visits.js';
const TERMS_FLAG = 'safelift.terms.accepted.v1';
const IS_EMULATOR = Boolean(import.meta.env?.DEV && import.meta.env?.VITE_USE_EMULATORS === 'true');

export { consumeRateLimit, messageFor };

function renderBrandLockup(activeLang = 'en') {
  const homeHref = activeLang === 'vi' ? '/vi/' : '/';
  return `<div class="saas-auth-brand"><a href="${homeHref}" class="saas-brand-lockup" style="text-decoration:none;color:inherit;cursor:pointer" title="SafeLift3D Home"><img class="saas-brand-icon" src="/safelift3d-icons/branding/app-icon.png" alt="SafeLift3D"><div class="saas-brand-wordmark"><strong>SAFELIFT<span>3D</span></strong><small>HEAVY RIGGING &amp; LIFT PLANNER</small></div></a></div>`;
}

export function restoreAuthActions(root, mode, copy) {
  const submit = root.querySelector('.saas-primary-button');
  if (submit) {
    submit.disabled = false;
    submit.textContent = mode === 'create' ? copy.create : copy.signIn;
  }
  const google = root.querySelector('[data-action="google"]');
  if (google) google.disabled = false;
}

export function mountAuthScreen(container, { lang, configured, actions, onLanguageChange }) {
  let mode = 'sign-in';
  let busy = false;
  let countdown = 0;
  let countdownTimer = null;
  let pendingVerification = null;
  let resendCountdown = 0;
  let resendTimer = null;
  const root = document.createElement('section');
  root.className = 'saas-auth-screen';
  root.setAttribute('aria-labelledby', 'saas-auth-title');
  container.replaceChildren(root);

  const render = () => {
    const copy = COPY[lang()] || COPY.en;
    if (pendingVerification) {
      const resendLabel = resendCountdown > 0
        ? copy.verifyResendCooldown.replace('{seconds}', resendCountdown)
        : copy.verifyResend;
      root.innerHTML = `
      <div class="saas-auth-card">
        ${renderBrandLockup(lang())}
        <button class="saas-language-button" type="button" data-action="language">${copy.toggle}</button>
        <div class="saas-auth-kicker">${saasT('authVerifyKicker', null, lang())}</div>
        <h1 id="saas-auth-title">${copy.verifyPendingTitle}</h1>
        <p class="saas-auth-subtitle">${copy.verifyPendingSubtitle.replace('{email}', String(pendingVerification.email || '').replace(/[<>&"']/g, ''))}</p>
        <div class="saas-auth-status" role="status" aria-live="polite"></div>
        <div class="saas-auth-form">
          <button class="saas-primary-button" type="button" data-action="verify-check" ${busy ? 'disabled' : ''}>${busy ? copy.working : copy.verifyCheck}</button>
          <button class="saas-secondary-button" type="button" data-action="verify-resend" ${busy || resendCountdown > 0 ? 'disabled' : ''}>${resendLabel}</button>
        </div>
        <div class="saas-auth-links">
          <button type="button" data-action="verify-signout">${copy.verifySignOut}</button>
        </div>
        <div class="saas-auth-footer"><span>Below-the-Hook 3D · Engineering Reference Simulator</span><small>${copy.developer}</small><button type="button" class="saas-auth-contact-btn" data-action="contact-developer">${copy.contactCta}</button></div>
      </div>`;

      root.querySelector('[data-action="language"]')?.addEventListener('click', () => onLanguageChange());
      root.querySelector('[data-action="contact-developer"]')?.addEventListener('click', () => openDeveloperContact());
      root.querySelector('[data-action="verify-check"]')?.addEventListener('click', async () => {
        if (busy) return;
        busy = true;
        const checkBtn = root.querySelector('[data-action="verify-check"]');
        const resendBtn = root.querySelector('[data-action="verify-resend"]');
        if (checkBtn) { checkBtn.disabled = true; checkBtn.textContent = (COPY[lang()] || COPY.en).working; }
        if (resendBtn) resendBtn.disabled = true;
        try {
          const verified = await pendingVerification.onCheckVerified();
          if (!verified) showStatus((COPY[lang()] || COPY.en).verifyNotYet, true);
        } catch (error) { showStatus(messageFor(error, COPY[lang()] || COPY.en), true); }
        finally {
          busy = false;
          const activeCopy = COPY[lang()] || COPY.en;
          if (checkBtn) { checkBtn.disabled = false; checkBtn.textContent = activeCopy.verifyCheck; }
          if (resendBtn) resendBtn.disabled = resendCountdown > 0;
        }
      });
      root.querySelector('[data-action="verify-resend"]')?.addEventListener('click', async () => {
        if (busy || resendCountdown > 0) return;
        busy = true;
        const checkBtn = root.querySelector('[data-action="verify-check"]'), resendBtn = root.querySelector('[data-action="verify-resend"]');
        if (checkBtn) checkBtn.disabled = true;
        if (resendBtn) resendBtn.disabled = true;
        try {
          await pendingVerification.onResend();
          startResendCooldown(60);
          showStatus((COPY[lang()] || COPY.en).verifyResent, false);
        } catch (error) { showStatus(messageFor(error, COPY[lang()] || COPY.en), true); }
        finally {
          busy = false;
          const activeCopy = COPY[lang()] || COPY.en;
          if (checkBtn) checkBtn.disabled = false;
          if (resendBtn) {
            resendBtn.disabled = resendCountdown > 0;
            resendBtn.textContent = resendCountdown > 0 ? activeCopy.verifyResendCooldown.replace('{seconds}', resendCountdown) : activeCopy.verifyResend;
          }
        }
      });
      root.querySelector('[data-action="verify-signout"]')?.addEventListener('click', () => { pendingVerification?.onSignOut?.(); });
      return;
    }
    root.innerHTML = `
      <div class="saas-auth-card">
        ${renderBrandLockup(lang())}
        <button class="saas-language-button" type="button" data-action="language">${copy.toggle}</button>
        <div class="saas-auth-kicker">${saasT('authWorkspaceKicker', null, lang())}</div>
        <h1 id="saas-auth-title">${copy.title}</h1>
        <p class="saas-auth-subtitle">${copy.subtitle}</p>
        <div class="saas-admin-notice" role="note" style="margin-bottom:10px;font-size:12px;">🔐 ${saasT('saasGmailGateBadge', null, lang())}</div>
        ${configured ? `
          <form class="saas-auth-form" novalidate>
            ${mode === 'create' ? `<label>${copy.name}<input name="displayName" type="text" autocomplete="name" maxlength="100" required></label>` : ''}
            <label>${copy.email}<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
            <label>${copy.password}<input name="password" type="password" autocomplete="${mode === 'create' ? 'new-password' : 'current-password'}" minlength="6" required></label>
            <label class="saas-auth-consent"><input type="checkbox" name="acceptTerms"><span>${copy.termsAgree}</span></label>
            <div class="saas-auth-status" role="status" aria-live="polite"></div>
            <button class="saas-primary-button" type="submit" ${busy ? 'disabled' : ''}>${busy ? copy.working : (mode === 'create' ? copy.create : copy.signIn)}</button>
          </form>
          <button class="saas-google-button" type="button" data-action="google" ${busy ? 'disabled' : ''}><span aria-hidden="true">G</span>${copy.google}</button>
          <div class="saas-auth-links">
            ${mode === 'sign-in' ? `<button type="button" data-action="reset">${copy.forgot}</button>` : ''}
            <button type="button" data-action="mode">${mode === 'create' ? copy.switchSignIn : copy.switchCreate}</button>
          </div>
        ` : `<div class="saas-config-notice" role="alert">${copy.config}<code>VITE_FIREBASE_API_KEY · VITE_FIREBASE_AUTH_DOMAIN · VITE_FIREBASE_PROJECT_ID · VITE_FIREBASE_APP_ID · VITE_FIREBASE_APPCHECK_SITE_KEY</code></div>`}
        <div class="saas-auth-footer"><span>Below-the-Hook 3D · Engineering Reference Simulator</span><small>${copy.developer}</small><button type="button" class="saas-auth-contact-btn" data-action="contact-developer">${copy.contactCta}</button></div>
      </div>`;

    root.querySelector('[data-action="language"]')?.addEventListener('click', () => onLanguageChange());
    root.querySelector('[data-action="contact-developer"]')?.addEventListener('click', () => openDeveloperContact());
    root.querySelector('[data-action="mode"]')?.addEventListener('click', () => { mode = mode === 'create' ? 'sign-in' : 'create'; render(); });
    root.querySelector('[data-action="google"]')?.addEventListener('click', () => {
      const box = root.querySelector('.saas-auth-consent input');
      const accepted = Boolean(box && box['checked']) || (typeof localStorage !== 'undefined' && localStorage.getItem(TERMS_FLAG) === '1');
      if (!accepted) return showStatus(copy.termsRequired, true);
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(TERMS_FLAG, '1'); } catch {}
      run('google', () => actions.google());
    });
    root.querySelector('[data-action="reset"]')?.addEventListener('click', async () => {
      const email = root.querySelector('[name="email"]')?.value.trim();
      if (!email) return showStatus(copy.emailRequired, true);
      await run('reset', () => actions.reset(email), copy.verifyEmail);
    });
    root.querySelector('form')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const email = String(form.get('email') || '').trim();
      const password = String(form.get('password') || '');
      const displayName = String(form.get('displayName') || '').trim();
      if (mode === 'create') {
        if (!form.get('acceptTerms')) return showStatus(copy.termsRequired, true);
        if (!IS_EMULATOR && !isGmailAddress(email)) return showStatus(copy.gmailRequired, true);
        try { if (typeof localStorage !== 'undefined') localStorage.setItem(TERMS_FLAG, '1'); } catch {}
        run('create', () => actions.create(email, password, displayName), copy.accountCreated);
      } else run('sign-in', () => actions.signIn(email, password));
    });
  };

  function showStatus(message, isError = false) {
    const status = root.querySelector('.saas-auth-status');
    if (status) {
      status.textContent = message;
      status.classList.toggle('is-error', isError);
    }
  }

  async function run(action, operation, successMessage) {
    if (busy || countdown > 0) return;
    const copy = COPY[lang()] || COPY.en;
    try {
      consumeRateLimit(action);
      busy = true; render();
      await operation();
      if (successMessage) showStatus(successMessage, false);
    } catch (error) {
      if (error?.message === 'rate-limit') { countdown = error.retryAfter; startCountdown(action); }
      showStatus(messageFor(error, copy), true);
    } finally { busy = false; restoreAuthActions(root, mode, COPY[lang()] || COPY.en); }
  }

  function startCountdown(action) {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
      countdown = Math.max(0, countdown - 1);
      if (countdown === 0) { clearInterval(countdownTimer); countdownTimer = null; }
      const copy = COPY[lang()] || COPY.en;
      showStatus(copy.cooldown.replace('{seconds}', countdown), true);
      const button = root.querySelector('.saas-primary-button'); if (button) button.disabled = countdown > 0;
      const google = root.querySelector('[data-action="google"]'); if (google) google.disabled = countdown > 0;
    }, 1000);
  }

  function startResendCooldown(seconds = 60) {
    if (resendTimer) clearInterval(resendTimer);
    resendCountdown = seconds;
    resendTimer = setInterval(() => {
      resendCountdown = Math.max(0, resendCountdown - 1);
      if (resendCountdown === 0) {
        clearInterval(resendTimer);
        resendTimer = null;
      }
      const btn = root.querySelector('[data-action="verify-resend"]');
      const copy = COPY[lang()] || COPY.en;
      if (btn) {
        btn.disabled = resendCountdown > 0;
        btn.textContent = resendCountdown > 0
          ? copy.verifyResendCooldown.replace('{seconds}', resendCountdown)
          : copy.verifyResend;
      }
    }, 1000);
  }

  render();
  return {
    setLanguage() { render(); },
    showVerificationPending(options) {
      pendingVerification = options;
      render();
      if (options?.initialMessage) showStatus(options.initialMessage, Boolean(options.isError));
    },
    clearVerificationPending() {
      pendingVerification = null;
      if (resendTimer) { clearInterval(resendTimer); resendTimer = null; }
      resendCountdown = 0;
      render();
    },
    showMessage(message, isError = false) { showStatus(message, isError); },
    showError(error) { showStatus(messageFor(error, COPY[lang()] || COPY.en), true); },
    dispose() {
      if (countdownTimer) clearInterval(countdownTimer);
      if (resendTimer) clearInterval(resendTimer);
      root.remove();
    }
  };
}
