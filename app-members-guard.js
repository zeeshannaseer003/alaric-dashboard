/* Keep members stable: never auto-remove; never reset approved status on login */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof saveProfile === 'function' && typeof enterApp === 'function') return fn();
    if (tries > 80) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 100);
  }

  whenReady(function () {
    try {
      if (typeof saveProfile === 'function' && !saveProfile.__memberGuard) {
        var _save = saveProfile;
        window.saveProfile = async function (patch, opts) {
          try {
            if (patch && patch.id && typeof getProfile === 'function') {
              var prev = getProfile(patch.id);
              if (prev && prev.status === 'approved') {
                if (patch.status === 'pending' && patch.__force !== true) {
                  delete patch.status;
                }
                ['first', 'last', 'email', 'specialty', 'role', 'photo'].forEach(function (k) {
                  if (k in patch && (patch[k] === '' || patch[k] == null) && prev[k]) {
                    delete patch[k];
                  }
                });
              }
            }
          } catch (e) {}
          return _save(patch, opts);
        };
        window.saveProfile.__memberGuard = true;
      }
    } catch (e) {}

    try {
      if (typeof enterApp === 'function' && !enterApp.__memberGuard) {
        var _enter = enterApp;
        window.enterApp = async function (user) {
          await _enter(user);
          try {
            if (typeof getProfile === 'function' && user && user.id) {
              var p = getProfile(user.id);
              if (p && p.status === 'approved') {
                try { status = 'approved'; } catch (e1) {}
                try {
                  if (currentUser) currentUser.status = 'approved';
                } catch (e2) {}
              }
              if (typeof isAdminEmail === 'function' && isAdminEmail(user.email || (currentUser && currentUser.email))) {
                try { status = 'approved'; role = 'admin'; } catch (e3) {}
              }
            }
          } catch (e) {}
        };
        window.enterApp.__memberGuard = true;
      }
    } catch (e) {}

    try {
      if (typeof ACTIONS !== 'undefined') {
        var block = function (name) {
          if (!ACTIONS[name]) return;
          var orig = ACTIONS[name];
          ACTIONS[name] = async function (id) {
            if (!id) {
              toast('Select one member to remove.', 'error');
              return;
            }
            return orig.apply(this, arguments);
          };
        };
        block('delMember');
        block('removeMember');
        block('deleteProfile');
      }
    } catch (e) {}
  });
})();
