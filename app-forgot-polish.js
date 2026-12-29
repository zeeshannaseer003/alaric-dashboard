/* Alaric forgot-password polish — correct redirect + clearer messages */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof sb !== 'undefined' && typeof doForgot === 'function') return fn();
    if (tries > 100) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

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

  whenReady(function () {
    window.doForgot = async function () {
      try {
        if (typeof hideAuthMsg === 'function') hideAuthMsg();
      } catch (e) {}
      var emailEl = document.getElementById('fpId');
      var email = emailEl ? emailEl.value.trim() : '';
      if (!email) {
        try {
          if (typeof showAuthError === 'function') showAuthError('Enter your account email.');
        } catch (e) {}
        return;
      }
      var btn = document.getElementById('resetBtn');
      var run = async function () {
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
          if (typeof showAuthError === 'function') showAuthError(msg);
          return;
        }
        if (typeof showAuthSuccess === 'function') {
          showAuthSuccess(
            'Check your email for a reset link. Open it on this device, then set a new password. (Check spam folder too.)'
          );
        }
      };
      if (typeof withBusy === 'function' && btn) {
        await withBusy(btn, 'Sending...', 'Send Reset Link', run);
      } else {
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Sending...';
        }
        try {
          await run();
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Send Reset Link';
          }
        }
      }
    };

    try {
      var resetBtn = document.getElementById('resetBtn');
      if (resetBtn) {
        resetBtn.onclick = function (e) {
          e.preventDefault();
          window.doForgot();
        };
      }
      var fpId = document.getElementById('fpId');
      if (fpId) {
        fpId.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            window.doForgot();
          }
        });
      }
    } catch (e) {}
  });
})();
