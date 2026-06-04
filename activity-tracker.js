// ============================================
// ACTIVITY TRACKING SYSTEM
// ============================================

class UserActivityTracker {
  constructor() {
    this.activities = [];
    this.sessionStart = Date.now();
    this.currentUser = null;
    this.loadUserFromSession();
  }

  // Load user from sessionStorage
  loadUserFromSession() {
    this.currentUser = sessionStorage.getItem('currentUsername');
    if (!this.currentUser) {
      this.currentUser = localStorage.getItem('currentUsername');
    }
  }

  // Save user to both storages
  saveUser(username) {
    this.currentUser = username;
    sessionStorage.setItem('currentUsername', username);
    localStorage.setItem('currentUsername', username);
    this.logActivity('USER_LOGIN', { username: username });
  }

  // Log an activity
  logActivity(action, details = {}) {
    const activity = {
      timestamp: Date.now(),
      action: action,
      details: details,
      page: window.location.pathname,
      userAgent: navigator.userAgent.substring(0, 50)
    };

    this.activities.push(activity);
    
    // Save to localStorage for persistence
    this.saveActivitiesToStorage();
    
    // Log to console for debugging
    console.log(`[ACTIVITY] ${action}:`, details);
  }

  // Save activities to localStorage
  saveActivitiesToStorage() {
    try {
      localStorage.setItem(`activities_${this.currentUser}`, JSON.stringify(this.activities));
    } catch (e) {
      console.warn('Could not save activities:', e);
    }
  }

  // Load activities from localStorage
  loadActivitiesFromStorage() {
    try {
      const stored = localStorage.getItem(`activities_${this.currentUser}`);
      if (stored) {
        this.activities = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Could not load activities:', e);
    }
  }

  // Log button click
  logButtonClick(buttonName, buttonId = '') {
    this.logActivity('BUTTON_CLICK', {
      buttonName: buttonName,
      buttonId: buttonId,
      timestamp: new Date().toLocaleString()
    });
  }

  // Log module launch
  logModuleLaunch(moduleName) {
    this.logActivity('MODULE_LAUNCHED', {
      moduleName: moduleName,
      timestamp: new Date().toLocaleString()
    });
  }

  // Log page navigation
  logNavigation(fromPage, toPage) {
    this.logActivity('PAGE_NAVIGATION', {
      from: fromPage,
      to: toPage,
      timestamp: new Date().toLocaleString()
    });
  }

  // Log suspicious activity
  logSuspiciousActivity(description, details = {}) {
    this.logActivity('SUSPICIOUS_ACTIVITY', {
      description: description,
      details: details,
      timestamp: new Date().toLocaleString()
    });
  }

  // Get activity summary
  getActivitySummary() {
    const summary = {
      totalActivities: this.activities.length,
      sessionDuration: Date.now() - this.sessionStart,
      currentUser: this.currentUser,
      buttonClicks: this.activities.filter(a => a.action === 'BUTTON_CLICK').length,
      modulesLaunched: this.activities.filter(a => a.action === 'MODULE_LAUNCHED').length,
      suspiciousActivities: this.activities.filter(a => a.action === 'SUSPICIOUS_ACTIVITY').length,
      activities: this.activities
    };
    return summary;
  }

  // Export activities as JSON
  exportActivities() {
    return JSON.stringify(this.getActivitySummary(), null, 2);
  }

  // Clear activities
  clearActivities() {
    this.activities = [];
    this.saveActivitiesToStorage();
  }

  // Send activities to index.html
  sendActivitiesToServer() {
    const summary = this.getActivitySummary();
    
    // Try to send to a backend or save to storage that index.html can access
    try {
      localStorage.setItem('userActivitiesSummary', JSON.stringify(summary));
      console.log('✅ Activities saved for index.html');
    } catch (e) {
      console.warn('Could not send activities:', e);
    }

    return summary;
  }
}

// ============================================
// AUTHORIZATION SYSTEM
// ============================================

class AuthorizationManager {
  constructor() {
    this.authorizedUsers = new Set();
    this.sessionTokens = new Map();
    this.loadAuthorizedUsers();
  }

  // Check if user is logged in
  isUserLoggedIn() {
    return sessionStorage.getItem('currentUsername') !== null;
  }

  // Get current user
  getCurrentUser() {
    return sessionStorage.getItem('currentUsername');
  }

  // Authorize user
  authorizeUser(username) {
    this.authorizedUsers.add(username);
    const token = this.generateToken(username);
    this.sessionTokens.set(username, token);
    sessionStorage.setItem(`auth_${username}`, token);
    console.log(`✅ User ${username} authorized`);
  }

  // Generate session token
  generateToken(username) {
    return btoa(username + '_' + Date.now() + '_' + Math.random());
  }

  // Verify authorization
  verifyAuthorization(username) {
    const token = sessionStorage.getItem(`auth_${username}`);
    if (!token) {
      return false;
    }
    return this.sessionTokens.has(username) && this.sessionTokens.get(username) === token;
  }

  // Check if user can access module
  canAccessModule(username, moduleName) {
    if (!this.isUserLoggedIn()) {
      return false;
    }
    
    const currentUser = this.getCurrentUser();
    if (currentUser !== username) {
      return false;
    }

    return this.verifyAuthorization(username);
  }

  // Redirect unauthorized user
  redirectIfUnauthorized(requiredUsername = null) {
    if (!this.isUserLoggedIn()) {
      window.location.href = 'index.html';
      return true;
    }

    const currentUser = this.getCurrentUser();
    
    if (requiredUsername && currentUser !== requiredUsername) {
      window.location.href = 'index.html';
      return true;
    }

    return false;
  }

  // Load authorized users from storage
  loadAuthorizedUsers() {
    try {
      const stored = localStorage.getItem('authorizedUsers');
      if (stored) {
        const users = JSON.parse(stored);
        users.forEach(user => this.authorizedUsers.add(user));
      }
    } catch (e) {
      console.warn('Could not load authorized users:', e);
    }
  }

  // Save authorized users to storage
  saveAuthorizedUsers() {
    try {
      localStorage.setItem('authorizedUsers', JSON.stringify(Array.from(this.authorizedUsers)));
    } catch (e) {
      console.warn('Could not save authorized users:', e);
    }
  }
}

// ============================================
// GLOBAL INITIALIZATION
// ============================================

// Create global instances
const tracker = new UserActivityTracker();
const authManager = new AuthorizationManager();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { UserActivityTracker, AuthorizationManager, tracker, authManager };
}