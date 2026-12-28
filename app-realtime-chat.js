/* Alaric realtime chat — new messages appear without refresh */
(function () {
  var channel = null;
  var unread = 0;
  var lastToastAt = 0;

  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof sb !== 'undefined' && typeof enterApp === 'function' && typeof render === 'function') return fn();
    if (tries > 150) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function isChatPage() {
    try {
      return typeof page !== 'undefined' && (page === 'chat' || page === 'Chat');
    } catch (e) {
      return false;
    }
  }

  function mapMsg(row) {
    return {
      id: row.id,
      user_id: row.user_id,
      body: row.body,
      created: row.created_at || row.created || new Date().toISOString()
    };
  }

  function alreadyHave(id) {
    try {
      if (typeof getChat === 'function') {
        return getChat().some(function (m) { return m.id === id; });
      }
      if (typeof cache !== 'undefined' && cache.chat) {
        return cache.chat.some(function (m) { return m.id === id; });
      }
    } catch (e) {}
    return false;
  }

  function pushMsg(msg) {
    try {
      if (typeof cache === 'undefined' || !cache) return;
      if (!Array.isArray(cache.chat)) cache.chat = [];
      if (msg.id && cache.chat.some(function (m) { return m.id === msg.id; })) return false;
      cache.chat.push(msg);
      return true;
    } catch (e) {
      return false;
    }
  }

  function dmTo(msg) {
    try {
      if (typeof dmParse === 'function') {
        var d = dmParse(msg.body);
        return d ? d.to : null;
      }
    } catch (e) {}
    var m = /^@@to:([0-9a-fA-F-]{36})@@/.exec(msg.body || '');
    return m ? m[1] : null;
  }

  function involvesMe(msg) {
    try {
      if (typeof currentUser === 'undefined' || !currentUser) return false;
      var me = currentUser.id;
      if (msg.user_id === me) return true;
      var to = dmTo(msg);
      if (to === me) return true;
      if (typeof isAdmin === 'function' && isAdmin()) return true;
    } catch (e) {}
    return false;
  }

  function showLiveBadge() {
    try {
      var side = document.getElementById('side');
      if (!side) return;
      var btns = side.querySelectorAll('[data-act="nav"][data-id="chat"], [data-id="chat"]');
      btns.forEach(function (b) {
        var base = (b.textContent || '').replace(/\s*\(\d+\)\s*$/, '').replace(/\s*•\s*$/, '').trim();
        if (!base) base = 'Chat';
        if (unread > 0 && !isChatPage()) {
          b.textContent = base + ' (' + unread + ')';
          b.style.fontWeight = '700';
        } else {
          b.textContent = base.replace(/\s*\(\d+\)$/, '');
          b.style.fontWeight = '';
        }
      });
    } catch (e) {}
  }

  function toastNew(msg) {
    var now = Date.now();
    if (now - lastToastAt < 1200) return;
    lastToastAt = now;
    try {
      if (msg.user_id === currentUser.id) return;
      var who = 'New message';
      try {
        if (typeof publicName === 'function') who = publicName(msg.user_id);
        else if (typeof isAdmin === 'function' && isAdmin()) who = 'Member';
        else who = 'Admin';
      } catch (e) {}
      if (typeof toast === 'function') toast(who + ' sent a message', 'ok');
    } catch (e) {}
  }

  function scrollChat() {
    try {
      var box = document.querySelector('.chat-box');
      if (box) box.scrollTop = box.scrollHeight;
    } catch (e) {}
  }

  function onInsert(row) {
    if (!row) return;
    var msg = mapMsg(row);
    if (alreadyHave(msg.id)) return;
    if (!involvesMe(msg)) return;
    if (!pushMsg(msg)) return;

    var mine = false;
    try { mine = typeof currentUser !== 'undefined' && currentUser && msg.user_id === currentUser.id; } catch (e) {}

    if (!mine) {
      if (!isChatPage()) unread += 1;
      toastNew(msg);
      showLiveBadge();
    }

    if (isChatPage()) {
      unread = 0;
      showLiveBadge();
      try {
        if (typeof render === 'function') render({ keepScroll: true });
      } catch (e) {}
      setTimeout(scrollChat, 50);
    }
  }

  function subscribe() {
    if (!sb || channel) return;
    try {
      channel = sb
        .channel('alaric-chat-live')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'chat_messages' },
          function (payload) {
            try {
              onInsert(payload.new);
            } catch (e) {
              console.warn('realtime chat', e);
            }
          }
        )
        .subscribe(function (status) {
          console.log('[Alaric chat realtime]', status);
        });
    } catch (e) {
      console.warn('subscribe chat', e);
    }
  }

  whenReady(function () {
    try {
      if (typeof goTo === 'function' && !goTo.__rtChat) {
        var _go = goTo;
        window.goTo = function (id) {
          if (id === 'chat') {
            unread = 0;
            showLiveBadge();
          }
          return _go.apply(this, arguments);
        };
        window.goTo.__rtChat = true;
      }
    } catch (e) {}

    try {
      if (typeof PAGES !== 'undefined' && PAGES.chat && !PAGES.chat.__rt) {
        var _fn = PAGES.chat.fn;
        PAGES.chat.fn = function () {
          var html = _fn.apply(this, arguments);
          if (typeof html === 'string') {
            html = html.replace(/>Refresh</g, '>Live</');
            html = html.replace(
              'Members ek doosre se nahi.',
              'Messages appear instantly — no refresh needed.'
            );
            html = html.replace(
              'You cannot message other members.',
              'Messages appear instantly. You cannot message other members.'
            );
          }
          setTimeout(scrollChat, 80);
          return html;
        };
        PAGES.chat.__rt = true;
      }
    } catch (e) {}

    try {
      if (typeof enterApp === 'function' && !enterApp.__rtChat) {
        var _enter = enterApp;
        window.enterApp = async function (user) {
          var r = await _enter.apply(this, arguments);
          subscribe();
          return r;
        };
        window.enterApp.__rtChat = true;
      }
    } catch (e) {}

    try {
      if (typeof currentUser !== 'undefined' && currentUser) subscribe();
    } catch (e) {}

    // Fallback poll if Realtime not enabled on table yet
    setInterval(async function () {
      try {
        if (typeof currentUser === 'undefined' || !currentUser) return;
        if (typeof useCloud !== 'undefined' && useCloud === false) return;
        if (typeof sb === 'undefined') return;
        var r = await sb.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(30);
        if (r.error || !r.data) return;
        var added = 0;
        r.data.forEach(function (row) {
          var msg = mapMsg(row);
          if (alreadyHave(msg.id)) return;
          if (!involvesMe(msg)) return;
          if (pushMsg(msg)) {
            added++;
            if (msg.user_id !== currentUser.id) {
              if (!isChatPage()) unread++;
            }
          }
        });
        if (added) {
          showLiveBadge();
          if (isChatPage()) {
            unread = 0;
            try { render({ keepScroll: true }); } catch (e) {}
            setTimeout(scrollChat, 50);
          } else if (unread > 0) {
            try { if (typeof toast === 'function') toast('New chat message', 'ok'); } catch (e) {}
          }
        }
      } catch (e) {}
    }, 8000);

    try {
      if (!document.getElementById('alaric-rt-css')) {
        var s = document.createElement('style');
        s.id = 'alaric-rt-css';
        s.textContent =
          '.chat-box{scroll-behavior:smooth}' +
          '.chat-live-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:#22c55e;margin-right:6px;box-shadow:0 0 0 0 rgba(34,197,94,.5);animation:alaricPulse 1.6s infinite}' +
          '@keyframes alaricPulse{0%{box-shadow:0 0 0 0 rgba(34,197,94,.45)}70%{box-shadow:0 0 0 8px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}';
        document.head.appendChild(s);
      }
    } catch (e) {}
  });
})();
