/* Alaric simple UI — easy access admin ↔ member, less clutter */
(function () {
  function whenReady(fn, tries) {
    tries = tries || 0;
    if (typeof PAGES !== 'undefined' && typeof NAV_MEMBER !== 'undefined' && typeof render === 'function') return fn();
    if (tries > 120) return;
    setTimeout(function () { whenReady(fn, tries + 1); }, 80);
  }

  function simplifyNav() {
    try {
      if (typeof NAV_MEMBER !== 'undefined') {
        NAV_MEMBER.length = 0;
        NAV_MEMBER.push(
          ['Main', ['home', 'chat', 'feed', 'ask']],
          ['More', ['saved', 'premium', 'myRequests', 'profile']]
        );
      }
      if (typeof NAV_ADMIN !== 'undefined') {
        NAV_ADMIN.length = 0;
        NAV_ADMIN.push(
          ['Main', ['members', 'chat', 'feed', 'approvals']],
          ['More', ['seeAll', 'services', 'content', 'premium', 'profile']]
        );
      }
    } catch (e) {
      console.warn('nav simplify', e);
    }
  }

  function simpleLabels() {
    try {
      if (!PAGES) return;
      var map = {
        home: 'Home',
        chat: 'Message admin',
        feed: 'Questions',
        ask: 'Ask',
        saved: 'Saved',
        premium: 'Services',
        myRequests: 'My requests',
        profile: 'Profile',
        members: 'Members',
        approvals: 'Approvals',
        seeAll: 'Overview',
        services: 'Service requests',
        content: 'Content'
      };
      if (typeof isAdmin === 'function' && isAdmin()) {
        map.chat = 'Member chat';
      }
      Object.keys(map).forEach(function (id) {
        if (PAGES[id]) PAGES[id].label = map[id];
      });
      if (PAGES.feed) {
        PAGES.feed.label = function () {
          try {
            return typeof isAdmin === 'function' && isAdmin() ? 'All questions' : 'Questions';
          } catch (e) {
            return 'Questions';
          }
        };
      }
      if (PAGES.chat) {
        PAGES.chat.label = function () {
          try {
            return typeof isAdmin === 'function' && isAdmin() ? 'Member chat' : 'Message admin';
          } catch (e) {
            return 'Chat';
          }
        };
      }
    } catch (e) {}
  }

  function injectQuickBar(html) {
    if (typeof html !== 'string') return html;
    var bar =
      '<div class="quick-bar">' +
      '<button type="button" class="btn quick-primary" data-act="nav" data-id="chat">Message admin</button>' +
      '<button type="button" class="btn o" data-act="nav" data-id="feed">Questions</button>' +
      '<button type="button" class="btn o" data-act="nav" data-id="ask">Ask</button>' +
      '</div>';
    try {
      if (typeof isAdmin === 'function' && isAdmin()) {
        bar =
          '<div class="quick-bar">' +
          '<button type="button" class="btn quick-primary" data-act="nav" data-id="members">Members</button>' +
          '<button type="button" class="btn o" data-act="nav" data-id="chat">Chat</button>' +
          '<button type="button" class="btn o" data-act="nav" data-id="approvals">Approvals</button>' +
          '<button type="button" class="btn o" data-act="nav" data-id="feed">Questions</button>' +
          '</div>';
      }
    } catch (e) {}
    return bar + html;
  }

  function wrapHome() {
    try {
      if (PAGES.home && PAGES.home.fn && !PAGES.home.__simple) {
        var _h = PAGES.home.fn;
        PAGES.home.fn = function () {
          var html = _h.apply(this, arguments);
          if (typeof html !== 'string') return html;
          html = html
            .replace('Member dashboard', 'Your space')
            .replace(
              'Waiting for approval. You can look around. Posting, answering, and admin chat open after an admin approves you.',
              'Waiting for approval. You can look around. Messaging and posts open after admin approves you.'
            )
            .replace('Other members and admin can see it', 'Visible to members and admin')
            .replace('Read, answer, and react', 'Read and reply')
            .replace('Private. Members cannot message each other', 'Private chat with admin only')
            .replace('Questions you bookmarked', 'Your saved items')
            .replace('Billing, credentialing, desk, marketing', 'Our service packages')
            .replace('Your consultation calls', 'Calls you requested');
          return injectQuickBar(html);
        };
        PAGES.home.__simple = true;
      }
    } catch (e) {}

    try {
      ['seeAll', 'approvals', 'members'].forEach(function (id) {
        if (!PAGES[id] || !PAGES[id].fn || PAGES[id].__simpleBar) return;
        var _f = PAGES[id].fn;
        PAGES[id].fn = function () {
          var html = _f.apply(this, arguments);
          if (id === 'seeAll' || id === 'approvals') return injectQuickBar(html);
          return html;
        };
        PAGES[id].__simpleBar = true;
      });
    } catch (e) {}
  }

  function wrapChatCopy() {
    try {
      if (!PAGES.chat || !PAGES.chat.fn || PAGES.chat.__simpleCopy) return;
      var _c = PAGES.chat.fn;
      PAGES.chat.fn = function () {
        var html = _c.apply(this, arguments);
        if (typeof html !== 'string') return html;
        html = html
          .replace('Chat with admin', 'Message admin')
          .replace(
            'Only the Alaric admin can see this. You cannot message other members.',
            'Private messages with admin. Other members cannot see this.'
          )
          .replace('Member Chat', 'Member chat')
          .replace(
            'Aap kisi bhi member se alag chat kar sakte ho. Members ek doosre se nahi.',
            'Pick a member and message them. Members cannot message each other.'
          )
          .replace('Messages appear instantly — no refresh needed.', 'Messages appear live — no refresh.')
          .replace(
            'Messages appear instantly. You cannot message other members.',
            'Messages appear live. Only admin can see this chat.'
          )
          .replace('Write the first one.', 'Send the first message.')
          .replace('Is member se abhi koi message nahi.', 'No messages yet with this member.')
          .replace('Koi member nahi.', 'No members yet.')
          .replace('Member select karo.', 'Select a member on the left.')
          .replace('Admin abhi available nahi.', 'Admin is not available yet.');
        return html;
      };
      PAGES.chat.__simpleCopy = true;
    } catch (e) {}
  }

  function floatingChatBtn() {
    try {
      if (document.getElementById('alaricFabChat')) return;
      var btn = document.createElement('button');
      btn.id = 'alaricFabChat';
      btn.type = 'button';
      btn.className = 'alaric-fab';
      btn.setAttribute('aria-label', 'Open chat');
      btn.textContent = 'Chat';
      btn.addEventListener('click', function () {
        try {
          if (typeof goTo === 'function') goTo('chat');
          else if (typeof ACTIONS !== 'undefined' && ACTIONS.nav) ACTIONS.nav('chat');
        } catch (e) {}
      });
      document.body.appendChild(btn);
    } catch (e) {}
  }

  function updateFabVisibility() {
    try {
      var fab = document.getElementById('alaricFabChat');
      if (!fab) return;
      var onChat = false;
      try { onChat = typeof page !== 'undefined' && page === 'chat'; } catch (e) {}
      var logged = false;
      try { logged = typeof currentUser !== 'undefined' && !!currentUser; } catch (e) {}
      fab.style.display = logged && !onChat ? 'flex' : 'none';
      try {
        fab.textContent = typeof isAdmin === 'function' && isAdmin() ? 'Chat' : 'Admin';
      } catch (e) {
        fab.textContent = 'Chat';
      }
    } catch (e) {}
  }

  whenReady(function () {
    simplifyNav();
    simpleLabels();
    wrapHome();
    wrapChatCopy();
    floatingChatBtn();

    try {
      if (typeof render === 'function' && !render.__simpleUi) {
        var _r = render;
        window.render = function (opts) {
          simpleLabels();
          var out = _r(opts);
          updateFabVisibility();
          return out;
        };
        window.render.__simpleUi = true;
      }
    } catch (e) {}

    try {
      if (typeof enterApp === 'function' && !enterApp.__simpleUi) {
        var _e = enterApp;
        window.enterApp = async function () {
          var r = await _e.apply(this, arguments);
          simplifyNav();
          simpleLabels();
          floatingChatBtn();
          updateFabVisibility();
          return r;
        };
        window.enterApp.__simpleUi = true;
      }
    } catch (e) {}

    updateFabVisibility();
  });
})();
