/* Alaric member permanence — never wipe approved members on deploy/login/update */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof saveProfile === 'function' && typeof enterApp === 'function' && typeof sb !== 'undefined') return fn();
    if (tries > 120) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function toastSafe(msg, kind) {
    try {
      if (typeof toast === 'function') toast(msg, kind);
    } catch (e) {}
  }

  async function fetchRemoteProfile(id) {
    if (!id || typeof sb === 'undefined') return null;
    try {
      var r = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
      if (r.error) {
        console.warn('[guard] fetch profile', r.error.message);
        return null;
      }
      if (!r.data) return null;
      var p = r.data;
      return {
        id: p.id,
        email: p.email || '',
        first: p.first_name || '',
        last: p.last_name || '',
        specialty: p.specialty || '',
        role: p.role || 'member',
        status: p.status || 'pending',
        photo: p.photo || '',
        bio: p.bio || '',
        tier: p.tier || '',
        verifyRequested: !!p.verify_requested,
        created: p.created_at
      };
    } catch (e) {
      console.warn('[guard] fetch', e);
      return null;
    }
  }

  function cachePut(profile) {
    try {
      if (!profile || !profile.id || typeof cache === 'undefined') return;
      if (!Array.isArray(cache.profiles)) cache.profiles = [];
      var i = cache.profiles.findIndex(function (x) { return x.id === profile.id; });
      if (i >= 0) cache.profiles[i] = Object.assign({}, cache.profiles[i], profile);
      else cache.profiles.push(profile);
    } catch (e) {}
  }

  whenReady(function () {
    if (typeof saveProfile === 'function') {
      var _save = saveProfile;
      window.saveProfile = async function (patch, opts) {
        opts = opts || {};
        if (!patch || !patch.id) return _save(patch, opts);

        var remote = null;
        try {
          remote = await fetchRemoteProfile(patch.id);
        } catch (e) {}

        if (remote) {
          cachePut(remote);

          if (remote.status === 'approved' || remote.status === 'official') {
            if (patch.status === 'pending' && patch.__force !== true) {
              delete patch.status;
            }
            if (patch.status === 'rejected' && patch.__force !== true) {
              delete patch.status;
            }
          }

          if (typeof isAdminEmail === 'function' && isAdminEmail(remote.email)) {
            patch.role = 'admin';
            patch.status = 'approved';
          }

          ['first', 'last', 'email', 'specialty', 'photo', 'role'].forEach(function (k) {
            if (k in patch && (patch[k] === '' || patch[k] == null) && remote[k]) {
              delete patch[k];
            }
          });

          if (opts.createOnly) {
            return true;
          }
        }

        if (!remote && opts.createOnly) {
          return _save(patch, opts);
        }

        try {
          var prev = typeof getProfile === 'function' ? getProfile(patch.id) : null;
          if (prev && prev.status === 'approved' && patch.status === 'pending' && patch.__force !== true) {
            delete patch.status;
          }
        } catch (e) {}

        return _save(patch, opts);
      };
      window.saveProfile.__memberGuard = true;
    }

    if (typeof enterApp === 'function') {
      var _enter = enterApp;
      window.enterApp = async function (user) {
        try {
          if (user && user.id) {
            var me = await fetchRemoteProfile(user.id);
            if (me) {
              cachePut(me);
              try {
                if (me.status === 'approved') status = 'approved';
              } catch (e) {}
            }
          }
        } catch (e) {}

        await _enter(user);

        try {
          if (user && user.id) {
            var again = await fetchRemoteProfile(user.id);
            if (again) {
              cachePut(again);
              try {
                if (currentUser && currentUser.id === again.id) {
                  currentUser.status = again.status;
                  currentUser.role = again.role;
                  currentUser.first = again.first || currentUser.first;
                  currentUser.last = again.last || currentUser.last;
                }
                if (again.status === 'approved') status = 'approved';
                if (again.role) role = again.role;
              } catch (e) {}
            }
          }
          if (typeof isAdminEmail === 'function' && user && isAdminEmail(user.email)) {
            try {
              status = 'approved';
              role = 'admin';
              if (currentUser) {
                currentUser.status = 'approved';
                currentUser.role = 'admin';
              }
            } catch (e) {}
          }
        } catch (e) {}

        try {
          if (typeof loadAllData === 'function' && user) await loadAllData(user.id);
        } catch (e) {}
      };
      window.enterApp.__memberGuard = true;
    }

    if (typeof loadAllData === 'function' && !loadAllData.__memberMerge) {
      var _load = loadAllData;
      window.loadAllData = async function (selfId) {
        var snapshot = [];
        try {
          if (typeof cache !== 'undefined' && Array.isArray(cache.profiles)) {
            snapshot = cache.profiles.slice();
          }
        } catch (e) {}

        await _load(selfId);

        try {
          if (typeof cache !== 'undefined' && Array.isArray(cache.profiles)) {
            if (cache.profiles.length === 0 && snapshot.length > 0) {
              console.warn('[guard] empty profile load — restoring snapshot');
              cache.profiles = snapshot;
            } else if (snapshot.length) {
              var byId = {};
              cache.profiles.forEach(function (p) { byId[p.id] = p; });
              snapshot.forEach(function (p) {
                if (!byId[p.id]) cache.profiles.push(p);
              });
            }
          }
        } catch (e) {}
      };
      window.loadAllData.__memberMerge = true;
    }

    try {
      if (typeof ACTIONS !== 'undefined') {
        ['delMember', 'removeMember', 'deleteProfile'].forEach(function (name) {
          if (!ACTIONS[name]) return;
          var orig = ACTIONS[name];
          ACTIONS[name] = async function (id) {
            if (!id) {
              toastSafe('Select one member to remove.', 'error');
              return;
            }
            if (!confirm('Remove this member permanently?')) return;
            return orig.apply(this, arguments);
          };
        });
      }
    } catch (e) {}
  });
})();
