/* Alaric TEST MODE + admin/member side fixes */
(function () {
  window.ALARIC_TEST_MODE = true;

  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof ACTIONS !== 'undefined' && typeof PAGES !== 'undefined') return fn();
    if (tries > 100) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function toastSafe(msg, kind) {
    try {
      if (typeof toast === 'function') toast(msg, kind);
      else console.log('[Alaric]', msg);
    } catch (e) {
      console.log('[Alaric]', msg);
    }
  }

  function meIsAdmin() {
    try {
      if (typeof isAdmin === 'function' && isAdmin()) return true;
    } catch (e) {}
    try {
      if (typeof isAdminEmail === 'function' && typeof currentUser !== 'undefined' && currentUser) {
        return isAdminEmail(currentUser.email);
      }
    } catch (e) {}
    return false;
  }

  function profileCount() {
    try {
      return (typeof getProfiles === 'function' ? getProfiles() : []).length;
    } catch (e) {
      return 0;
    }
  }

  function postCount() {
    try {
      return (typeof getPosts === 'function' ? getPosts() : []).length;
    } catch (e) {
      return 0;
    }
  }

  function pendingCount() {
    try {
      return (typeof pendingList === 'function' ? pendingList() : []).length;
    } catch (e) {
      return 0;
    }
  }

  function injectTestBanner() {
    if (document.getElementById('alaricTestBanner')) return;
    var b = document.createElement('div');
    b.id = 'alaricTestBanner';
    b.innerHTML =
      '<b>TEST MODE ON</b> · Fixes active for admin/member side · ' +
      '<span id="alaricTestStats"></span>';
    document.body.appendChild(b);
  }

  function updateTestStats() {
    var el = document.getElementById('alaricTestStats');
    if (!el) return;
    el.textContent =
      'Profiles: ' + profileCount() +
      ' · Posts: ' + postCount() +
      ' · Pending: ' + pendingCount() +
      (meIsAdmin() ? ' · You: ADMIN' : ' · You: MEMBER');
  }

  async function reloadAll() {
    try {
      if (typeof loadAllData === 'function' && typeof currentUser !== 'undefined' && currentUser) {
        await loadAllData(currentUser.id);
      }
    } catch (e) {
      console.warn('reloadAll', e);
    }
    updateTestStats();
    try {
      if (typeof render === 'function') render({ keepScroll: true });
    } catch (e) {}
  }

  async function approveAllPending() {
    if (!meIsAdmin()) return toastSafe('Admin only', 'error');
    var list = [];
    try {
      list = typeof pendingList === 'function' ? pendingList() : [];
    } catch (e) {}
    if (!list.length) return toastSafe('No pending members');
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      try {
        if (typeof saveProfile === 'function') {
          await saveProfile({
            id: p.id,
            status: 'approved',
            verifyRequested: false,
            __force: true
          });
          n++;
        }
      } catch (e) {
        console.warn('approve', p.id, e);
      }
    }
    toastSafe('Approved ' + n + ' member(s)');
    await reloadAll();
  }

  function pageTestLab() {
    var h = '<h1>Test lab</h1><p class="sub">Admin tools while TEST MODE is on. Members stay until you reject/remove them.</p>';
    h += '<div class="stats">';
    h += '<div class="stat"><div class="v">' + profileCount() + '</div><div class="l">Profiles</div></div>';
    h += '<div class="stat"><div class="v">' + postCount() + '</div><div class="l">Posts</div></div>';
    h += '<div class="stat"><div class="v">' + pendingCount() + '</div><div class="l">Pending</div></div>';
    h += '</div>';
    h += '<div class="card"><div class="bar">';
    h += '<button class="btn" data-act="testReload">Reload data</button>';
    h += '<button class="btn" data-act="testApproveAll">Approve all pending</button>';
    h += '<button class="btn o" data-act="testReveal">Force show dashboard</button>';
    h += '<button class="btn o" data-act="refresh">Refresh page data</button>';
    h += '</div>';
    h += '<p class="sub" style="margin-top:12px">If members list looks empty, press <b>Reload data</b>. If login screen sticks, press <b>Force show dashboard</b>.</p></div>';

    try {
      var pend = typeof pendingList === 'function' ? pendingList() : [];
      h += '<h2 class="ps-h2">Pending members</h2>';
      if (!pend.length) {
        h += '<div class="card empty">No pending members.</div>';
      } else {
        h += '<div class="card"><div class="table-wrap"><table><tr><th>Name</th><th>Email</th><th>Specialty</th><th></th></tr>';
        pend.forEach(function (p) {
          var name = ((p.first || '') + ' ' + (p.last || '')).trim() || 'Member';
          h +=
            '<tr><td>' +
            name +
            '</td><td>' +
            (p.email || '') +
            '</td><td>' +
            (p.specialty || '—') +
            '</td><td><button class="btn s" data-act="approve" data-id="' +
            p.id +
            '">Approve</button> <button class="btn s o" data-act="reject" data-id="' +
            p.id +
            '">Reject</button></td></tr>';
        });
        h += '</table></div></div>';
      }
    } catch (e) {
      h += '<div class="card empty">Could not load pending list.</div>';
    }

    try {
      var posts = typeof getPosts === 'function' ? getPosts().slice(0, 8) : [];
      h += '<h2 class="ps-h2">Recent questions (admin sees all)</h2>';
      if (!posts.length) {
        h += '<div class="card empty">No questions yet.</div>';
      } else {
        h += '<div class="card">';
        posts.forEach(function (p) {
          h +=
            '<div style="padding:10px 0;border-bottom:1px solid rgba(15,23,42,.06)"><b>' +
            (p.title || 'Untitled') +
            '</b><div class="sub">' +
            String(p.body || '').slice(0, 120) +
            '</div></div>';
        });
        h += '</div>';
      }
    } catch (e) {}

    return h;
  }

  whenReady(function () {
    injectTestBanner();
    updateTestStats();

    try {
      if (typeof ACTIONS !== 'undefined') {
        ['approve', 'reject', 'makeOfficial', 'makeAdmin', 'makeMember'].forEach(function (name) {
          if (!ACTIONS[name]) return;
          var orig = ACTIONS[name];
          ACTIONS[name] = async function (id) {
            var prevSave = typeof saveProfile === 'function' ? saveProfile : null;
            if (prevSave) {
              window.saveProfile = async function (patch, opts) {
                if (patch && patch.id === id) {
                  patch = Object.assign({}, patch, { __force: true });
                }
                return prevSave(patch, opts);
              };
              if (prevSave.__memberGuard) window.saveProfile.__memberGuard = true;
            }
            try {
              await orig(id);
            } finally {
              if (prevSave) window.saveProfile = prevSave;
            }
            await reloadAll();
          };
        });

        ACTIONS.testReload = async function () {
          await reloadAll();
          toastSafe('Data reloaded');
        };
        ACTIONS.testApproveAll = function () {
          approveAllPending();
        };
        ACTIONS.testReveal = function () {
          if (typeof window.__alaricRevealApp === 'function') window.__alaricRevealApp();
          else {
            var auth = document.getElementById('authScreen');
            var app = document.getElementById('app');
            if (auth) {
              auth.classList.add('hide');
              auth.style.setProperty('display', 'none', 'important');
            }
            if (app) {
              app.classList.add('show');
              app.style.setProperty('display', 'flex', 'important');
            }
          }
          toastSafe('Dashboard forced visible');
        };
      }
    } catch (e) {
      console.warn('ACTIONS wrap', e);
    }

    try {
      if (typeof PAGES !== 'undefined') {
        PAGES.testLab = {
          label: 'Test lab',
          fn: pageTestLab
        };
      }
      if (typeof NAV_ADMIN !== 'undefined') {
        var g = NAV_ADMIN.find(function (x) {
          return x[0] === 'Control';
        });
        if (g && g[1].indexOf('testLab') < 0) g[1].unshift('testLab');
      }
    } catch (e) {}

    try {
      if (typeof render === 'function') {
        var _render = render;
        window.render = function (opts) {
          var r = _render(opts);
          try {
            injectTestBanner();
            updateTestStats();
          } catch (e) {}
          return r;
        };
      }
    } catch (e) {}

    try {
      if (typeof enterApp === 'function') {
        var _enter = enterApp;
        window.enterApp = async function (user) {
          try {
            await _enter(user);
          } catch (err) {
            console.warn('enterApp error (test mode keep session)', err);
            if (typeof window.__alaricRevealApp === 'function') window.__alaricRevealApp();
            toastSafe('Loaded with warnings — check Test lab', 'error');
          }
          updateTestStats();
          if (typeof window.__alaricRevealApp === 'function') window.__alaricRevealApp();
        };
      }
    } catch (e) {}

    setTimeout(function () {
      updateTestStats();
    }, 1500);
  });
})();
