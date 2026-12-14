/* Alaric loader — core + session persist + comments for approved members */
(function () {
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('Failed to load ' + src)); };
      document.head.appendChild(s);
    });
  }

  function revealApp() {
    var auth = document.getElementById('authScreen');
    var app = document.getElementById('app');
    if (auth) {
      auth.classList.add('hide', 'is-hidden');
      try { auth.style.setProperty('display', 'none', 'important'); } catch (e) { auth.style.display = 'none'; }
    }
    if (app) {
      app.classList.add('show');
      try { app.style.setProperty('display', 'flex', 'important'); } catch (e) { app.style.display = 'flex'; }
    }
  }
  window.__alaricRevealApp = revealApp;

  function hideApp() {
    var auth = document.getElementById('authScreen');
    var app = document.getElementById('app');
    if (app) {
      app.classList.remove('show');
      try { app.style.removeProperty('display'); } catch (e) {}
    }
    if (auth) {
      auth.classList.remove('hide', 'is-hidden');
      try { auth.style.removeProperty('display'); } catch (e) {}
    }
  }

  function syncApprovalFromProfile() {
    try {
      if (typeof getProfile !== 'function') return;
      var cu = null;
      try { cu = currentUser; } catch (e) { cu = null; }
      if (!cu || !cu.id) return;
      var p = getProfile(cu.id);
      if (!p) return;
      if (p.status) {
        try { status = p.status; } catch (e1) {}
        try { cu.status = p.status; } catch (e2) {}
      }
      if (p.role) {
        try { role = p.role; } catch (e3) {}
        try { cu.role = p.role; } catch (e4) {}
      }
    } catch (e) {}
  }

  function memberIsApproved() {
    try {
      if (typeof isAdmin === 'function' && isAdmin()) return true;
    } catch (e) {}
    try {
      if (typeof status !== 'undefined' && status === 'approved') return true;
    } catch (e) {}
    try {
      if (typeof getProfile === 'function' && typeof currentUser !== 'undefined' && currentUser) {
        var me = getProfile(currentUser.id);
        if (me && me.status === 'approved') return true;
      }
    } catch (e) {}
    return false;
  }

  var cores = [
    'https://cdn.jsdelivr.net/gh/zeeshannaseer003/alaric-dashboard@999d758/app.js',
    'https://raw.githubusercontent.com/zeeshannaseer003/alaric-dashboard/999d758/app.js'
  ];

  (async function () {
    var loaded = false;
    for (var i = 0; i < cores.length; i++) {
      try {
        await loadScript(cores[i]);
        loaded = true;
        break;
      } catch (e) {}
    }
    if (!loaded) {
      document.body.insertAdjacentHTML('afterbegin',
        '<p style="padding:24px;font-family:system-ui">Could not load Alaric core. Check network and refresh.</p>');
      return;
    }

    try {
      if (typeof cache !== 'undefined' && !cache.activity) cache.activity = [];
    } catch (e) {}

    try {
      if (typeof resetSession === 'function') {
        var _reset = resetSession;
        window.resetSession = function () {
          _reset();
          hideApp();
        };
      }
    } catch (e) {}

    try {
      if (typeof enterApp === 'function') {
        var _enter = enterApp;
        window.enterApp = async function (user) {
          await _enter(user);
          syncApprovalFromProfile();
          revealApp();
          try {
            if (typeof render === 'function') render({ keepScroll: false });
          } catch (e) {}
        };
      }
    } catch (e) {
      console.warn('enterApp wrap', e);
    }

    try {
      if (typeof postCard === 'function') {
        var _postCard = postCard;
        window.postCard = function (p, interactive) {
          syncApprovalFromProfile();
          var h = _postCard(p, interactive);
          if (!interactive) return h;
          var approved = memberIsApproved();
          if (approved && h.indexOf('data-act="cmtSend"') < 0) {
            var box = '<div class="bar cmt-bar" style="margin-top:12px;margin-bottom:0">' +
              '<input placeholder="Write a comment..." data-cmt-input="' + p.id + '">' +
              '<button class="btn s" data-act="cmtSend" data-id="' + p.id + '">Comment</button></div>';
            var idx = h.lastIndexOf('</div>');
            h = idx > -1 ? h.slice(0, idx) + box + '</div>' : h + box;
          }
          if (!approved && h.indexOf('Comments locked') < 0) {
            var msg = '<div class="pending-banner" style="margin-top:10px"><b>Comments locked.</b> An admin must approve your account before you can comment or answer.</div>';
            var idx2 = h.lastIndexOf('</div>');
            h = idx2 > -1 ? h.slice(0, idx2) + msg + '</div>' : h + msg;
          }
          return h;
        };
      }
    } catch (e) {
      console.warn('postCard wrap', e);
    }

    async function restoreSession() {
      try {
        if (typeof sb === 'undefined' || !sb || !sb.auth) return false;
        var res = await sb.auth.getSession();
        var session = res && res.data && res.data.session;
        if (!session || !session.user) return false;
        if (typeof enterApp === 'function') await enterApp(session.user);
        syncApprovalFromProfile();
        revealApp();
        return true;
      } catch (e) {
        console.warn('restoreSession', e);
        return false;
      }
    }

    var restored = await restoreSession();
    if (!restored) {
      setTimeout(function () { restoreSession(); }, 400);
      setTimeout(function () { restoreSession(); }, 1200);
    }

    try {
      if (typeof sb !== 'undefined' && sb.auth) {
        sb.auth.onAuthStateChange(function (event, session) {
          if (event === 'SIGNED_OUT') {
            hideApp();
            return;
          }
          if (session && session.user && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) {
            if (typeof enterApp === 'function') {
              enterApp(session.user).then(function () {
                syncApprovalFromProfile();
                revealApp();
              }).catch(function () {});
            } else {
              revealApp();
            }
          }
          if (event === 'TOKEN_REFRESHED' && session) {
            revealApp();
          }
        });
      }
    } catch (e) {}

    window._auditFilter = window._auditFilter || 'all';
    window.pageActivity = function () {
      try {
        if (typeof isAdmin === 'function' && !isAdmin()) return '<div class="card empty">Admin only.</div>';
        var rows = (typeof cache !== 'undefined' && cache.activity) ? cache.activity.slice(0, 100) : [];
        var h = '<h1>Audit trail</h1><p class="sub">Recent actions.</p>';
        if (!rows.length) return h + '<div class="card empty">No events yet.</div>';
        h += '<div class="card"><div class="table-wrap"><table><tr><th>When</th><th>Action</th><th>Target</th></tr>';
        rows.forEach(function (a) {
          h += '<tr><td>' + String(a.created || '').replace('T', ' ').slice(0, 16) +
            '</td><td><b>' + String(a.action || '') + '</b></td><td>' + String(a.target || '') + '</td></tr>';
        });
        return h + '</table></div></div>';
      } catch (e) {
        return '<div class="card empty">Audit trail unavailable.</div>';
      }
    };
    window.pageRisk = function () {
      try {
        if (typeof isAdmin === 'function' && !isAdmin()) return '<div class="card empty">Admin only.</div>';
        var items = [
          ['phi', 'No patient identifiers in posts or chat'],
          ['access', 'Only approved members can post'],
          ['https', 'Site served over HTTPS'],
          ['passwords', 'Strong passwords required'],
          ['audit', 'Audit trail reviewed'],
          ['backup', 'Supabase project not paused']
        ];
        var st = {};
        try { st = JSON.parse(localStorage.getItem('alaric_risk_v1') || '{}'); } catch (e) {}
        var h = '<h1>Risk checklist</h1><p class="sub">Admin checklist.</p><div class="card">';
        items.forEach(function (it) {
          var on = !!st[it[0]];
          h += '<div class="risk-row"><input type="checkbox" data-act="riskToggle" data-id="' + it[0] + '"' +
            (on ? ' checked' : '') + '><label><b>' + it[1] + '</b></label></div>';
        });
        return h + '</div>';
      } catch (e) {
        return '<div class="card empty">Risk checklist unavailable.</div>';
      }
    };
    try {
      if (typeof PAGES !== 'undefined') {
        PAGES.activity = { label: 'Audit trail', fn: window.pageActivity };
        PAGES.risk = { label: 'Risk checklist', fn: window.pageRisk };
      }
      if (typeof NAV_ADMIN !== 'undefined') {
        var g = NAV_ADMIN.find(function (x) { return x[0] === 'Control'; });
        if (g) {
          if (g[1].indexOf('activity') < 0) g[1].push('activity');
          if (g[1].indexOf('risk') < 0) g[1].push('risk');
        }
      }
      if (typeof ACTIONS !== 'undefined') {
        ACTIONS.riskToggle = function (id) {
          var st = {};
          try { st = JSON.parse(localStorage.getItem('alaric_risk_v1') || '{}'); } catch (e) {}
          st[id] = !st[id];
          localStorage.setItem('alaric_risk_v1', JSON.stringify(st));
          if (typeof render === 'function') render();
        };
      }
    } catch (e) {}
  })();
})();
