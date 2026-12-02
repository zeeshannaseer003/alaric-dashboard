/* Alaric — stable build + audit trail overlay */
(async function () {
  const urls = [
    'https://cdn.jsdelivr.net/gh/zeeshannaseer003/alaric-dashboard@999d758/app.js',
    'https://raw.githubusercontent.com/zeeshannaseer003/alaric-dashboard/999d758/app.js'
  ];
  let src = null;
  for (const u of urls) {
    try {
      const r = await fetch(u, { cache: 'no-store' });
      if (r.ok) { src = await r.text(); break; }
    } catch (e) {}
  }
  if (!src) {
    document.body.insertAdjacentHTML('afterbegin', '<p style="padding:24px;font-family:system-ui">Could not load Alaric. Hard-refresh or check network.</p>');
    return;
  }
  (0, eval)(src);

  if (typeof cache !== 'undefined' && !cache.activity) cache.activity = [];
  if (typeof activityTable === 'undefined') var activityTable = true;
  if (typeof window._auditFilter === 'undefined') window._auditFilter = 'all';

  async function logActivity(action, target, detail) {
    if (!currentUser) return;
    const row = {
      actor_id: currentUser.id,
      action: String(action || '').slice(0, 80),
      target: String(target || '').slice(0, 200),
      detail: String(detail || '').slice(0, 400)
    };
    try {
      if (useCloud && activityTable) {
        const r = await sb.from('activity_logs').insert({
          actor_id: row.actor_id, action: row.action, target: row.target || null, detail: row.detail || null
        }).select().single();
        if (r.error) {
          if ((r.error.message || '').toLowerCase().indexOf('does not exist') > -1) activityTable = false;
          return;
        }
        cache.activity.unshift({
          id: r.data.id, actor_id: r.data.actor_id, action: r.data.action,
          target: r.data.target || '', detail: r.data.detail || '', created: r.data.created_at
        });
        if (cache.activity.length > 400) cache.activity.length = 400;
        return;
      }
      cache.activity.unshift(Object.assign({}, row, {
        id: (typeof uid === 'function' ? uid() : String(Date.now())),
        created: new Date().toISOString()
      }));
      if (cache.activity.length > 400) cache.activity.length = 400;
    } catch (e) {}
  }
  window.logActivity = logActivity;

  async function loadActivityOnce() {
    if (!currentUser || !useCloud) return;
    try {
      const r = await sb.from('activity_logs')
        .select('id,actor_id,action,target,detail,created_at')
        .order('created_at', { ascending: false })
        .limit(200);
      if (r.error) {
        if ((r.error.message || '').toLowerCase().indexOf('does not exist') > -1) activityTable = false;
        return;
      }
      activityTable = true;
      cache.activity = (r.data || []).map(function (a) {
        return {
          id: a.id, actor_id: a.actor_id, action: a.action,
          target: a.target || '', detail: a.detail || '', created: a.created_at
        };
      });
    } catch (e) {}
  }

  function auditMatches(a, filter) {
    if (filter === 'all') return true;
    const s = (a.action || '').toLowerCase();
    if (filter === 'access') return /approv|reject|official|admin|member|premium|access|status|role/.test(s);
    if (filter === 'posts') return /post|question|comment/.test(s);
    if (filter === 'services') return /service|request|accept|declin/.test(s);
    if (filter === 'signup') return /signup|sign.?up|register|new signup/.test(s);
    return true;
  }

  window.pageActivity = function () {
    if (!isAdmin()) return '<div class="card empty">Admin only.</div>';
    const filter = window._auditFilter || 'all';
    const all = (cache.activity || []).slice()
      .sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); });
    const rows = all.filter(function (a) { return auditMatches(a, filter); }).slice(0, 200);
    const chip = function (id, label) {
      return '<button class="btn s ' + (filter === id ? '' : 'o') + '" data-act="auditFilter" data-id="' + id + '">' + label + '</button>';
    };
    let h = '<h1>Audit trail</h1><p class="sub">Who did what, and when. Approvals, roles, posts, and service decisions.</p>';
    if (useCloud && !activityTable) {
      h += '<div class="pending-banner"><b>Audit table missing.</b> In Supabase SQL Editor run the activity_logs section from supabase-setup.sql so the trail is shared across devices.</div>';
    }
    h += '<div class="stats">' +
      statCard('Events', all.length) +
      statCard('Showing', rows.length) +
      statCard('Source', useCloud && activityTable ? 'Shared' : 'Local', true) +
      '</div>';
    h += '<div class="bar">' +
      chip('all', 'All') + chip('access', 'Access') + chip('posts', 'Posts') +
      chip('services', 'Services') + chip('signup', 'Signups') +
      '<button class="btn s o" data-act="refresh">Refresh</button></div>';
    if (!rows.length) {
      return h + '<div class="card empty">No audit events in this filter yet. Approve a member or post a question.</div>';
    }
    h += '<div class="card"><div class="table-wrap"><table><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Detail</th></tr>';
    rows.forEach(function (a) {
      h += '<tr><td style="white-space:nowrap">' + esc(String(a.created || '').replace('T', ' ').slice(0, 16)) +
        '</td><td>' + esc(publicName(a.actor_id) || '-') +
        '</td><td><b>' + esc(a.action) + '</b></td><td>' + esc(a.target || '-') +
        '</td><td style="color:var(--muted);font-size:.85rem">' + esc(a.detail || '') + '</td></tr>';
    });
    return h + '</table></div></div>';
  };

  if (typeof PAGES !== 'undefined') {
    PAGES.activity = { label: 'Audit trail', fn: pageActivity };
  }
  if (typeof NAV_ADMIN !== 'undefined') {
    const g = NAV_ADMIN.find(function (x) { return x[0] === 'Control'; });
    if (g && g[1].indexOf('activity') < 0) g[1].push('activity');
  }
  if (typeof ACTIONS !== 'undefined') {
    ACTIONS.auditFilter = function (id) {
      window._auditFilter = id || 'all';
      if (typeof render === 'function') render();
    };
  }

  if (typeof changeAccess === 'function') {
    const _ca = changeAccess;
    window.changeAccess = async function (id, patch, doneMsg, confirmMsg) {
      const p = getProfile(id);
      await _ca(id, patch, doneMsg, confirmMsg);
      if (p) {
        const bits = [];
        if (patch.status) bits.push('status=' + patch.status);
        if (patch.role) bits.push('role=' + patch.role);
        if ('tier' in patch) bits.push('tier=' + (patch.tier || 'none'));
        await logActivity(doneMsg || 'Access change', fullName(p) || p.email || id, bits.join(', '));
      }
    };
  }

  if (typeof ACTIONS !== 'undefined' && ACTIONS.post) {
    const _post = ACTIONS.post;
    ACTIONS.post = async function (id, btn) {
      const title = ($('npTitle') && $('npTitle').value || '').trim();
      const vis = (document.querySelector('input[name=vis]:checked') || {}).value || 'members';
      await _post(id, btn);
      if (title) await logActivity('Posted question', title.slice(0, 80), 'visibility=' + vis);
    };
  }

  if (typeof acceptRequest === 'function') {
    const _acc = acceptRequest;
    window.acceptRequest = async function (id, slot) {
      const r = (cache.requests || []).find(function (x) { return x.id === id; });
      await _acc(id, slot);
      if (r) await logActivity('Accepted service request', r.name || r.email || id, r.service || '');
    };
  }
  if (typeof declineRequest === 'function') {
    const _dec = declineRequest;
    window.declineRequest = async function (id) {
      const r = (cache.requests || []).find(function (x) { return x.id === id; });
      await _dec(id);
      if (r) await logActivity('Declined service request', r.name || r.email || id, r.service || '');
    };
  }

  if (typeof enterApp === 'function') {
    const _enter = enterApp;
    window.enterApp = async function (user) {
      const existed = typeof getProfile === 'function' && !!getProfile(user.id);
      await _enter(user);
      if (!existed && currentUser) {
        await logActivity('New signup', fullName(currentUser) || currentUser.email, currentUser.specialty || '');
      }
      await loadActivityOnce();
      if (typeof render === 'function') render({ keepScroll: true });
    };
  }

  if (currentUser) {
    await loadActivityOnce();
    if (typeof render === 'function') render({ keepScroll: true });
  }
})();
