/* Alaric dashboard runtime fixes — soft session, safe cards, status sync */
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

  whenReady(function () {
    ensureCacheArrays();

    if (typeof enterApp === 'function' && !enterApp.__dashFix) {
      var _enter = enterApp;
      window.enterApp = async function (user) {
        try {
          await _enter(user);
        } catch (err) {
          console.warn('enterApp soft-fail', err);
          try {
            if (user) {
              if (typeof userFromSession === 'function') {
                currentUser = userFromSession(user);
              } else {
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
          } catch (e2) {
            console.warn(e2);
          }
          ensureCacheArrays();
          reveal();
          try {
            if (typeof render === 'function') render({ keepScroll: false });
          } catch (e3) {}
          toastSafe('Some data did not load. Open Test lab → Reload data.', 'error');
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
        try {
          await _load(selfId);
        } catch (err) {
          console.warn('loadAllData soft', err);
        }
        ensureCacheArrays();
        try {
          if (cache && cache._loadError) cache._loadError = '';
        } catch (e) {}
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
          try {
            ok = typeof isApproved === 'function' ? isApproved() : false;
          } catch (e) {}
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
              '<div class="card"><h1>Something went wrong</h1><p class="sub">Try Refresh or Test lab → Reload data.</p>' +
              '<div class="bar"><button class="btn" data-act="refresh">Refresh</button>' +
              (typeof ACTIONS !== 'undefined' && ACTIONS.testReload
                ? '<button class="btn o" data-act="testReload">Reload data</button>'
                : '') +
              '</div></div>';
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
      try {
        if (typeof currentUser !== 'undefined' && currentUser && typeof render === 'function') {
          reveal();
        }
      } catch (e) {}
    }, 800);
  });
})();
