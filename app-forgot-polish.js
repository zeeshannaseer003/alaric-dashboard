/* Alaric forgot-password — robust member recovery */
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
      '.alaric-modal-box .sub{color:#475569;margin:0 0 16px;font-size:.92rem;line-height:1.45;}' +
      '.alaric-modal-box .auth-field{margin-bottom:12px;}' +
      '.alaric-modal-box label{display:block;font-weight:600;font-size:.85rem;margin-bottom:6px;color:#334155;}' +
      '.alaric-modal-box input{width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px;}' +
      '.alaric-modal-msg{color:#b91c1c;font-size:.88rem;min-height:1.2em;margin:8px 0;}' +
      '.alaric-modal-box .btn{background:#2563eb;color:#fff;border:0;border-radius:12px;padding:12px 16px;font-weight:600;cursor:pointer;font-size:1rem;}' +
      '.alaric-modal-box .btn:disabled{opacity:.6;cursor:not-allowed;}' +
      '.forgot-ok{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:12px;padding:12px 14px;margin-top:12px;font-size:.9rem;line-height:1.45;display:none;}' +
      '.forgot-ok.show{display:block;}';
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

  function showMsg(kind, text) {
    try {
      if (kind === 'err' && typeof showAuthError === 'function') return showAuthError(text);
      if (kind === 'ok' && typeof showAuthSuccess === 'function') return showAuthSuccess(text);
    } catch (e) {}
    alert(text);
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
    w.innerHTML =
      '<div class="alaric-modal-box">' +
      '<h2>Set a new password</h2>' +
      '<p class="sub">Choose a new password (8+ characters, a number, and a symbol).</p>' +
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
    setTimeout(function () {
      var el = document.getElementById('newPw');
      if (el) el.focus();
    }, 100);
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
      if (typeof sb === 'undefined' || !sb.auth) {
        msg.textContent = 'Not connected. Refresh the page and open the email link again.';
        return;
      }
      save.disabled = true;
      save.textContent = 'Saving...';
      try {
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
        showMsg('ok', 'Password updated. Please log in with your new password.');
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
        msg.textContent = (err && err.message) || 'Something went wrong. Open the email link again.';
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
    if (!email || email.indexOf('@') < 0) {
      showMsg('err', 'Enter a valid account email.');
      if (emailEl) emailEl.focus();
      return;
    }
    if (typeof sb === 'undefined' || !sb.auth) {
      showMsg('err', 'Still connecting… wait 2 seconds and try again.');
      return;
    }
    var btn = document.getElementById('resetBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Sending...';
    }
    var old = document.getElementById('forgotOkBox');
    if (old) old.remove();
    try {
      var res = await sb.auth.resetPasswordForEmail(email, { redirectTo: siteOrigin() });
      if (res.error) {
        var msg = res.error.message || 'Could not send reset email.';
        var code = res.error.code || res.error.status || '';
        var low = String(msg).toLowerCase();
        if (low.indexOf('rate') >= 0 || code === 429 || String(code).indexOf('rate') >= 0) {
          msg = 'Please wait about 1 minute before requesting another reset email. (Security limit)';
        } else if (low.indexOf('redirect') >= 0) {
          msg = 'Reset URL not allowed. Admin must set Site URL to https://alarichealthservices.org in Supabase.';
        } else {
          try {
            if (typeof friendlyAuthError === 'function') msg = friendlyAuthError(msg);
          } catch (e) {}
        }
        showMsg('err', msg);
        return;
      }
      showMsg(
        'ok',
        'Reset email sent (if this email has an account). Check inbox and Spam/Junk. Open the link on this device.'
      );
      var box = document.createElement('div');
      box.id = 'forgotOkBox';
      box.className = 'forgot-ok show';
      box.innerHTML =
        '<b>Next steps</b><br>1) Open the email from Supabase / Alaric<br>2) Click the reset link<br>3) Set your new password on this site<br><br>No email after 2–3 minutes? Check spam, wait 1 minute, then try once more.';
      var form = document.getElementById('forgotForm');
      if (form) form.appendChild(box);
    } catch (err) {
      var em = (err && err.message) || 'Network error. Check connection and try again.';
      var low2 = String(em).toLowerCase();
      if (low2.indexOf('rate') >= 0 || low2.indexOf('429') >= 0) {
        em = 'Please wait about 1 minute before requesting another reset email.';
      }
      showMsg('err', em);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Send Reset Link';
      }
    }
  }

  window.doForgot = doForgotFixed;

  function bindForgotUi() {
    var resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
      var neu = resetBtn.cloneNode(true);
      resetBtn.parentNode.replaceChild(neu, resetBtn);
      neu.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        doForgotFixed();
      });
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

  async function handleRecoveryFromUrl() {
    if (!isRecoveryUrl()) return;
    if (typeof sb === 'undefined' || !sb.auth) return;
    try {
      await sb.auth.getSession();
    } catch (e) {}
    showRecoveryModal();
  }

  function watchAuth() {
    try {
      if (typeof sb === 'undefined' || !sb.auth) return false;
      sb.auth.onAuthStateChange(function (event) {
        if (event === 'PASSWORD_RECOVERY') showRecoveryModal();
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
        handleRecoveryFromUrl();
        setTimeout(handleRecoveryFromUrl, 500);
        setTimeout(handleRecoveryFromUrl, 1500);
        return;
      }
      if (tries < 100) setTimeout(waitSb, 100);
    })();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
