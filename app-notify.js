/* Alaric — in-app notifications + prefs (members & admin) */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof PAGES !== 'undefined' && typeof ACTIONS !== 'undefined') return fn();
    if (tries > 80) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 100);
  }

  var PREF_KEY = 'alaric_notif_prefs_v1';
  var DEFAULT_PREFS = {
    new_post: true,
    comment_on_mine: true,
    comment_any: false,
    like_on_mine: true,
    approval: true
  };

  function loadPrefs() {
    try {
      return Object.assign({}, DEFAULT_PREFS, JSON.parse(localStorage.getItem(PREF_KEY) || '{}'));
    } catch (e) {
      return Object.assign({}, DEFAULT_PREFS);
    }
  }

  function savePrefs(p) {
    localStorage.setItem(PREF_KEY, JSON.stringify(p));
  }

  function meId() {
    try {
      return currentUser && currentUser.id;
    } catch (e) {
      return null;
    }
  }

  function escSafe(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function insertNotif(userId, kind, title, body, meta) {
    if (!userId) return;
    var row = {
      user_id: userId,
      kind: kind,
      title: String(title || '').slice(0, 120),
      body: String(body || '').slice(0, 400),
      meta: meta || {}
    };
    try {
      if (typeof cache !== 'undefined') {
        if (!cache.notifications) cache.notifications = [];
        cache.notifications.unshift({
          id: 'local_' + Date.now() + Math.random(),
          user_id: userId,
          kind: row.kind,
          title: row.title,
          body: row.body,
          meta: row.meta,
          read_at: null,
          created: new Date().toISOString()
        });
        if (cache.notifications.length > 300) cache.notifications.length = 300;
      }
    } catch (e) {}
    try {
      if (typeof useCloud !== 'undefined' && useCloud && typeof sb !== 'undefined') {
        await sb.from('notifications').insert({
          user_id: row.user_id,
          kind: row.kind,
          title: row.title,
          body: row.body,
          meta: row.meta
        });
      }
    } catch (e) {}
  }

  function prefsAllow(kind) {
    var p = loadPrefs();
    if (kind === 'new_post') return !!p.new_post;
    if (kind === 'comment_on_mine') return !!p.comment_on_mine;
    if (kind === 'comment_any') return !!p.comment_any;
    if (kind === 'like_on_mine') return !!p.like_on_mine;
    if (kind === 'approval') return !!p.approval;
    return true;
  }

  async function notifyMany(userIds, kind, title, body, meta) {
    var seen = {};
    var list = (userIds || []).filter(function (id) {
      if (!id || seen[id]) return false;
      seen[id] = true;
      return true;
    });
    for (var i = 0; i < list.length; i++) {
      await insertNotif(list[i], kind, title, body, meta);
    }
  }

  async function loadMyNotifications() {
    var uid = meId();
    if (!uid) return [];
    try {
      if (typeof useCloud !== 'undefined' && useCloud && typeof sb !== 'undefined') {
        var r = await sb
          .from('notifications')
          .select('id,user_id,kind,title,body,meta,read_at,created_at')
          .eq('user_id', uid)
          .order('created_at', { ascending: false })
          .limit(100);
        if (!r.error && r.data) {
          return r.data.map(function (n) {
            return {
              id: n.id,
              user_id: n.user_id,
              kind: n.kind,
              title: n.title,
              body: n.body || '',
              meta: n.meta || {},
              read_at: n.read_at,
              created: n.created_at
            };
          });
        }
      }
    } catch (e) {}
    try {
      return (cache.notifications || []).filter(function (n) {
        return n.user_id === uid;
      });
    } catch (e) {
      return [];
    }
  }

  function unreadCount(list) {
    return (list || []).filter(function (n) { return !n.read_at; }).length;
  }

  window.pageNotifications = async function () {
    if (!window.__notifCache) window.__notifCache = [];
    loadMyNotifications().then(function (rows) {
      window.__notifCache = rows;
      if (page === 'notifications' && typeof render === 'function') {
        if (window.__notifDrawn !== rows.length + ':' + unreadCount(rows)) {
          window.__notifDrawn = rows.length + ':' + unreadCount(rows);
          render({ keepScroll: true });
        }
      }
    });
    var prefs = loadPrefs();
    var rows = (window.__notifCache || []).filter(function (n) {
      return prefsAllow(n.kind);
    });
    var h = '<h1>Notifications</h1><p class="sub">Posts, comments, and account updates. Turn off any type you do not want.</p>';

    h += '<div class="card"><b style="display:block;margin-bottom:10px">What you receive</b>';
    var opts = [
      ['new_post', 'New questions posted in the community'],
      ['comment_on_mine', 'Comments on my questions'],
      ['comment_any', 'Comments on any question I can see'],
      ['like_on_mine', 'Reactions on my questions'],
      ['approval', 'Account approval / status changes']
    ];
    opts.forEach(function (o) {
      h += '<label class="risk-row" style="cursor:pointer;border:0;padding:8px 0">' +
        '<input type="checkbox" data-act="notifPref" data-id="' + o[0] + '"' + (prefs[o[0]] ? ' checked' : '') + '>' +
        '<span><b style="display:block">' + o[1] + '</b></span></label>';
    });
    h += '<div class="bar" style="margin-top:8px"><button class="btn s o" data-act="notifMarkAll">Mark all read</button>' +
      '<button class="btn s o" data-act="notifClearLocal">Clear local list</button></div></div>';

    h += '<div class="stats">' +
      '<div class="stat"><div class="v">' + rows.length + '</div><div class="l">Total</div></div>' +
      '<div class="stat"><div class="v">' + unreadCount(rows) + '</div><div class="l">Unread</div></div>' +
      '</div>';

    if (!rows.length) {
      h += '<div class="card empty">No notifications yet. New posts and comments will show here.</div>';
      return h;
    }

    h += '<div class="card">';
    rows.forEach(function (n) {
      var unread = !n.read_at;
      h += '<div class="notif-row' + (unread ? ' unread' : '') + '" data-act="notifOpen" data-id="' + escSafe(n.id) + '">' +
        '<div><b>' + escSafe(n.title) + '</b>' +
        (unread ? ' <span class="pill warn">New</span>' : '') +
        '<div style="color:var(--muted);font-size:.88rem;margin-top:2px">' + escSafe(n.body) + '</div>' +
        '<div style="color:var(--muted-2);font-size:.78rem;margin-top:4px">' +
        escSafe(String(n.created || '').replace('T', ' ').slice(0, 16)) +
        ' · ' + escSafe(n.kind) + '</div></div></div>';
    });
    h += '</div>';
    return h;
  };

  whenReady(function () {
    if (typeof PAGES !== 'undefined') {
      PAGES.notifications = {
        label: function () {
          var n = unreadCount((window.__notifCache || []).filter(function (x) { return prefsAllow(x.kind); }));
          return n ? 'Notifications (' + n + ')' : 'Notifications';
        },
        fn: pageNotifications
      };
    }

    function addNav(nav) {
      if (!nav) return;
      for (var i = 0; i < nav.length; i++) {
        if (nav[i][0] === 'Account' || nav[i][0] === 'Community') {
          if (nav[i][1].indexOf('notifications') < 0) {
            nav[i][1].unshift('notifications');
          }
          return;
        }
      }
      nav.push(['Account', ['notifications', 'profile']]);
    }
    try { addNav(typeof NAV_MEMBER !== 'undefined' ? NAV_MEMBER : null); } catch (e) {}
    try { addNav(typeof NAV_ADMIN !== 'undefined' ? NAV_ADMIN : null); } catch (e) {}

    if (typeof ACTIONS === 'undefined') return;

    ACTIONS.notifPref = function (id) {
      var p = loadPrefs();
      p[id] = !p[id];
      savePrefs(p);
      toast(p[id] ? 'Enabled' : 'Hidden');
      if (typeof render === 'function') render();
    };

    ACTIONS.notifMarkAll = async function () {
      var rows = await loadMyNotifications();
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].read_at) continue;
        try {
          if (typeof useCloud !== 'undefined' && useCloud && typeof sb !== 'undefined) {
            await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', rows[i].id);
          }
        } catch (e) {}
        rows[i].read_at = new Date().toISOString();
      }
      window.__notifCache = rows;
      toast('All marked read');
      if (typeof render === 'function') render();
    };

    ACTIONS.notifClearLocal = function () {
      try {
        if (cache && cache.notifications) {
          var uid = meId();
          cache.notifications = cache.notifications.filter(function (n) { return n.user_id !== uid; });
        }
      } catch (e) {}
      window.__notifCache = [];
      toast('Cleared');
      if (typeof render === 'function') render();
    };

    ACTIONS.notifOpen = async function (id) {
      try {
        if (typeof useCloud !== 'undefined' && useCloud && typeof sb !== 'undefined') {
          await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id);
        }
      } catch (e) {}
      try {
        (window.__notifCache || []).forEach(function (n) {
          if (n.id === id) n.read_at = new Date().toISOString();
        });
      } catch (e) {}
      if (typeof render === 'function') render();
    };

    if (ACTIONS.post) {
      var _post = ACTIONS.post;
      ACTIONS.post = async function (id, btn) {
        var title = ($('npTitle') && $('npTitle').value) || '';
        await _post(id, btn);
        try {
          var author = meId();
          var profiles = typeof getProfiles === 'function' ? getProfiles() : [];
          var targets = profiles
            .filter(function (p) {
              return p.id !== author && p.status === 'approved';
            })
            .map(function (p) { return p.id; });
          var name = (typeof fullName === 'function' && currentUser) ? fullName(currentUser) : 'Someone';
          await notifyMany(
            targets,
            'new_post',
            'New question',
            name + ': ' + String(title).slice(0, 80),
            { type: 'new_post' }
          );
        } catch (e) {}
      };
    }

    if (ACTIONS.cmtSend) {
      var _cmt = ACTIONS.cmtSend;
      ACTIONS.cmtSend = async function (id) {
        var inp = Array.prototype.find.call(
          document.querySelectorAll('[data-cmt-input]'),
          function (el) { return el.dataset.cmtInput === id; }
        );
        var body = ((inp && inp.value) || '').trim();
        await _cmt(id);
        if (!body) return;
        try {
          var posts = typeof getPosts === 'function' ? getPosts() : [];
          var post = posts.find(function (p) { return p.id === id; });
          var author = post && post.user_id;
          var me = meId();
          var name = (typeof fullName === 'function' && currentUser) ? fullName(currentUser) : 'Someone';
          if (author && author !== me) {
            await insertNotif(
              author,
              'comment_on_mine',
              'New comment on your question',
              name + ': ' + body.slice(0, 100),
              { type: 'comment', post_id: id }
            );
          }
          var comments = typeof getComments === 'function' ? getComments() : [];
          var others = comments
            .filter(function (c) { return c.post_id === id && c.user_id !== me && c.user_id !== author; })
            .map(function (c) { return c.user_id; });
          await notifyMany(
            others,
            'comment_any',
            'New comment on a question',
            name + ' commented: ' + body.slice(0, 80),
            { type: 'comment', post_id: id }
          );
        } catch (e) {}
      };
    }

    if (ACTIONS.like) {
      var _like = ACTIONS.like;
      ACTIONS.like = async function (id) {
        await _like(id);
        try {
          var posts = typeof getPosts === 'function' ? getPosts() : [];
          var post = posts.find(function (p) { return p.id === id; });
          var me = meId();
          if (post && post.user_id && post.user_id !== me) {
            var name = (typeof fullName === 'function' && currentUser) ? fullName(currentUser) : 'Someone';
            await insertNotif(
              post.user_id,
              'like_on_mine',
              'New reaction',
              name + ' reacted to your question',
              { type: 'like', post_id: id }
            );
          }
        } catch (e) {}
      };
    }

    try {
      if (typeof enterApp === 'function') {
        var _ent = enterApp;
        window.enterApp = async function (user) {
          await _ent(user);
          try {
            window.__notifCache = await loadMyNotifications();
          } catch (e) {}
        };
      }
    } catch (e) {}
  });
})();
