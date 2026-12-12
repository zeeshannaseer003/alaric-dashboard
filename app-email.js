/* Alaric email + in-app notifications */
(function () {
  var ADMIN_UIDS = [];
  var notifyTable = true;

  function whenReady(fn) {
    var n = 0;
    (function tick() {
      if (typeof isAdmin === 'function' && typeof sb !== 'undefined') return fn();
      if (++n > 100) return;
      setTimeout(tick, 120);
    })();
  }

  async function loadAdminUids() {
    try {
      if (typeof getProfiles !== 'function') return;
      ADMIN_UIDS = getProfiles()
        .filter(function (p) { return p.role === 'admin' || (typeof isAdminEmail === 'function' && isAdminEmail(p.email)); })
        .map(function (p) { return p.id; });
    } catch (e) {}
  }

  async function insertNotification(userId, kind, title, body, meta) {
    if (!useCloud || !notifyTable || !userId) return;
    try {
      var r = await sb.from('notifications').insert({
        user_id: userId,
        kind: kind,
        title: title,
        body: body || null,
        meta: meta || {}
      });
      if (r.error) {
        if ((r.error.message || '').toLowerCase().indexOf('does not exist') > -1) notifyTable = false;
      }
    } catch (e) {}
  }

  async function callEmailFunction(payload) {
    try {
      if (!useCloud || !sb) return;
      var url = (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : '') || '';
      if (!url && sb && sb.supabaseUrl) url = sb.supabaseUrl;
      if (!url) url = 'https://kucenxfhkiqfxqrytbye.supabase.co';
      var key = (typeof SUPABASE_ANON_KEY !== 'undefined' ? SUPABASE_ANON_KEY : '') || '';
      var session = await sb.auth.getSession();
      var token = session && session.data && session.data.session && session.data.session.access_token;
      await fetch(url + '/functions/v1/notify-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + (token || key),
          apikey: key || token || ''
        },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      /* function not deployed yet — ignore */
    }
  }

  async function notifyAdminsOfSignup(profile) {
    await loadAdminUids();
    var name = (typeof fullName === 'function' ? fullName(profile) : '') || profile.email || 'New member';
    var title = 'New signup pending approval';
    var body = name + (profile.specialty ? ' · ' + profile.specialty : '') + ' · ' + (profile.email || '');
    for (var i = 0; i < ADMIN_UIDS.length; i++) {
      await insertNotification(ADMIN_UIDS[i], 'signup', title, body, { email: profile.email });
    }
    await callEmailFunction({
      type: 'signup',
      title: title,
      body: body + '\nOpen Approvals on alarichealthservices.org'
    });
  }

  async function loadMyNotifications() {
    if (!currentUser || !useCloud || !notifyTable) return [];
    try {
      var r = await sb.from('notifications')
        .select('id,kind,title,body,read_at,created_at')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(30);
      if (r.error) {
        if ((r.error.message || '').toLowerCase().indexOf('does not exist') > -1) notifyTable = false;
        return [];
      }
      return r.data || [];
    } catch (e) { return []; }
  }

  window.pageNotifications = async function () {
    if (!isAdmin()) return '<div class="card empty">Admin only.</div>';
    var rows = await loadMyNotifications();
    var unread = rows.filter(function (n) { return !n.read_at; }).length;
    var h = '<h1>Notifications</h1><p class="sub">Signup alerts and system messages. Email delivery needs Resend + Edge Function (see EMAIL_SETUP.md).</p>';
    h += '<div class="stats">' +
      (typeof statCard === 'function' ? statCard('Total', rows.length) + statCard('Unread', unread) : '') +
      '</div>';
    if (!notifyTable) {
      h += '<div class="pending-banner"><b>Notifications table missing.</b> Run supabase-email.sql in Supabase SQL Editor.</div>';
    }
    if (!rows.length) {
      return h + '<div class="card empty">No notifications yet. New signups will appear here.</div>';
    }
    h += '<div class="card">';
    rows.forEach(function (n) {
      h += '<div class="risk-row" style="align-items:flex-start">' +
        '<div style="flex:1"><b>' + (typeof esc === 'function' ? esc(n.title) : n.title) + '</b>' +
        '<div style="color:var(--muted);font-size:.88rem;margin-top:4px">' +
        (typeof esc === 'function' ? esc(n.body || '') : (n.body || '')) + '</div>' +
        '<div style="color:var(--muted-2);font-size:.78rem;margin-top:4px">' +
        String(n.created_at || '').replace('T', ' ').slice(0, 16) +
        (n.read_at ? ' · read' : ' · unread') + '</div></div></div>';
    });
    h += '</div>';
    h += '<div class="bar"><button class="btn s o" data-act="markNotifsRead">Mark all read</button></div>';
    return h;
  };

  whenReady(function () {
    if (typeof PAGES !== 'undefined') {
      PAGES.notifications = { label: 'Notifications', fn: function () { return pageNotifications(); } };
    }
    if (typeof NAV_ADMIN !== 'undefined') {
      var g = NAV_ADMIN.find(function (x) { return x[0] === 'Control'; });
      if (g && g[1].indexOf('notifications') < 0) g[1].unshift('notifications');
    }
    if (typeof ACTIONS !== 'undefined') {
      ACTIONS.markNotifsRead = async function () {
        if (!currentUser || !useCloud || !notifyTable) return;
        try {
          await sb.from('notifications').update({ read_at: new Date().toISOString() })
            .eq('user_id', currentUser.id).is('read_at', null);
        } catch (e) {}
        if (typeof render === 'function') render();
      };
    }

    if (typeof enterApp === 'function' && !enterApp.__emailHook) {
      var _enter = enterApp;
      window.enterApp = async function (user) {
        var existed = typeof getProfile === 'function' && !!getProfile(user.id);
        await _enter(user);
        if (!existed && currentUser) {
          try { await notifyAdminsOfSignup(currentUser); } catch (e) {}
        }
      };
      window.enterApp.__emailHook = true;
    }

    if (typeof render === 'function' && currentUser) {
      try { render({ keepScroll: true }); } catch (e) {}
    }
  });
})();
