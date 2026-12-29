/* Alaric accessibility — focus, skip link, live regions, labels */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (document.body && typeof render === 'function') return fn();
    if (tries > 120) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function ensureSkipLink() {
    if (document.getElementById('alaricSkip')) return;
    var a = document.createElement('a');
    a.id = 'alaricSkip';
    a.href = '#c';
    a.className = 'alaric-skip';
    a.textContent = 'Skip to main content';
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var main = document.getElementById('c');
      if (main) {
        main.setAttribute('tabindex', '-1');
        main.focus();
        try { main.scrollIntoView({ block: 'start' }); } catch (err) {}
      }
    });
    document.body.insertBefore(a, document.body.firstChild);
  }

  function ensureLiveRegion() {
    if (document.getElementById('alaricLive')) return;
    var live = document.createElement('div');
    live.id = 'alaricLive';
    live.className = 'alaric-sr-only';
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');
    document.body.appendChild(live);
  }

  function announce(msg) {
    try {
      var live = document.getElementById('alaricLive');
      if (!live) return;
      live.textContent = '';
      setTimeout(function () { live.textContent = msg; }, 50);
    } catch (e) {}
  }
  window.__alaricAnnounce = announce;

  function markLandmarks() {
    try {
      var side = document.getElementById('side');
      if (side) {
        side.setAttribute('role', 'navigation');
        side.setAttribute('aria-label', 'Main menu');
      }
      var main = document.getElementById('c');
      if (main) {
        main.setAttribute('role', 'main');
        main.id = 'c';
      }
      var app = document.getElementById('app');
      if (app) app.setAttribute('aria-label', 'Alaric dashboard');
      var auth = document.getElementById('authScreen');
      if (auth) auth.setAttribute('aria-label', 'Login or create account');
    } catch (e) {}
  }

  function enhanceAuth() {
    try {
      var err = document.getElementById('authError');
      if (err) {
        err.setAttribute('role', 'alert');
        err.setAttribute('aria-live', 'assertive');
      }
      var ok = document.getElementById('authSuccess');
      if (ok) {
        ok.setAttribute('role', 'status');
        ok.setAttribute('aria-live', 'polite');
      }
      var loginBtn = document.getElementById('loginBtn');
      if (loginBtn) loginBtn.setAttribute('aria-label', 'Log in to Alaric');
      var signupBtn = document.getElementById('signupBtn');
      if (signupBtn) signupBtn.setAttribute('aria-label', 'Create Alaric account');
    } catch (e) {}
  }

  function enhanceRendered() {
    try {
      document.querySelectorAll('.side [data-act="nav"]').forEach(function (btn) {
        var label = (btn.textContent || '').trim();
        if (label && !btn.getAttribute('aria-label')) {
          btn.setAttribute('aria-label', label);
        }
        if (btn.classList.contains('on')) {
          btn.setAttribute('aria-current', 'page');
        } else {
          btn.removeAttribute('aria-current');
        }
      });

      var chat = document.querySelector('.chat-box');
      if (chat) {
        chat.setAttribute('role', 'log');
        chat.setAttribute('aria-live', 'polite');
        chat.setAttribute('aria-relevant', 'additions');
        chat.setAttribute('aria-label', 'Chat messages');
      }

      var chatInput = document.getElementById('chatInput');
      if (chatInput && !chatInput.getAttribute('aria-label')) {
        chatInput.setAttribute('aria-label', 'Type a message');
      }

      document.querySelectorAll('.pending-banner').forEach(function (el) {
        el.setAttribute('role', 'status');
      });

      var fab = document.getElementById('alaricFabChat');
      if (fab) {
        fab.setAttribute(
          'aria-label',
          fab.textContent === 'Admin' ? 'Message admin' : 'Open member chat'
        );
      }

      document.querySelectorAll('.table-wrap table').forEach(function (t) {
        if (!t.getAttribute('role')) t.setAttribute('role', 'table');
      });
    } catch (e) {}
  }

  function wrapToast() {
    try {
      if (typeof toast !== 'function' || toast.__a11y) return;
      var _t = toast;
      window.toast = function (msg, kind) {
        var r = _t.apply(this, arguments);
        if (msg) announce(String(msg));
        return r;
      };
      window.toast.__a11y = true;
    } catch (e) {}
  }

  whenReady(function () {
    ensureSkipLink();
    ensureLiveRegion();
    markLandmarks();
    enhanceAuth();
    enhanceRendered();
    wrapToast();

    try {
      if (typeof render === 'function' && !render.__a11y) {
        var _r = render;
        window.render = function (opts) {
          var out = _r(opts);
          markLandmarks();
          enhanceRendered();
          return out;
        };
        window.render.__a11y = true;
      }
    } catch (e) {}
  });
})();
