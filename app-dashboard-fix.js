/* Alaric dashboard runtime fixes — soft session, force cloud, safe cards */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof enterApp === 'function' && typeof render === 'function') return fn();
    if (tries > 120) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function toastSafe(msg, kind) {
    try {
      if (typeof toast === 'function') toast(msg, kind);
    } catch (e) {
      console.log(msg);
    }
  }

  function ensureCacheArrays() {
    try {
      if (typeof cache === 'undefined' || !cache) return;
      ['profiles', 'posts', 'comments', 'likes', 'chat', 'requests', 'bookmarks', 'videos', 'reviews', 'activity'].forEach(function (k) {
        if (!Array.isArray(cache[k])) cache[k] = [];
      });
    } catch (e) {}
  }

  function syncMeFromProfile() {
    try {
      if (typeof getProfile !== 'function' || typeof currentUser === 'undefined' || !currentUser) return;
      var p = getProfile(currentUser.id);
      if (!p) return;
      if (p.status) {
        try { status = p.status; } catch (e) {}
        try { currentUser.status = p.status; } catch (e) {}
      }
      if (p.role) {
        try { role = p.role; } catch (e) {}
        try { currentUser.role = p.role; } catch (e) {}
      }
      if (typeof isAdminEmail === 'function' && isAdminEmail(currentUser.email)) {
        try { status = 'approved'; role = 'admin'; currentUser.status = 'approved'; currentUser.role = 'admin'; } catch (e) {}
      }
    } catch (e) {}
  }

  function reveal() {
    if (typeof window.__alaricRevealApp === 'function') {
      window.__alaricRevealApp();
      return;
    }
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

  function patchDetectCloud() {
    if (typeof detectCloud !== 'function' || detectCloud.__forceCloud) return;
    window.detectCloud = async function () {
      try {
        var r = await sb.from('profiles').select('id').limit(1);
        if (r.error) {
          var m = String(r.error.message || '').toLowerCase();
          var net = m.indexOf('fetch') > -1 || m.indexOf('network') > -1 || m.indexOf('failed to fetch') > -1;
          if (net) {
            try { useCloud = false; } catch (e) {}
            return false;
          }
          try { useCloud = true; } catch (e) {}
          console.warn('detectCloud non-fatal', r.error.message);
          return true;
        }
        try { useCloud = true; } catch (e) {}
        return true;
      } catch (e) {
        var msg = String((e && e.message) || e || '').toLowerCase();
        if (msg.indexOf('fetch') > -1 || msg.indexOf('network') > -1) {
          try { useCloud = false; } catch (e2) {}
          return false;
        }
        try { useCloud = true; } catch (e2) {}
        return true;
      }
    };
    window.detectCloud.__forceCloud = true;
    try { useCloud = true; } catch (e) {}
  }

  whenReady(function () {
    ensureCacheArrays();
    patchDetectCloud();

    if (typeof enterApp === 'function' && !enterApp.__dashFix) {
      var _enter = enterApp;
      window.enterApp = async function (user) {
        try { useCloud = true; } catch (e) {}
        try {
          await _enter(user);
        } catch (err) {
          console.warn('enterApp soft-fail', err);
          try {
            if (user) {
              if (typeof userFromSession === 'function') currentUser = userFromSession(user);
              else {
                currentUser = {
                  id: user.id,
                  email: user.email || '',
                  first: (user.user_metadata && user.user_metadata.first_name) || 'Member',
                  last: (user.user_metadata && user.user_metadata.last_name) || '',
                  role: 'member',
                  status: 'pending'
                };
              }
              if (typeof isAdminEmail === 'function' && isAdminEmail(currentUser.email)) {
                currentUser.role = 'admin';
                currentUser.status = 'approved';
                try { role = 'admin'; status = 'approved'; } catch (e) {}
              }
            }
          } catch (e2) {}
          ensureCacheArrays();
          reveal();
          try { if (typeof render === 'function') render({ keepScroll: false }); } catch (e3) {}
          toastSafe('Some data did not load. Run supabase-grants.sql then Reload data.', 'error');
        }
        ensureCacheArrays();
        syncMeFromProfile();
        reveal();
      };
      window.enterApp.__dashFix = true;
    }

    if (typeof loadAllData === 'function' && !loadAllData.__dashFix) {
      var _load = loadAllData;
      window.loadAllData = async function (selfId) {
        ensureCacheArrays();
        try { useCloud = true; } catch (e) {}
        try {
          await _load(selfId);
        } catch (err) {
          console.warn('loadAllData soft', err);
        }
        ensureCacheArrays();
        try { if (cache && cache._loadError) cache._loadError = ''; } catch (e) {}
        syncMeFromProfile();
      };
      window.loadAllData.__dashFix = true;
    }

    if (typeof postCard === 'function' && !postCard.__dashFix) {
      var _card = postCard;
      window.postCard = function (p, interactive) {
        ensureCacheArrays();
        try {
          return _card(p, interactive);
        } catch (err) {
          console.warn('postCard fallback', err);
          var title = (p && p.title) || 'Question';
          var body = (p && p.body) || '';
          var h =
            '<div class="card"><div class="post-title">' +
            String(title).replace(/</g, '&lt;') +
            '</div><div class="post-body">' +
            String(body).replace(/</g, '&lt;') +
            '</div>';
          var ok = false;
          try { ok = typeof isApproved === 'function' ? isApproved() : false; } catch (e) {}
          if (!ok) {
            try {
              syncMeFromProfile();
              ok = typeof isApproved === 'function' && isApproved();
            } catch (e) {}
          }
          if (interactive && ok && p && p.id) {
            h +=
              '<div class="bar" style="margin-top:12px"><input placeholder="Comment..." data-cmt-input="' +
              p.id +
              '"><button class="btn s" data-act="cmtSend" data-id="' +
              p.id +
              '">Comment</button></div>';
          }
          return h + '</div>';
        }
      };
      window.postCard.__dashFix = true;
    }

    if (typeof render === 'function' && !render.__dashFix) {
      var _render = render;
      window.render = function (opts) {
        ensureCacheArrays();
        syncMeFromProfile();
        try {
          return _render(opts);
        } catch (err) {
          console.warn('render error', err);
          var main = document.getElementById('c');
          if (main) {
            main.innerHTML =
              '<div class="card"><h1>Something went wrong</h1><p class="sub">Run supabase-grants.sql in Supabase, then refresh.</p>' +
              '<div class="bar"><button class="btn" data-act="refresh">Refresh</button></div></div>';
          }
          reveal();
        }
      };
      window.render.__dashFix = true;
    }

    if (typeof canSeePost === 'function' && !canSeePost.__dashFix) {
      var _see = canSeePost;
      window.canSeePost = function (post) {
        try {
          return _see(post);
        } catch (e) {
          try {
            if (typeof isAdmin === 'function' && isAdmin()) return true;
          } catch (e2) {}
          return !!(post && typeof currentUser !== 'undefined' && currentUser && post.user_id === currentUser.id);
        }
      };
      window.canSeePost.__dashFix = true;
    }

    setTimeout(function () {
      ensureCacheArrays();
      syncMeFromProfile();
      patchDetectCloud();
    }, 800);
  });
})();
