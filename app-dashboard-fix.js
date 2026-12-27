/* Alaric dashboard — resilient cloud load + member/admin visibility */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof enterApp === 'function' && typeof loadAllData === 'function') return fn();
    if (tries > 120) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function ensureCache() {
    try {
      if (typeof cache === 'undefined' || !cache) return;
      ['profiles','posts','comments','likes','chat','requests','bookmarks','videos','reviews'].forEach(function (k) {
        if (!Array.isArray(cache[k])) cache[k] = [];
      });
    } catch (e) {}
  }

  function mapProfile(p) {
    return {
      id: p.id,
      email: p.email || '',
      first: p.first_name || p.first || '',
      last: p.last_name || p.last || '',
      specialty: p.specialty || '',
      role: p.role || 'member',
      status: p.status || 'pending',
      photo: p.photo || '',
      bio: p.bio || '',
      tier: p.tier || '',
      verifyRequested: !!(p.verify_requested || p.verifyRequested),
      created: p.created_at || p.created || null
    };
  }

  function syncMe() {
    try {
      if (typeof getProfile !== 'function' || typeof currentUser === 'undefined' || !currentUser) return;
      var p = getProfile(currentUser.id);
      if (!p) return;
      if (p.status) { try { status = p.status; } catch (e) {} try { currentUser.status = p.status; } catch (e) {} }
      if (p.role) { try { role = p.role; } catch (e) {} try { currentUser.role = p.role; } catch (e) {} }
      if (typeof isAdminEmail === 'function' && isAdminEmail(currentUser.email)) {
        try { status = 'approved'; role = 'admin'; currentUser.status = 'approved'; currentUser.role = 'admin'; } catch (e) {}
      }
    } catch (e) {}
  }

  function reveal() {
    if (typeof window.__alaricRevealApp === 'function') return window.__alaricRevealApp();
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

  async function fetchAll(table) {
    try {
      var r = await sb.from(table).select('*');
      if (r.error) {
        console.warn('[Alaric]', table, r.error.message);
        return [];
      }
      return r.data || [];
    } catch (e) {
      console.warn('[Alaric]', table, e);
      return [];
    }
  }

  whenReady(function () {
    ensureCache();
    try { useCloud = true; } catch (e) {}

    window.detectCloud = async function () {
      try { useCloud = true; } catch (e) {}
      return true;
    };

    window.loadAllData = async function (selfId) {
      ensureCache();
      try { useCloud = true; } catch (e) {}
      if (typeof sb === 'undefined') return;

      var rawProfiles = await fetchAll('profiles');
      var rawPosts = await fetchAll('posts');
      var rawComments = await fetchAll('comments');
      var rawLikes = await fetchAll('likes');
      var rawChat = await fetchAll('chat_messages');
      var rawBm = await fetchAll('bookmarks');

      cache.profiles = rawProfiles.map(mapProfile);
      cache.posts = rawPosts.map(function (p) {
        return {
          id: p.id, user_id: p.user_id, title: p.title, body: p.body,
          visibility: p.visibility || 'members', image: p.image || '',
          created: p.created_at || p.created
        };
      });
      cache.comments = rawComments.map(function (c) {
        return { id: c.id, post_id: c.post_id, user_id: c.user_id, body: c.body, created: c.created_at || c.created };
      });
      cache.likes = rawLikes.map(function (l) { return { post_id: l.post_id, user_id: l.user_id }; });
      cache.chat = rawChat.map(function (m) {
        return { id: m.id, user_id: m.user_id, body: m.body, created: m.created_at || m.created };
      });
      cache.bookmarks = rawBm.map(function (b) {
        return { user_id: b.user_id, post_id: b.post_id, created: b.created_at };
      });

      try {
        var v = await fetchAll('learning_videos');
        cache.videos = v.map(function (x) {
          return { id: x.id, title: x.title, url: x.url, category: x.category || '', sort: x.sort_order || 0, active: x.active !== false, created: x.created_at };
        });
      } catch (e) {}
      try {
        var rev = await fetchAll('reviews');
        cache.reviews = rev.map(function (x) {
          return { id: x.id, user_id: x.user_id, body: x.body, rating: x.rating || 5, status: x.status || 'pending', created: x.created_at };
        });
      } catch (e) {}
      try {
        var req = await sb.from('service_requests').select('*');
        if (req.error) { try { requestsTable = false; } catch (e) {} }
        else {
          try { requestsTable = true; } catch (e) {}
          cache.requests = (req.data || []).map(function (x) {
            return {
              id: x.id, user_id: x.user_id, kind: x.kind || x.type || '', body: x.body || x.note || '',
              status: x.status || 'open', created: x.created_at
            };
          });
        }
      } catch (e) { try { requestsTable = false; } catch (e2) {} }

      if (selfId) {
        try {
          var ph = await sb.from('profiles').select('photo').eq('id', selfId).maybeSingle();
          var me = typeof getProfile === 'function' ? getProfile(selfId) : null;
          if (me && ph.data) me.photo = ph.data.photo || '';
        } catch (e) {}
      }
      syncMe();
      console.log('[Alaric load]', cache.profiles.length, 'profiles', cache.posts.length, 'posts');
    };

    if (typeof enterApp === 'function' && !enterApp.__fixMem) {
      var _enter = enterApp;
      window.enterApp = async function (user) {
        try { useCloud = true; } catch (e) {}
        try { await _enter(user); } catch (err) {
          console.warn('enterApp', err);
          try { if (user && typeof userFromSession === 'function') currentUser = userFromSession(user); } catch (e) {}
          reveal();
        }
        try { if (user) await loadAllData(user.id); } catch (e) {}
        syncMe();
        try {
          if (typeof isAdminEmail === 'function' && currentUser && isAdminEmail(currentUser.email)) {
            status = 'approved'; role = 'admin';
            currentUser.status = 'approved'; currentUser.role = 'admin';
          }
        } catch (e) {}
        try {
          if (user && typeof saveProfile === 'function') {
            var existing = typeof getProfile === 'function' ? getProfile(user.id) : null;
            if (!existing) {
              var meta = user.user_metadata || {};
              await saveProfile({
                id: user.id,
                email: user.email || '',
                first: meta.first_name || meta.first || 'Member',
                last: meta.last_name || meta.last || '',
                specialty: meta.specialty || '',
                role: (typeof isAdminEmail === 'function' && isAdminEmail(user.email)) ? 'admin' : 'member',
                status: (typeof isAdminEmail === 'function' && isAdminEmail(user.email)) ? 'approved' : 'pending',
                __force: true
              }, { createOnly: true });
              await loadAllData(user.id);
            }
          }
        } catch (e) { console.warn('ensure profile', e); }
        syncMe();
        reveal();
        try { if (typeof render === 'function') render({ keepScroll: false }); } catch (e) {}
      };
      window.enterApp.__fixMem = true;
    }

    window.canSeePost = function (post) {
      try { if (typeof isAdmin === 'function' && isAdmin()) return true; } catch (e) {}
      if (!post) return false;
      try {
        if (typeof currentUser !== 'undefined' && currentUser && post.user_id === currentUser.id) return true;
      } catch (e) {}
      if (post.visibility === 'private') return false;
      var ok = false;
      try { syncMe(); ok = typeof isApproved === 'function' && isApproved(); } catch (e) {}
      if (!ok) return false;
      if (post.visibility === 'official') {
        try { return typeof isOfficial === 'function' && isOfficial(); } catch (e) { return false; }
      }
      return true;
    };

    if (typeof render === 'function' && !render.__fixMem) {
      var _r = render;
      window.render = function (opts) {
        ensureCache();
        syncMe();
        try { return _r(opts); } catch (e) { console.warn(e); reveal(); }
      };
      window.render.__fixMem = true;
    }

    if (typeof ACTIONS !== 'undefined') {
      ['approve', 'reject', 'makeOfficial', 'makeAdmin', 'makeMember'].forEach(function (name) {
        if (!ACTIONS[name] || ACTIONS[name].__fixMem) return;
        var orig = ACTIONS[name];
        ACTIONS[name] = async function (id) {
          var prev = typeof saveProfile === 'function' ? saveProfile : null;
          if (prev) {
            window.saveProfile = async function (patch, opts) {
              if (patch && patch.id === id) patch = Object.assign({}, patch, { __force: true });
              return prev(patch, opts);
            };
            if (prev.__memberGuard) window.saveProfile.__memberGuard = true;
          }
          try { await orig(id); } finally { if (prev) window.saveProfile = prev; }
          try {
            if (typeof currentUser !== 'undefined' && currentUser) await loadAllData(currentUser.id);
          } catch (e) {}
          try { if (typeof render === 'function') render(); } catch (e) {}
        };
        ACTIONS[name].__fixMem = true;
      });
    }

    setTimeout(syncMe, 800);
  });
})();
