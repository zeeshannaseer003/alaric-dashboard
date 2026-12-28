/* Alaric production mode — test banner OFF; keep silent stability hooks only */
(function () {
  window.ALARIC_TEST_MODE = false;

  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof render === 'function') return fn();
    if (tries > 100) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function removeTestUI() {
    try {
      var b = document.getElementById('alaricTestBanner');
      if (b && b.parentNode) b.parentNode.removeChild(b);
    } catch (e) {}
    try {
      document.querySelectorAll('#alaricTestBanner').forEach(function (el) {
        el.remove();
      });
    } catch (e) {}
  }

  whenReady(function () {
    removeTestUI();

    try {
      if (typeof NAV_ADMIN !== 'undefined' && Array.isArray(NAV_ADMIN)) {
        NAV_ADMIN.forEach(function (g) {
          if (g && Array.isArray(g[1])) {
            g[1] = g[1].filter(function (id) { return id !== 'testLab'; });
          }
        });
      }
      if (typeof PAGES !== 'undefined' && PAGES.testLab) {
        delete PAGES.testLab;
      }
    } catch (e) {}

    try {
      if (typeof render === 'function' && !render.__noTestBanner) {
        var _r = render;
        window.render = function (opts) {
          var out = _r(opts);
          removeTestUI();
          return out;
        };
        window.render.__noTestBanner = true;
      }
    } catch (e) {}

    try {
      var obs = new MutationObserver(function () { removeTestUI(); });
      obs.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}

    setInterval(removeTestUI, 2000);
  });
})();
