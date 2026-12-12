/* Alaric extras: work queue, members CSV, member tip */
(function () {
  function whenReady(fn) {
    var n = 0;
    (function tick() {
      if (typeof isAdmin === 'function' && typeof render === 'function') return fn();
      if (++n > 80) return;
      setTimeout(tick, 100);
    })();
  }

  function csvEscape(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportMembersCsv() {
    if (!isAdmin()) return;
    var rows = (typeof getProfiles === 'function' ? getProfiles() : []).slice();
    var header = ['first', 'last', 'email', 'specialty', 'role', 'status', 'tier', 'created'];
    var lines = [header.join(',')];
    rows.forEach(function (p) {
      lines.push([
        csvEscape(p.first), csvEscape(p.last), csvEscape(p.email),
        csvEscape(p.specialty), csvEscape(p.role), csvEscape(p.status),
        csvEscape(p.tier), csvEscape(p.created)
      ].join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'alaric-members.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    if (typeof toast === 'function') toast('Members CSV downloaded');
  }

  whenReady(function () {
    if (typeof ACTIONS !== 'undefined') {
      ACTIONS.exportMembers = function () { exportMembersCsv(); };
    }

    if (typeof pageAdminMembers === 'function' && !pageAdminMembers.__x) {
      var _mem = pageAdminMembers;
      window.pageAdminMembers = function () {
        var h = _mem();
        return h.replace(
          '<h1>Members</h1>',
          '<h1>Members</h1><div class="bar"><button class="btn s o" data-act="exportMembers">Export CSV</button></div>'
        );
      };
      window.pageAdminMembers.__x = true;
    }

    if (typeof pageAdminOverview === 'function' && !pageAdminOverview.__x) {
      var _ov = pageAdminOverview;
      window.pageAdminOverview = function () {
        var h = _ov();
        var waiting = (typeof pendingList === 'function' ? pendingList() : []).length;
        var newReqs = (cache.requests || []).filter(function (r) { return r.status === 'new'; }).length;
        var queue =
          '<div class="card" style="margin-bottom:14px">' +
          '<b>Today\'s work queue</b>' +
          '<div class="sub" style="margin:6px 0 10px">Finish these first, then browse the rest.</div>' +
          '<div class="bar">' +
          '<button class="btn s" data-act="nav" data-id="approvals">Approvals (' + waiting + ')</button>' +
          '<button class="btn s o" data-act="nav" data-id="services">Service requests (' + newReqs + ')</button>' +
          '<button class="btn s o" data-act="nav" data-id="activity">Audit trail</button>' +
          '<button class="btn s o" data-act="nav" data-id="risk">Risk checklist</button>' +
          '</div></div>';
        var i = h.indexOf('</p>');
        if (i > -1) h = h.slice(0, i + 4) + queue + h.slice(i + 4);
        else h = queue + h;
        return h;
      };
      window.pageAdminOverview.__x = true;
    }

    if (typeof pageMemberHome === 'function' && !pageMemberHome.__x) {
      var _mh = pageMemberHome;
      window.pageMemberHome = function () {
        var h = _mh();
        if (typeof isApproved === 'function' && isApproved() && h.indexOf('Chat is only with admin') < 0) {
          h += '<div class="disc-bar"><b>Tip.</b> Use Questions to learn from peers. Chat is only with admin — not other members.</div>';
        }
        return h;
      };
      window.pageMemberHome.__x = true;
    }

    if (typeof render === 'function' && currentUser) {
      try { render({ keepScroll: true }); } catch (e) {}
    }
  });
})();
