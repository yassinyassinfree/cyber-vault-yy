// ==================== SHARED AUTHENTICATION SYSTEM ====================
// Save this as: auth-system.js (place in same folder as index.html)
// This file should be loaded ONCE in each HTML file

(function() {
  'use strict';

  // Prevent double loading
  if (window.authManager) {
    console.log('Auth system already loaded');
    return;
  }

  // Session duration: 24 hours
  const SESSION_DURATION = 24 * 60 * 60 * 1000;
  
  // Shared user database
  const userDatabase = {
    users: new Set(['yassinyassinfree', 'mody', 'yaamen','A D H A M Y','EYAD A','ABDO','MOHAMED','HASSONY','TEST','admin','faris', 'kimo', 'yassin_yasser', 'anas','farouk','magdyyy']),
    admins: new Set(['yassinyassinfree','mody','admin','HASSONY','farouk','yassinsh']),
    banned: new Set([]), // Removed MOHAMED from default banned
    passwords: new Map([
      ['yassinyassinfree', 'yassinyassinking'],
      ['mody', '1mody'],
      ['yaamen', 'deadpool'],
      ['admin', 'adminunknown'],
      ['A D H A M Y', 'adhamy'],
      ['EYAD A', 'eyada'],
      ['ABDO', 'abdo'],
      ['MOHAMED', 'mohamed'],
      ['HASSONY', 'hassony'],
      ['TEST', 'test'],
      ['faris', 'faris'],
      ['kimo','kimo_Ehab'],
      ['farouk','farfar'],
      ['yassin_yasser','yassin_yasser'],
      ['anas','anas1'],
      ['yassinsh','1234'],
      ['magdyyy','magdy1']
    ])
  };

  // ==================== AUTH MANAGER ====================
  window.authManager = {
    // Save login session
    setSession(username) {
      const sessionData = {
        username: username,
        loginTime: Date.now(),
        isAdmin: userDatabase.admins.has(username.toLowerCase())
      };
      sessionStorage.setItem('authSession', JSON.stringify(sessionData));
      localStorage.setItem('lastUser', username);
      console.log('✅ Session created for:', username);
    },

    // Get current session
    getSession() {
      try {
        const data = sessionStorage.getItem('authSession');
        if (!data) return null;
        return JSON.parse(data);
      } catch (e) {
        console.error('Session parse error:', e);
        return null;
      }
    },

    // Check if session is valid
    isSessionValid() {
      const session = this.getSession();
      if (!session) return false;

      const timeSinceLogin = Date.now() - session.loginTime;
      if (timeSinceLogin > SESSION_DURATION) {
        console.log('⏰ Session expired');
        this.clearSession();
        return false;
      }

      return true;
    },

    // Clear session
    clearSession() {
      sessionStorage.removeItem('authSession');
      console.log('🗑️ Session cleared');
    },

    // Get current logged-in user
    getCurrentUser() {
      const session = this.getSession();
      return session ? session.username : null;
    },

    // Check if user is admin
    isAdmin() {
      const session = this.getSession();
      return session ? session.isAdmin : false;
    },

    // Validate credentials
    validateLogin(username, password) {
      const lowerUsername = username.toLowerCase();
      
      // Check if banned
      for (let banned of userDatabase.banned) {
        if (banned.toLowerCase() === lowerUsername) {
          return { success: false, error: 'BANNED' };
        }
      }

      // Check if user exists
      let userExists = false;
      let actualUsername = username;
      
      for (let user of userDatabase.users) {
        if (user.toLowerCase() === lowerUsername) {
          userExists = true;
          actualUsername = user;
          break;
        }
      }
      
      if (!userExists) {
        for (let admin of userDatabase.admins) {
          if (admin.toLowerCase() === lowerUsername) {
            userExists = true;
            actualUsername = admin;
            break;
          }
        }
      }

      if (!userExists) {
        return { success: false, error: 'USER_NOT_FOUND' };
      }

      // Check password
      const storedPassword = userDatabase.passwords.get(actualUsername);
      if (storedPassword !== password) {
        return { success: false, error: 'WRONG_PASSWORD' };
      }

      return { success: true, username: actualUsername };
    },

    // Redirect to login if not authenticated
    redirectIfUnauthorized() {
      if (!this.isSessionValid()) {
        console.log('🚫 Unauthorized access - redirecting to login');
        window.location.href = 'index.html';
        return true;
      }
      return false;
    },

    // Get user database (for admin panel compatibility)
    getUserDatabase() {
      return userDatabase;
    }
  };

  // ==================== ACTIVITY TRACKER ====================
  window.tracker = {
    logModuleLaunch(moduleName) {
      const user = window.authManager.getCurrentUser();
      if (!user) return;

      const activity = {
        user: user,
        module: moduleName,
        timestamp: new Date().toISOString(),
        action: 'launch'
      };

      const key = `activity_${user}`;
      const activities = JSON.parse(localStorage.getItem(key) || '[]');
      activities.push(activity);
      
      if (activities.length > 100) {
        activities.shift();
      }
      
      localStorage.setItem(key, JSON.stringify(activities));
      console.log('📊 Activity logged:', moduleName);
    },

    logNavigation(from, to) {
      const user = window.authManager.getCurrentUser();
      if (!user) return;

      const nav = {
        user: user,
        from: from,
        to: to,
        timestamp: new Date().toISOString()
      };

      const key = `navigation_${user}`;
      const navs = JSON.parse(localStorage.getItem(key) || '[]');
      navs.push(nav);
      
      if (navs.length > 50) {
        navs.shift();
      }
      
      localStorage.setItem(key, JSON.stringify(navs));
      console.log('🧭 Navigation logged:', from, '→', to);
    },

    getActivityHistory(username) {
      const key = `activity_${username}`;
      return JSON.parse(localStorage.getItem(key) || '[]');
    },

    getNavigationHistory(username) {
      const key = `navigation_${username}`;
      return JSON.parse(localStorage.getItem(key) || '[]');
    }
  };

  console.log('✅ Auth system loaded successfully');
})();