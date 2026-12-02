(function(){

  // --- Unified Language Key Sync (currentLanguage <-> language <-> lang) ---
  if (!window.__dtEduCoreInitialized) {
    window.__dtEduCoreInitialized = true;
    try {
      var detectedLang = localStorage.getItem('currentLanguage') || localStorage.getItem('language') || localStorage.getItem('lang') || 'ar';
      localStorage.setItem('currentLanguage', detectedLang);
      localStorage.setItem('language', detectedLang);
      localStorage.setItem('lang', detectedLang);
      var origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        origSetItem.call(this, key, value);
        if (this === localStorage && (key === 'currentLanguage' || key === 'language' || key === 'lang')) {
          if (key !== 'currentLanguage') origSetItem.call(this, 'currentLanguage', value);
          if (key !== 'language') origSetItem.call(this, 'language', value);
          if (key !== 'lang') origSetItem.call(this, 'lang', value);
        }
      };
    } catch (e) { console.warn('Language sync warning:', e); }
  }

  // --- Optional Lightweight Auth Guard Helper ---
  window.requireAuth = function(allowedTypes) {
    try {
      var raw = localStorage.getItem('currentUser');
      if (!raw) { window.location.href = 'login.html'; return null; }
      var user = JSON.parse(raw);
      if (allowedTypes && allowedTypes.length && user.type && allowedTypes.indexOf(user.type) === -1) {
        window.location.href = 'login.html';
        return null;
      }
      return user;
    } catch (e) {
      window.location.href = 'login.html';
      return null;
    }
  };

  var css = 
    ".toast-container{position:fixed;top:20px;right:20px;z-index:2000;display:flex;flex-direction:column;gap:10px}"+
    "body.rtl .toast-container{left:20px;right:auto}"+
    ".toast{padding:12px 16px;border-radius:8px;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,0.1);animation:fadeIn .3s ease-out;font-weight:600}"+
    ".toast-success{background:#00b894}"+
    ".toast-error{background:#e74c3c}"+
    ".toast-info{background:#6c5ce7}"+
    "@keyframes fadeIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}" +
    /* Sidebar Toggle Styles */
    ".sidebar-toggle{display:none;background:var(--primary);color:white;border:none;padding:10px 15px;border-radius:8px;cursor:pointer;font-size:20px;z-index:1001;margin-left:15px;margin-right:15px;transition:var(--transition);box-shadow: 0 2px 5px rgba(0,0,0,0.1);}"+
    ".sidebar-toggle:hover{background:var(--primary-dark);transform: scale(1.05);}"+
    "@media (max-width: 992px) {"+
    "  .sidebar-toggle{display:block;}"+
    "  .sidebar{transform:translateX(100%)!important;width:280px!important;max-width:85vw!important;position:fixed!important;top:0;bottom:0;z-index:2000!important;transition:transform 0.3s ease-in-out!important;display:flex!important;right:0!important;left:auto!important;box-shadow: -5px 0 15px rgba(0,0,0,0.1)!important;}"+
    "  body.ltr .sidebar{transform:translateX(-100%)!important;left:0!important;right:auto!important;box-shadow: 5px 0 15px rgba(0,0,0,0.1)!important;}"+
    "  .sidebar.open{transform:translateX(0)!important;}"+
    "  .main-content{margin-right:0!important;margin-left:0!important;width:100%!important;padding:15px!important;}"+
    "  .sidebar-overlay{display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:1999;backdrop-filter: blur(2px);}"+
    "  .sidebar-overlay.active{display:block;}"+
    "  .sidebar-header .logo-text, .user-info, .menu-item span{display:block!important;}"+
    "  .menu-item a{justify-content:flex-start!important;}"+
    "  .header{padding:12px 15px!important;gap:10px!important;flex-direction: row!important;justify-content: space-between!important;align-items: center!important;}"+
    "  .header h1{font-size:18px!important;margin: 0!important;text-align: right!important;flex: 1!important;}"+
    "  body.ltr .header h1{text-align: left!important;}"+
    "  .header-actions{gap: 8px!important;}"+
    "  .dark-mode-toggle span, .logout-btn span{display: none!important;}"+
    "  .dark-mode-toggle, .logout-btn{padding: 8px!important;}"+
    "}";

  var styleId = "dtedu-core-style";
  if (!document.getElementById(styleId)) {
    var s = document.createElement("style");
    s.id = styleId;
    s.textContent = css;
    document.head.appendChild(s);
  }

  function ensureContainer(){
    var c = document.getElementById("toast-container");
    if(!c){
      c = document.createElement("div");
      c.id = "toast-container";
      c.className = "toast-container";
      document.body.appendChild(c);
    }
    return c;
  }

  window.showToast = function(type, message){
    var c = ensureContainer();
    var t = document.createElement("div");
    t.className = "toast toast-" + type;
    t.textContent = String(message);
    c.appendChild(t);
    setTimeout(function(){ t.remove(); }, 4000);
  };

  var originalAlert = window.alert;
  window.alert = function(message){
    window.showToast("info", String(message));
  };

  // Sidebar Toggle Logic
  function initSidebarToggle() {
    const header = document.querySelector('.header');
    const sidebar = document.querySelector('.sidebar');
    
    if (!header || !sidebar || document.getElementById('sidebar-toggle-btn')) return;

    // Create Toggle Button
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'sidebar-toggle-btn';
    toggleBtn.className = 'sidebar-toggle';
    toggleBtn.innerHTML = '<i class="fas fa-bars"></i>';
    
    // Create Overlay
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    // Insert toggle button before header title
    header.insertBefore(toggleBtn, header.firstChild);

    // Toggle events
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('active');
    });

    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });

    // Close sidebar on menu item click (optional but good for mobile)
    const menuItems = sidebar.querySelectorAll('.menu-item a');
    menuItems.forEach(item => {
      item.addEventListener('click', () => {
        if (window.innerWidth <= 992) {
          sidebar.classList.remove('open');
          overlay.classList.remove('active');
        }
      });
    });
  }

  
  // --- Global Non-Destructive Visual Polish Layer (DT Edu Unified UI) ---
  if (!document.getElementById("dtedu-polish-style")) {
    var ps = document.createElement("style");
    ps.id = "dtedu-polish-style";
    ps.textContent =
      "html{scroll-behavior:smooth;}" +
      "body{font-family:'Cairo','Tajawal','Segoe UI',Tahoma,sans-serif;-webkit-font-smoothing:antialiased;}" +
      "::-webkit-scrollbar{width:7px;height:7px;}" +
      "::-webkit-scrollbar-track{background:rgba(15,23,42,0.06);}" +
      "::-webkit-scrollbar-thumb{background:rgba(74,108,247,0.45);border-radius:10px;}" +
      "::-webkit-scrollbar-thumb:hover{background:rgba(74,108,247,0.75);}" +
      ".card,.stat-card,.dashboard-card,.section-card,.panel,.widget{" +
      "  border-radius:14px;transition:transform 0.22s ease,box-shadow 0.22s ease;}" +
      ".stat-card:hover,.dashboard-card:hover{transform:translateY(-2px);box-shadow:0 12px 28px rgba(15,23,42,0.10);}" +
      "button,.btn{transition:transform 0.16s ease,filter 0.16s ease,box-shadow 0.16s ease;}" +
      "button:active,.btn:active{transform:scale(0.98);}" +
      "table{border-collapse:separate;border-spacing:0;}" +
      "table tbody tr{transition:background-color 0.15s ease;}" +
      "table tbody tr:hover{background-color:rgba(74,108,247,0.06);}" +
      "input:focus,select:focus,textarea:focus{outline:none;box-shadow:0 0 0 3px rgba(74,108,247,0.22);border-color:#4a6cf7;}" +
      "body.dark-mode table tbody tr:hover{background-color:rgba(99,102,241,0.14);}" +
      "body.dark-mode .card,body.dark-mode .stat-card{border-color:rgba(148,163,184,0.16);}";
    document.head.appendChild(ps);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSidebarToggle);
  } else {
    initSidebarToggle();
  }

  // =========================================================================
  // --- SMART NAVIGATION HISTORY & ROLE-AWARE BACK BUTTON (dtSmartBack) ---
  // =========================================================================
  (function initSmartNavigation() {
    const currentFile = (window.location.pathname.split('/').pop() || 'index.html').split('?')[0];
    const getRoleHome = function() {
      try {
        const u = JSON.parse(localStorage.getItem('currentUser') || 'null');
        if (!u) return 'login.html';
        if (u.type === 'admin') return 'admin-dashboard.html';
        if (u.type === 'teacher') return 'teacher-dashboard.html';
        if (u.type === 'student') return 'student-dashboard.html';
        if (u.type === 'parent') return 'parent-dashboard.html';
      } catch (e) {}
      return 'login.html';
    };

    const isAllowedForCurrentRole = function(page) {
      try {
        const u = JSON.parse(localStorage.getItem('currentUser') || 'null');
        if (!u || !u.type) return true;
        if (page.startsWith('admin-') && u.type !== 'admin') return false;
        if (page.startsWith('teacher-') && u.type !== 'teacher' && u.type !== 'admin') return false;
        if (page.startsWith('student-') && u.type !== 'student' && u.type !== 'admin') return false;
        if (page.startsWith('parent-') && u.type !== 'parent' && u.type !== 'admin') return false;
      } catch (e) {}
      return true;
    };

    // Push current page onto session navigation stack
    try {
      let stack = JSON.parse(sessionStorage.getItem('dt_nav_stack') || '[]');
      if (!Array.isArray(stack)) stack = [];
      const fullCurrent = currentFile + (window.location.search || '');
      if (stack[stack.length - 1] !== fullCurrent && currentFile !== 'login.html') {
        stack.push(fullCurrent);
        if (stack.length > 25) stack.shift();
        sessionStorage.setItem('dt_nav_stack', JSON.stringify(stack));
      }
    } catch (e) {}

    window.dtGetRoleHome = getRoleHome;
    window.dtSmartBack = function() {
      try {
        let stack = JSON.parse(sessionStorage.getItem('dt_nav_stack') || '[]');
        // Remove current page
        if (stack.length > 0) stack.pop();
        while (stack.length > 0) {
          const prev = stack.pop();
          const prevFile = prev.split('?')[0];
          if (prevFile && prevFile !== currentFile && prevFile !== 'login.html' && isAllowedForCurrentRole(prevFile)) {
            sessionStorage.setItem('dt_nav_stack', JSON.stringify(stack));
            window.location.href = prev;
            return;
          }
        }
      } catch (e) {}
      // Fallback: referrer if same origin & allowed, else role dashboard
      try {
        if (document.referrer) {
          const refUrl = new URL(document.referrer);
          const refFile = refUrl.pathname.split('/').pop();
          if (refFile && refFile !== currentFile && refFile !== 'login.html' && isAllowedForCurrentRole(refFile)) {
            window.location.href = refFile + (refUrl.search || '');
            return;
          }
        }
      } catch (e) {}
      window.location.href = getRoleHome();
    };

    // Auto-bind all .back-btn / #back-btn elements on DOM ready
    const bindBackButtons = function() {
      document.querySelectorAll('#back-btn, .back-btn').forEach(function(btn) {
        if (btn.dataset.dtSmartBackBound) return;
        btn.dataset.dtSmartBackBound = '1';
        btn.addEventListener('click', function(ev) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          window.dtSmartBack();
        }, true);
      });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindBackButtons);
    else bindBackButtons();
  })();

  // =========================================================================
  // --- LIVE UNREAD MESSAGES BADGE NEXT TO ALL CHAT/MESSAGES SIDEBAR LINKS ---
  // =========================================================================
  async function updateUnreadMessageBadges() {
    try {
      if (!window.messagingDB || !window.messagingDB.messages) return;
      const u = JSON.parse(localStorage.getItem('currentUser') || 'null');
      if (!u) return;
      const myIdentifiers = [u.name, u.username, u.email, u.type].filter(Boolean).map(x => String(x).trim().toLowerCase());
      const allMsgs = await window.messagingDB.messages.toArray();
      const unread = allMsgs.filter(m => {
        if (m.read === true || m.status === 'read') return false;
        const rec = String(m.receiver || '').trim().toLowerCase();
        const recRole = String(m.receiverRole || '').trim().toLowerCase();
        return myIdentifiers.includes(rec) || (u.type && recRole === u.type);
      }).length;

      document.querySelectorAll('a[href*="-messages.html"]').forEach(link => {
        let badge = link.querySelector('.dt-unread-badge');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'dt-unread-badge';
          badge.style.cssText = 'display:none;background:#ef4444;color:#fff;font-size:11px;font-weight:800;padding:1px 7px;border-radius:12px;margin-right:auto;margin-left:6px;line-height:1.5;';
          link.appendChild(badge);
        }
        if (unread > 0) {
          badge.textContent = unread > 99 ? '99+' : String(unread);
          badge.style.display = 'inline-block';
        } else {
          badge.style.display = 'none';
        }
      });
    } catch (e) {}
  }

  window.dtRefreshUnreadBadges = updateUnreadMessageBadges;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      updateUnreadMessageBadges();
      setInterval(updateUnreadMessageBadges, 4000);
    });
  } else {
    updateUnreadMessageBadges();
    setInterval(updateUnreadMessageBadges, 4000);
  }

})();


