/* Alaric — restore stable build + activity log overlay */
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
        return;
      }
      cache.activity.unshift(Object.assign({}, row, {
        id: (typeof uid === 'function' ? uid() : String(Date.now())),
        created: new Date().toISOString()
      }));
    } catch (e) {}
  }
  window.logActivity = logActivity;

  async function loadActivityOnce() {
    if (!currentUser || !useCloud) return;
    try {
      const r = await sb.from('activity_logs')
        .select('id,actor_id,action,target,detail,created_at')
        .order('created_at', { ascending: false })
        .limit(150);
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

  window.pageActivity = function () {
    if (!isAdmin()) return '<div class="card empty">Admin only.</div>';
    const rows = (cache.activity || []).slice()
      .sort(function (a, b) { return String(b.created || '').localeCompare(String(a.created || '')); })
      .slice(0, 150);
    let h = '<h1>Activity log</h1><p class="sub">Approvals, role changes, posts, and service requests.</p>';
    if (useCloud && !activityTable) {
      h += '<div class="pending-banner"><b>Activity table missing.</b> In Supabase SQL Editor run the activity_logs section from supabase-setup.sql.</div>';
    }
    h += '<div class="stats">' + statCard('Events', rows.length) + statCard('Source', useCloud && activityTable ? 'Shared' : 'Local', true) + '</div>';
    h += '<div class="bar"><button class="btn s o" data-act="refresh">Refresh</button></div>';
    if (!rows.length) return h + '<div class="card empty">No activity yet. Approve a member or post a question.</div>';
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
    PAGES.activity = { label: 'Activity', fn: pageActivity };
  }
  if (typeof NAV_ADMIN !== 'undefined') {
    const g = NAV_ADMIN.find(function (x) { return x[0] === 'Control'; });
    if (g && g[1].indexOf('activity') < 0) g[1].push('activity');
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

  if (typeof enterApp === 'function') {
    const _enter = enterApp;
    window.enterApp = async function (user) {
      await _enter(user);
      await loadActivityOnce();
      if (typeof render === 'function') render({ keepScroll: true });
    };
  }

  if (currentUser) {
    await loadActivityOnce();
    if (typeof render === 'function') render({ keepScroll: true });
  }
})();
