/* Alaric forgot-password — full member-side fix */
(function () {
  function siteOrigin() {
    try {
      if (location.hostname.indexOf('alarichealthservices.org') >= 0) {
        return 'https://alarichealthservices.org/';
      }
      return window.location.origin + (window.location.pathname || '/');
    } catch (e) {
      return 'https://alarichealthservices.org/';
    }
  }

  function injectModalCss() {
    if (document.getElementById('alaric-forgot-css')) return;
    var s = document.createElement('style');
    s.id = 'alaric-forgot-css';
    s.textContent =
      '.alaric-modal{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;}' +
      '.alaric-modal-box{background:#fff;color:#0f172a;border-radius:16px;padding:24px;max-width:400px;width:100%;box-shadow:0 20px 50px rgba(15,23,42,.25);font-family:"DM Sans",system-ui,sans-serif;}' +
      '.alaric-modal-box h2{margin:0 0 8px;font-size:1.25rem;color:#0f172a;}' +
      '.alaric-modal-box .sub{color:#475569;margin:0 0 16px;font-size:.92rem;}' +
      '.alaric-modal-box .auth-field{margin-bottom:12px;}' +
      '.alaric-modal-box label{display:block;font-weight:600;font-size:.85rem;margin-bottom:6px;color:#334155;}' +
      '.alaric-modal-box input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px;}' +
      '.alaric-modal-msg{color:#b91c1c;font-size:.88rem;min-height:1.2em;margin:8px 0;}' +
      '.alaric-modal-box .btn{background:#2563eb;color:#fff;border:0;border-radius:12px;padding:12px 16px;font-weight:600;cursor:pointer;font-size:1rem;}' +
      '.alaric-modal-box .btn:disabled{opacity:.6;cursor:not-allowed;}';
    document.head.appendChild(s);
  }

  function isRecoveryUrl() {
    try {
      var h = window.location.hash || '';
      var s = window.location.search || '';
      if (/type=recovery/i.test(h) || /type=recovery/i.test(s)) return true;
      if (/access_token=/i.test(h) && /type=recovery/i.test(h)) return true;
    } catch (e) {}
    return false;
  }

  function clearRecoveryHash() {
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname || '/');
      }
    } catch (e) {}
  }

  function strongOk(pw) {
    if (typeof isStrongPassword === 'function') return isStrongPassword(pw);
    return pw && pw.length >= 8 && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
  }

  function showRecoveryModal() {
    injectModalCss();
    if (document.getElementById('recoveryModal')) return;

    try {
      var app = document.getElementById('app');
      var auth = document.getElementById('authScreen');
      if (app) app.classList.remove('show');
      if (auth) auth.classList.remove('hide');
    } catch (e) {}

    var w = document.createElement('div');
    w.id = 'recoveryModal';
    w.className = 'alaric-modal';
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-modal', 'true');
    w.setAttribute('aria-label', 'Set a new password');
    w.innerHTML =
      '<div class="alaric-modal-box">' +
      '<h2>Set a new password</h2>' +
      '<p class="sub">Choose a new password for your account. Use 8+ characters, a number, and a symbol.</p>' +
      '<div class="auth-field"><label for="newPw">New password</label>' +
      '<input id="newPw" type="password" autocomplete="new-password" placeholder="New password"></div>' +
      '<div class="auth-field"><label for="newPw2">Confirm password</label>' +
      '<input id="newPw2" type="password" autocomplete="new-password" placeholder="Confirm password"></div>' +
      '<p id="newPwMsg" class="alaric-modal-msg"></p>' +
      '<button type="button" class="btn" id="newPwSave" style="width:100%">Save password</button>' +
      '</div>';
    document.body.appendChild(w);

    var msg = document.getElementById('newPwMsg');
    var save = document.getElementById('newPwSave');
    var focusEl = document.getElementById('newPw');
    if (focusEl) setTimeout(function () { focusEl.focus(); }, 100);

    save.onclick = async function () {
      var pw = (document.getElementById('newPw') || {}).value || '';
      var pw2 = (document.getElementById('newPw2') || {}).value || '';
      msg.textContent = '';
      if (!strongOk(pw)) {
        msg.textContent = 'Password needs 8+ characters, a number, and a symbol.';
        return;
      }
      if (pw !== pw2) {
        msg.textContent = 'Passwords do not match.';
        return;
      }
      save.disabled = true;
      save.textContent = 'Saving...';
      try {
        if (typeof sb === 'undefined' || !sb.auth) {
          msg.textContent = 'Connection not ready. Refresh and try the email link again.';
          return;
        }
        var r = await sb.auth.updateUser({ password: pw });
        if (r.error) {
          var em = r.error.message || 'Could not update password.';
          try {
            if (typeof friendlyAuthError === 'function') em = friendlyAuthError(em);
          } catch (e) {}
          msg.textContent = em;
          return;
        }
        clearRecoveryHash();
        w.remove();
        try {
          if (typeof toast === 'function') toast('Password updated. Please log in.');
        } catch (e) {}
        try {
          if (typeof showAuthSuccess === 'function') {
            showAuthSuccess('Password updated. Log in with your new password.');
          }
        } catch (e) {}
        try {
          if (typeof showAuthPanel === 'function') showAuthPanel('login');
        } catch (e) {}
        try {
          await sb.auth.signOut({ scope: 'local' });
        } catch (e) {}
        try {
          if (typeof resetSession === 'function') resetSession();
        } catch (e) {}
      } catch (err) {
        msg.textContent = (err && err.message) || 'Something went wrong. Try the link again.';
      } finally {
        save.disabled = false;
        save.textContent = 'Save password';
      }
    };
  }

  window.showRecoveryModal = showRecoveryModal;

  async function doForgotFixed() {
    injectModalCss();
    try {
      if (typeof hideAuthMsg === 'function') hideAuthMsg();
    } catch (e) {}

    var emailEl = document.getElementById('fpId');
    var email = emailEl ? String(emailEl.value || '').trim() : '';
    if (!email) {
      try {
        if (typeof showAuthError === 'function') showAuthError('Enter your account email.');
      } catch (e) {}
      return;
    }

    if (typeof sb === 'undefined' || !sb.auth) {
      try {
        if (typeof showAuthError === 'function') {
          showAuthError('Not connected yet. Wait a second and try again.');
        }
      } catch (e) {}
      return;
    }

    var btn = document.getElementById('resetBtn');
    var setBusy = function (on) {
      if (!btn) return;
      btn.disabled = !!on;
      btn.textContent = on ? 'Sending...' : 'Send Reset Link';
    };

    setBusy(true);
    try {
      var res = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: siteOrigin()
      });
      if (res.error) {
        var msg = res.error.message || 'Could not send reset email.';
        try {
          if (typeof friendlyAuthError === 'function') msg = friendlyAuthError(msg);
        } catch (e) {}
        var low = String(msg).toLowerCase();
        if (low.indexOf('rate') >= 0) {
          msg = 'Too many reset emails. Wait a few minutes and try again.';
        }
        if (low.indexOf('redirect') >= 0) {
          msg = 'Reset link setup incomplete. Admin must add the site URL in Supabase Auth settings.';
        }
        if (typeof showAuthError === 'function') showAuthError(msg);
        else alert(msg);
        return;
      }
      var ok =
        'If an account exists for this email, a reset link was sent. Open the link on this device (check spam). Then set a new password.';
      if (typeof showAuthSuccess === 'function') showAuthSuccess(ok);
      else alert(ok);
    } catch (err) {
      var em = (err && err.message) || 'Network error. Try again.';
      if (typeof showAuthError === 'function') showAuthError(em);
      else alert(em);
    } finally {
      setBusy(false);
    }
  }

  window.doForgot = doForgotFixed;

  function bindForgotUi() {
    var resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      resetBtn.onclick = function (e) {
        e.preventDefault();
        doForgotFixed();
      };
    }
    var fpId = document.getElementById('fpId');
    if (fpId) {
      fpId.onkeydown = function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          doForgotFixed();
        }
      };
    }
    var forgotLink = document.getElementById('forgotLink');
    if (forgotLink) {
      forgotLink.onclick = function (e) {
        e.preventDefault();
        try {
          if (typeof showAuthPanel === 'function') showAuthPanel('forgot');
          else {
            var lf = document.getElementById('loginForm');
            var ff = document.getElementById('forgotForm');
            var tabs = document.getElementById('authTabs');
            if (lf) lf.style.display = 'none';
            if (ff) ff.style.display = '';
            if (tabs) tabs.style.display = 'none';
          }
        } catch (err) {}
      };
    }
    var back = document.getElementById('backToLogin');
    if (back) {
      back.onclick = function (e) {
        e.preventDefault();
        try {
          if (typeof showAuthPanel === 'function') showAuthPanel('login');
        } catch (err) {}
      };
    }
  }

  function watchAuth() {
    try {
      if (typeof sb === 'undefined' || !sb.auth) return false;
      sb.auth.onAuthStateChange(function (event) {
        if (event === 'PASSWORD_RECOVERY') {
          showRecoveryModal();
        }
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  function boot() {
    injectModalCss();
    bindForgotUi();

    var tries = 0;
    (function waitSb() {
      tries++;
      bindForgotUi();
      if (typeof sb !== 'undefined' && sb.auth) {
        window.doForgot = doForgotFixed;
        window.showRecoveryModal = showRecoveryModal;
        watchAuth();
        if (isRecoveryUrl()) {
          setTimeout(showRecoveryModal, 400);
          setTimeout(function () {
            if (!document.getElementById('recoveryModal')) showRecoveryModal();
          }, 1200);
        }
        return;
      }
      if (tries < 80) setTimeout(waitSb, 100);
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
