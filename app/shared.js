/**
 * AUTISENSE SHARED CORE JAVASCRIPT
 * Centralizes data models, localStorage helpers (all try/catch wrapped),
 * active child management, demo seeding, activity logging, sound settings,
 * and security utilities.
 */

// Global Storage Keys
const STORAGE_KEYS = {
  ACCOUNT: 'autisense_account',
  CHILDREN: 'autisense_children',
  ACTIVE_CHILD: 'autisense_activeChildId',
  PIN_HASH: 'autisense_pinHash',
  ACTIVITY: 'autisense_activity',
  MESSAGES: 'autisense_messages',
  SETTINGS: 'autisense_settings',
  CONTACTS: 'autisense_contacts',
  WELLBEING: 'autisense_wellbeing',
  ROUTINES: 'autisense_routines',
  APPOINTMENTS: 'autisense_appointments',
  ALERTS: 'autisense_alerts',
  LEGACY_DATA_CHOICE: 'autisense_legacy_data_choice'
};
const PREVIOUS_ACTIVE_CHILD_KEY = 'autisense_activeChild';

const SCOPED_STORAGE_KEYS = new Set([
  STORAGE_KEYS.CHILDREN,
  STORAGE_KEYS.ACTIVE_CHILD,
  STORAGE_KEYS.PIN_HASH,
  STORAGE_KEYS.ACTIVITY,
  STORAGE_KEYS.MESSAGES,
  STORAGE_KEYS.SETTINGS,
  STORAGE_KEYS.CONTACTS,
  STORAGE_KEYS.WELLBEING,
  STORAGE_KEYS.ROUTINES,
  STORAGE_KEYS.APPOINTMENTS,
  STORAGE_KEYS.ALERTS,
  STORAGE_KEYS.LEGACY_DATA_CHOICE
]);
const LEGACY_DATA_KEYS = [
  STORAGE_KEYS.CHILDREN,
  STORAGE_KEYS.ACTIVE_CHILD,
  STORAGE_KEYS.ROUTINES,
  STORAGE_KEYS.ACTIVITY,
  STORAGE_KEYS.SETTINGS,
  STORAGE_KEYS.CONTACTS,
  STORAGE_KEYS.WELLBEING,
  STORAGE_KEYS.APPOINTMENTS,
  STORAGE_KEYS.MESSAGES,
  STORAGE_KEYS.ALERTS,
  STORAGE_KEYS.PIN_HASH,
  PREVIOUS_ACTIVE_CHILD_KEY
];

function storageKey(base) {
  if (!SCOPED_STORAGE_KEYS.has(base)) return base;
  let userId = 'anonymous';
  try {
    const demoRequested = new URLSearchParams(window.location.search).get('demo') === '1';
    if (demoRequested || sessionStorage.getItem('autisense_demo') === '1') {
      userId = 'demo';
    } else {
      const marker = JSON.parse(localStorage.getItem('autisense_session') || 'null');
      if (marker && (typeof marker.userId === 'string' || Number.isInteger(marker.userId))) {
        userId = String(marker.userId);
      }
    }
  } catch (error) {
    console.warn('[AutiSense Storage] Could not resolve the account storage scope:', error);
    showStorageWarning();
  }
  return `${base}:${userId}`;
}

const ATTENTION_EVENTS = Object.freeze({
  aacPhrases: Object.freeze([
    'I need help',
    'I need a break',
    'Too loud',
    'I want to go home'
  ]),
  breakButtonAction: 'break-button',
  lowMoodNames: Object.freeze(['Overwhelmed', 'Need Help'])
});
const STORAGE_WARNING = 'We could not save this. Your browser may be blocking or out of storage. Changes will be lost when you close this page.';
const API_BASE_URL = 'http://127.0.0.1:5000';
const ACCOUNT_API_TIMEOUT_MS = 10000;
const firedAppointmentReminderKeys = new Set();

async function accountApiRequest(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), ACCOUNT_API_TIMEOUT_MS);
  const requestOptions = {
    ...options,
    credentials: 'include',
    signal: controller.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  };
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, requestOptions);
    let data;
    try {
      data = await response.json();
    } catch (error) {
      throw new Error('The account service returned an unexpected response.');
    }
    if (!response.ok) {
      const requestError = new Error(data.message || 'The request could not be completed.');
      requestError.status = response.status;
      requestError.data = data;
      throw requestError;
    }
    return data;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function setAuthenticatedAccount(account) {
  if (!account || !Number.isInteger(account.id) || account.id <= 0 ||
      typeof account.email !== 'string' || !account.email) {
    throw new Error('The account service returned an invalid sign-in identity.');
  }
  const safeAccount = {
    name: account.name,
    relationship: account.relationship,
    language: account.language,
    email: account.email,
    familyCode: typeof account.familyCode === 'string' ? account.familyCode : ''
  };
  if (!setStorage(STORAGE_KEYS.ACCOUNT, safeAccount)) {
    throw new Error('Could not save the account profile in this browser.');
  }
  if (!setStorage('autisense_session', { userId: account.id, email: account.email })) {
    throw new Error('Could not save the sign-in state in this browser.');
  }
  removeStorage('autisense_authenticated');
  try {
    sessionStorage.removeItem('autisense_demo');
  } catch (error) {
    console.warn('[AutiSense Auth] Could not clear the demo state after login:', error);
  }
  return safeAccount;
}

function clearAuthenticatedMarker() {
  const markerCleared = removeStorage('autisense_session');
  removeStorage('autisense_authenticated');
  clearDemoFlag();
  clearInMemoryAccountState();
  return markerCleared;
}

function showAccountServiceOfflineNotice() {
  if (!document.body || document.getElementById('account-service-offline')) return;
  const notice = document.createElement('div');
  notice.id = 'account-service-offline';
  notice.className = 'demo-mode-ribbon';
  notice.setAttribute('role', 'status');
  notice.setAttribute('aria-live', 'polite');
  notice.textContent = 'We could not reach the account service. You can still try the demo.';
  document.body.insertBefore(notice, document.body.firstChild);
}

// ============================================================================
// 1. SAFE LOCALSTORAGE HELPERS (ALL WRAPPED IN TRY / CATCH)
// ============================================================================

function getStorage(key, defaultValue = null) {
  let raw;
  const resolvedKey = storageKey(key);
  try {
    raw = localStorage.getItem(resolvedKey);
    if (raw === null || raw === undefined) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    if (key === 'autisense_theme' && (err instanceof SyntaxError) &&
        (raw === 'twilight' || raw === 'daylight')) return raw;
    console.warn(`[AutiSense Storage] Error reading key "${key}":`, err);
    return defaultValue;
  }
}

function setStorage(key, value) {
  try {
    localStorage.setItem(storageKey(key), JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error writing key "${key}":`, err);
    showStorageWarning();
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(storageKey(key));
    return true;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error removing key "${key}":`, err);
    showStorageWarning();
    return false;
  }
}

function hasStorageKey(key) {
  try {
    return localStorage.getItem(storageKey(key)) !== null;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error checking key "${key}":`, err);
    showStorageWarning();
    return null;
  }
}

function clearDemoFlag() {
  try {
    sessionStorage.removeItem('autisense_demo');
    return true;
  } catch (err) {
    console.warn('[AutiSense Auth] Could not clear the demo state:', err);
    return false;
  }
}

function clearAutiSenseBrowserData() {
  let succeeded = true;
  for (const storageName of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[storageName];
      const appKeys = [];
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key && key.startsWith('autisense_')) appKeys.push(key);
      }
      appKeys.forEach(key => storage.removeItem(key));
    } catch (error) {
      console.warn('[AutiSense Reset] Could not clear app data from browser storage:', error);
      succeeded = false;
    }
  }
  return succeeded;
}

async function resetDemoData() {
  let backendReset = false;
  try {
    await accountApiRequest('/api/reset-demo', {
      method: 'POST',
      body: JSON.stringify({})
    });
    backendReset = true;
  } catch (error) {
    console.warn('[AutiSense Reset] Backend demo reset was not available:', error);
  }

  const browserReset = clearAutiSenseBrowserData();
  const resultMessage = [
    browserReset
      ? 'AutiSense data in this browser has been cleared.'
      : 'Some AutiSense data could not be cleared from this browser.',
    backendReset
      ? 'Demo backend accounts have also been deleted.'
      : 'Backend accounts were not cleared. To enable demo resets, set ENABLE_DEMO_RESET=true in app/backend/.env and restart Flask.'
  ].join('\n\n');
  window.alert(resultMessage);
  window.location.replace('index.html');
}

function initializeDemoReset() {
  const resetLink = document.getElementById('reset-demo-data-link');
  const resetRequested = new URLSearchParams(window.location.search).get('reset') === '1';

  const confirmReset = () => {
    if (window.confirm(
      'Reset AutiSense demo data? This removes AutiSense data saved in this browser and, when demo reset is enabled, deletes all caregiver accounts from the demo backend.'
    )) {
      resetDemoData();
    }
  };

  if (resetLink) {
    resetLink.addEventListener('click', event => {
      event.preventDefault();
      confirmReset();
    });
  }

  if (resetRequested) {
    const url = new URL(window.location.href);
    url.searchParams.delete('reset');
    window.history.replaceState(null, '', url);
    confirmReset();
  }
}

function clearInMemoryAccountState() {
  if (soundState.audioCtx) {
    try {
      soundState.audioCtx.close();
    } catch (error) {
      console.warn('[AutiSense Audio] Could not close the audio context:', error);
    }
  }
  soundState.soundEnabled = false;
  soundState.soundVolume = 0.7;
  soundState.speechVolume = 1.0;
  soundState.audioCtx = null;
  firedAppointmentReminderKeys.clear();
}

function clearCurrentAccountData() {
  let succeeded = true;
  SCOPED_STORAGE_KEYS.forEach(key => {
    if (!removeStorage(key)) succeeded = false;
    try {
      const prefix = `${storageKey(key)}:`;
      const childKeys = [];
      for (let index = 0; index < localStorage.length; index += 1) {
        const storedKey = localStorage.key(index);
        if (storedKey && storedKey.startsWith(prefix)) childKeys.push(storedKey);
      }
      childKeys.forEach(storedKey => localStorage.removeItem(storedKey));
    } catch (error) {
      console.warn('[AutiSense Reset] Could not remove child-scoped account data:', error);
      succeeded = false;
    }
  });
  try {
    const previousScopedActiveKey = storageKey(STORAGE_KEYS.ACTIVE_CHILD).replace(
      STORAGE_KEYS.ACTIVE_CHILD,
      PREVIOUS_ACTIVE_CHILD_KEY
    );
    localStorage.removeItem(previousScopedActiveKey);
    localStorage.removeItem(PREVIOUS_ACTIVE_CHILD_KEY);
  } catch (error) {
    console.warn('[AutiSense Reset] Could not remove the previous active child selection:', error);
    succeeded = false;
  }
  if (!succeeded) return false;
  if (!removeStorage(STORAGE_KEYS.ACCOUNT)) return false;
  return clearAuthenticatedMarker();
}

function hasUnscopedLegacyData() {
  try {
    return LEGACY_DATA_KEYS.some(key => localStorage.getItem(key) !== null);
  } catch (error) {
    console.warn('[AutiSense Storage] Could not check for saved legacy data:', error);
    showStorageWarning();
    return false;
  }
}

function finishLegacyDataChoice(removeLegacyData) {
  try {
    if (removeLegacyData) {
      LEGACY_DATA_KEYS.forEach(key => localStorage.removeItem(key));
    }
    return setStorage(STORAGE_KEYS.LEGACY_DATA_CHOICE, true);
  } catch (error) {
    console.warn('[AutiSense Storage] Could not finish the legacy data choice:', error);
    showStorageWarning();
    return false;
  }
}

function addLegacyDataToCurrentAccount() {
  try {
    const legacyValues = LEGACY_DATA_KEYS
      .map(key => [key, localStorage.getItem(key)])
      .filter(([, value]) => value !== null);
    for (const [key, rawValue] of legacyValues) {
      let value;
      try {
        value = JSON.parse(rawValue);
      } catch (error) {
        console.warn(`[AutiSense Storage] Could not read legacy key "${key}":`, error);
        showStorageWarning();
        return false;
      }
      if (!setStorage(key, value)) return false;
    }
    return finishLegacyDataChoice(true);
  } catch (error) {
    console.warn('[AutiSense Storage] Could not add saved legacy data:', error);
    showStorageWarning();
    return false;
  }
}

function deleteUnscopedLegacyData() {
  return finishLegacyDataChoice(true);
}

function showStorageWarning() {
  if (!document.body || document.getElementById('storage-warning-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'storage-warning-banner';
  banner.className = 'demo-mode-ribbon';
  banner.setAttribute('role', 'alert');
  banner.setAttribute('aria-live', 'assertive');
  banner.textContent = STORAGE_WARNING;
  document.body.insertBefore(banner, document.body.firstChild);
}

function requestPersistentStorage() {
  if (!navigator.storage || typeof navigator.storage.persist !== 'function') return;
  try {
    navigator.storage.persist().catch(err => {
      console.warn('[AutiSense Storage] Could not request persistent storage:', err);
    });
  } catch (err) {
    console.warn('[AutiSense Storage] Could not request persistent storage:', err);
  }
}

// ============================================================================
// 2. ACCOUNT & ACTIVE CHILD HELPERS
// ============================================================================

function getAccount() {
  return getStorage(STORAGE_KEYS.ACCOUNT, null);
}

function setAccount(accountData) {
  return setStorage(STORAGE_KEYS.ACCOUNT, accountData);
}

function getChildren() {
  const children = getStorage(STORAGE_KEYS.CHILDREN, []);
  return Array.isArray(children) ? children : [];
}

function setChildren(childrenList) {
  if (!Array.isArray(childrenList)) return false;
  const childIds = childrenList.map(child => child && (child.childId || child.id));
  if (childIds.some(childId => typeof childId !== 'string' || !childId) ||
      new Set(childIds).size !== childIds.length) return false;
  const normalized = childrenList.map(child => {
    if (!child || typeof child !== 'object') return child;
    const childId = typeof child.childId === 'string' && child.childId
      ? child.childId
      : child.id;
    return { ...child, id: childId, childId };
  });
  return setStorage(STORAGE_KEYS.CHILDREN, normalized);
}

function setActiveChild(childOrId) {
  if (typeof childOrId === 'string') {
    const match = getChildren().find(c => (c.childId || c.id) === childOrId);
    return match && setStorage(STORAGE_KEYS.ACTIVE_CHILD, match.childId || match.id) ? match : null;
  }
  if (childOrId && typeof childOrId === 'object' &&
      (childOrId.childId || childOrId.id) &&
      setStorage(STORAGE_KEYS.ACTIVE_CHILD, childOrId.childId || childOrId.id)) return childOrId;
  return null;
}

function getActiveChild() {
  const children = getChildren();
  if (children.length === 0) {
    if (document.body && document.body.dataset.autisenseRole === 'caregiver') return null;
    let pairedChildId = '';
    try {
      pairedChildId = localStorage.getItem('autisense_child_id') || '';
    } catch (error) {
      console.warn('[AutiSense Pairing] Could not read the paired child profile:', error);
    }
    return {
      id: pairedChildId || 'default_child',
      childId: pairedChildId || 'default_child',
      name: 'Friend',
      avatar: '🙂',
      ageRange: '6-9',
      communication: 'a few words'
    };
  }

  if (document.body && document.body.dataset.autisenseRole === 'child') {
    try {
      const pairedChildId = localStorage.getItem('autisense_child_id');
      if (pairedChildId) {
        const pairedChild = children.find(child => (child.childId || child.id) === pairedChildId);
        if (pairedChild) return pairedChild;
        return {
          id: pairedChildId,
          childId: pairedChildId,
          name: 'Friend',
          avatar: '🙂',
          ageRange: '6-9',
          communication: 'a few words'
        };
      }
    } catch (error) {
      console.warn('[AutiSense Pairing] Could not read the paired child profile:', error);
    }
  }

  const activeIdOrChild = getStorage(STORAGE_KEYS.ACTIVE_CHILD, null);
  if (activeIdOrChild) {
    if (typeof activeIdOrChild === 'object' && activeIdOrChild.id) {
      const match = children.find(c => (c.childId || c.id) === (activeIdOrChild.childId || activeIdOrChild.id));
      return match || activeIdOrChild;
    }
    if (typeof activeIdOrChild === 'string') {
      const match = children.find(c => (c.childId || c.id) === activeIdOrChild);
      if (match) return match;
    }
  }

  // Fallback to first child
  return children[0];
}

function childStorageKey(base, childId) {
  if (typeof childId !== 'string' || !childId) return null;
  return `${storageKey(base)}:${encodeURIComponent(childId)}`;
}

function getChildStorage(base, childId, defaultValue = null) {
  const key = childStorageKey(base, childId);
  return key ? getStorage(key, defaultValue) : defaultValue;
}

function setChildStorage(base, childId, value) {
  const key = childStorageKey(base, childId);
  return key ? setStorage(key, value) : false;
}

function removeChildStorage(base, childId) {
  const key = childStorageKey(base, childId);
  return key ? removeStorage(key) : false;
}

function getChildJournal(childId) {
  const wellbeing = getChildStorage(STORAGE_KEYS.WELLBEING, childId, {});
  return wellbeing && Array.isArray(wellbeing.journal) ? wellbeing.journal : [];
}

function setChildJournal(childId, journal) {
  const wellbeing = getChildStorage(STORAGE_KEYS.WELLBEING, childId, {});
  const record = wellbeing && typeof wellbeing === 'object' && !Array.isArray(wellbeing)
    ? wellbeing
    : {};
  record.journal = journal;
  return setChildStorage(STORAGE_KEYS.WELLBEING, childId, record);
}

function getChildAppointments(childId) {
  const appointments = getChildStorage(STORAGE_KEYS.APPOINTMENTS, childId, []);
  return Array.isArray(appointments) ? appointments : [];
}

function setChildAppointments(childId, appointments) {
  return setChildStorage(STORAGE_KEYS.APPOINTMENTS, childId, appointments);
}

function migrateLegacyChildData() {
  const dataBases = [
    STORAGE_KEYS.ACTIVITY,
    STORAGE_KEYS.MESSAGES,
    STORAGE_KEYS.ROUTINES,
    STORAGE_KEYS.WELLBEING,
    STORAGE_KEYS.APPOINTMENTS,
    STORAGE_KEYS.ALERTS
  ];
  try {
    const activeChildKey = storageKey(STORAGE_KEYS.ACTIVE_CHILD);
    const previousScopedActiveKey = activeChildKey.replace(
      STORAGE_KEYS.ACTIVE_CHILD,
      PREVIOUS_ACTIVE_CHILD_KEY
    );
    let previousActive = null;
    const previousActiveRaw = localStorage.getItem(previousScopedActiveKey) ||
      localStorage.getItem(PREVIOUS_ACTIVE_CHILD_KEY);
    if (previousActiveRaw) {
      try {
        previousActive = JSON.parse(previousActiveRaw);
      } catch (error) {
        console.warn('[AutiSense Storage] Could not read the previous active child selection:', error);
        showStorageWarning();
        return false;
      }
      if (getStorage(STORAGE_KEYS.ACTIVE_CHILD, null) === null &&
          typeof previousActive === 'string' &&
          !setStorage(STORAGE_KEYS.ACTIVE_CHILD, previousActive)) return false;
      localStorage.removeItem(previousScopedActiveKey);
      localStorage.removeItem(PREVIOUS_ACTIVE_CHILD_KEY);
    }

    let children = getChildren();
    const currentActive = getStorage(STORAGE_KEYS.ACTIVE_CHILD, null);
    const currentActiveId = typeof currentActive === 'string'
      ? currentActive
      : currentActive && (currentActive.childId || currentActive.id);
    const accountHasChildData = dataBases.some(base => {
      const value = getStorage(base, null);
      if (Array.isArray(value)) return value.length > 0;
      if (base === STORAGE_KEYS.WELLBEING) {
        return Boolean(value && typeof value === 'object' &&
          ((Array.isArray(value.journal) && value.journal.length) ||
            (Array.isArray(value.appointments) && value.appointments.length)));
      }
      return Boolean(value && typeof value === 'object' && Object.keys(value).length);
    });
    if (!children.length && accountHasChildData) {
      const childId = typeof currentActiveId === 'string' && currentActiveId
        ? currentActiveId
        : `child_${Date.now()}_legacy`;
      children = [{
        id: childId,
        childId,
        name: 'Friend',
        avatar: '🙂',
        ageRange: '',
        communication: ''
      }];
      if (!setChildren(children)) return false;
      setActiveChild(childId);
    }
    if (!children.length) return true;

    const normalizedChildren = children.map(child => ({
      ...child,
      id: child.childId || child.id,
      childId: child.childId || child.id
    }));
    if (normalizedChildren.some((child, index) =>
      child.childId !== children[index].childId || child.id !== children[index].id
    ) && !setChildren(normalizedChildren)) return false;
    children = normalizedChildren;
    const childIds = new Set(children.map(child => child.childId));
    const defaultChildId = children[0].childId;
    if (typeof currentActiveId !== 'string' || !childIds.has(currentActiveId)) {
      if (!setActiveChild(defaultChildId)) return false;
    }

    const appendUnique = (base, childId, items) => {
      if (!items.length) return true;
      const existing = getChildStorage(base, childId, []);
      const previous = Array.isArray(existing) ? existing : [];
      const ids = new Set(previous.map(item => item && item.id).filter(Boolean));
      const merged = previous.concat(items.filter(item => !item || !item.id || !ids.has(item.id)));
      return setChildStorage(base, childId, merged);
    };

    const activity = getStorage(STORAGE_KEYS.ACTIVITY, []);
    if (Array.isArray(activity) && activity.length) {
      const grouped = new Map();
      activity.forEach(item => {
        const childId = item && childIds.has(item.childId) ? item.childId : defaultChildId;
        const group = grouped.get(childId) || [];
        group.push({ ...item, childId });
        grouped.set(childId, group);
      });
      for (const [childId, items] of grouped) {
        if (!appendUnique(STORAGE_KEYS.ACTIVITY, childId, items)) return false;
      }
    }
    if (Array.isArray(activity) && !removeStorage(STORAGE_KEYS.ACTIVITY)) return false;

    const messages = getStorage(STORAGE_KEYS.MESSAGES, []);
    if (Array.isArray(messages) && messages.length) {
      const grouped = new Map();
      messages.forEach(item => {
        const childId = item && childIds.has(item.childId) ? item.childId : defaultChildId;
        const group = grouped.get(childId) || [];
        group.push({ ...item, childId });
        grouped.set(childId, group);
      });
      for (const [childId, items] of grouped) {
        if (!appendUnique(STORAGE_KEYS.MESSAGES, childId, items)) return false;
      }
    }
    if (Array.isArray(messages) && !removeStorage(STORAGE_KEYS.MESSAGES)) return false;

    const routines = getStorage(STORAGE_KEYS.ROUTINES, null);
    if (routines && typeof routines === 'object' && !Array.isArray(routines)) {
      let unassignedRoutine = null;
      for (const child of children) {
        if (Array.isArray(routines[child.childId])) {
          const existing = getChildStorage(STORAGE_KEYS.ROUTINES, child.childId, null);
          if (existing === null && !setChildStorage(STORAGE_KEYS.ROUTINES, child.childId, routines[child.childId])) return false;
        }
      }
      for (const [legacyChildId, tasks] of Object.entries(routines)) {
        if (!childIds.has(legacyChildId) && Array.isArray(tasks)) {
          unassignedRoutine = (unassignedRoutine || []).concat(tasks);
        }
      }
      if (unassignedRoutine) {
        const existing = getChildStorage(STORAGE_KEYS.ROUTINES, defaultChildId, []);
        const merged = Array.isArray(existing) ? existing.concat(unassignedRoutine) : unassignedRoutine;
        if (!setChildStorage(STORAGE_KEYS.ROUTINES, defaultChildId, merged)) return false;
      }
      if (!removeStorage(STORAGE_KEYS.ROUTINES)) return false;
    } else if (Array.isArray(routines) && routines.length) {
      if (!setChildStorage(STORAGE_KEYS.ROUTINES, defaultChildId, routines)) return false;
      if (!removeStorage(STORAGE_KEYS.ROUTINES)) return false;
    }

    const wellbeing = getStorage(STORAGE_KEYS.WELLBEING, null);
    if (wellbeing && typeof wellbeing === 'object' && !Array.isArray(wellbeing)) {
      if (Array.isArray(wellbeing.journal) && wellbeing.journal.length) {
        const grouped = new Map();
        wellbeing.journal.forEach(item => {
          const childId = item && childIds.has(item.childId) ? item.childId : defaultChildId;
          const group = grouped.get(childId) || [];
          group.push(item);
          grouped.set(childId, group);
        });
        for (const [childId, entries] of grouped) {
          const journal = getChildJournal(childId);
          const journalIds = new Set(journal.map(item => item && item.id).filter(Boolean));
          const merged = journal.concat(entries.filter(item => !item || !item.id || !journalIds.has(item.id)));
          if (!setChildJournal(childId, merged)) return false;
        }
      }
      delete wellbeing.journal;
      if (Object.keys(wellbeing).length) {
        if (!setStorage(STORAGE_KEYS.WELLBEING, wellbeing)) return false;
      } else if (!removeStorage(STORAGE_KEYS.WELLBEING)) return false;
    }

    const legacyAppointments = getStorage(STORAGE_KEYS.APPOINTMENTS, null);
    if (Array.isArray(legacyAppointments) && legacyAppointments.length) {
      const grouped = new Map();
      legacyAppointments.forEach(item => {
        const childId = item && childIds.has(item.childId) ? item.childId : defaultChildId;
        const group = grouped.get(childId) || [];
        group.push(item);
        grouped.set(childId, group);
      });
      for (const [childId, entries] of grouped) {
        const existing = getChildAppointments(childId);
        const ids = new Set(existing.map(item => item && item.id).filter(Boolean));
        if (!setChildAppointments(childId, existing.concat(
          entries.filter(item => !item || !item.id || !ids.has(item.id))
        ))) return false;
      }
    }
    if (Array.isArray(legacyAppointments) && !removeStorage(STORAGE_KEYS.APPOINTMENTS)) return false;

    const alerts = getStorage(STORAGE_KEYS.ALERTS, null);
    if (Array.isArray(alerts) && alerts.length) {
      const grouped = new Map();
      alerts.forEach(item => {
        const childId = item && childIds.has(item.childId) ? item.childId : defaultChildId;
        const group = grouped.get(childId) || [];
        group.push({ ...item, childId });
        grouped.set(childId, group);
      });
      for (const [childId, items] of grouped) {
        if (!appendUnique(STORAGE_KEYS.ALERTS, childId, items)) return false;
      }
    }
    if (Array.isArray(alerts) && !removeStorage(STORAGE_KEYS.ALERTS)) return false;
    return true;
  } catch (error) {
    console.warn('[AutiSense Storage] Could not migrate child-specific data:', error);
    showStorageWarning();
    return false;
  }
}

function deleteChildData(childId) {
  if (typeof childId !== 'string' || !childId) return false;
  let succeeded = true;
  [
    STORAGE_KEYS.ACTIVITY,
    STORAGE_KEYS.MESSAGES,
    STORAGE_KEYS.ROUTINES,
    STORAGE_KEYS.WELLBEING,
    STORAGE_KEYS.APPOINTMENTS,
    STORAGE_KEYS.ALERTS
  ].forEach(base => {
    if (!removeChildStorage(base, childId)) succeeded = false;
  });
  return succeeded;
}

// ============================================================================
// 3. ACTIVITY LOGGING & RETRIEVAL
// ({ type: 'mood'|'routine'|'aac', value, childId, timestamp })
// ============================================================================

function startOfLocalDate(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// Retain activity from today and the previous 89 local calendar dates.
function pruneActivityByDate(activities) {
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 89);
  const cutoffTime = cutoff.getTime();
  return activities.filter(item =>
    item && Number.isFinite(item.timestamp) && startOfLocalDate(new Date(item.timestamp)) >= cutoffTime
  );
}

function isAttentionActivity(type, value) {
  if (type === 'mood') {
    return value && ATTENTION_EVENTS.lowMoodNames.includes(value.moodName);
  }
  if (type === 'attention') {
    return value && value.action === ATTENTION_EVENTS.breakButtonAction;
  }
  if (type !== 'aac' || typeof value !== 'string') return false;

  const phraseText = value.toLocaleLowerCase().replace(/[.!?,;:]/g, '').trim();
  return ATTENTION_EVENTS.aacPhrases.some(phrase =>
    phraseText.includes(phrase.toLocaleLowerCase())
  );
}

function logActivity(type, value, childId = null) {
  try {
    const currentActive = getActiveChild();
    const effectiveChildId = childId || (currentActive ? currentActive.childId || currentActive.id : 'unknown');
    
    const activityItem = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      type, // 'mood' | 'routine' | 'aac' | 'attention'
      value,
      childId: effectiveChildId,
      timestamp: Date.now(),
      priority: isAttentionActivity(type, value) ? 'attention' : 'normal',
      ackAt: null,
      reply: null
    };

    const activities = getActivities(effectiveChildId);
    const list = pruneActivityByDate(Array.isArray(activities) ? activities : []);
    list.unshift(activityItem);

    return setChildStorage(STORAGE_KEYS.ACTIVITY, effectiveChildId, list) ? activityItem : null;
  } catch (err) {
    console.warn('[AutiSense Activity] Error logging activity:', err);
    return null;
  }
}

function acknowledgeActivity(activityId, reply = null, childId = null) {
  if (!activityId || (reply !== null && reply !== 'coming')) return false;
  const activeChild = childId || (getActiveChild() || {}).childId || (getActiveChild() || {}).id;
  const activities = activeChild ? getActivities(activeChild) : getActivities();
  if (!Array.isArray(activities)) return false;
  const index = activities.findIndex(item => item && item.id === activityId);
  if (index < 0) return false;
  const updated = activities.slice();
  updated[index] = {
    ...updated[index],
    ackAt: updated[index].ackAt || Date.now(),
    reply: reply === 'coming' ? 'coming' : (updated[index].reply || null)
  };
  return activeChild
    ? setChildStorage(STORAGE_KEYS.ACTIVITY, activeChild, updated)
    : false;
}

function getActivities(filterChildId = null) {
  if (filterChildId) {
    const activities = getChildStorage(STORAGE_KEYS.ACTIVITY, filterChildId, []);
    if (!Array.isArray(activities)) return [];
    const recent = pruneActivityByDate(activities);
    if (recent.length !== activities.length) setChildStorage(STORAGE_KEYS.ACTIVITY, filterChildId, recent);
    return recent.slice().sort((first, second) => second.timestamp - first.timestamp);
  }
  return getChildren()
    .flatMap(child => getActivities(child.childId || child.id))
    .sort((first, second) => second.timestamp - first.timestamp);
}

function getChildMessages(childId = null) {
  if (childId) {
    const messages = getChildStorage(STORAGE_KEYS.MESSAGES, childId, []);
    return Array.isArray(messages)
      ? messages.slice().sort((first, second) => second.createdAt - first.createdAt)
      : [];
  }
  return getChildren()
    .flatMap(child => getChildMessages(child.childId || child.id))
    .sort((first, second) => second.createdAt - first.createdAt);
}

function sendChildMessage(childId, text, emoji) {
  if (!childId || typeof text !== 'string' || !text.trim() ||
      text.trim().length > 60 || typeof emoji !== 'string') return false;
  const messages = getChildMessages(childId);
  messages.unshift({
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    childId,
    text: text.trim(),
    emoji,
    createdAt: Date.now(),
    seenAt: null
  });
  return setChildStorage(STORAGE_KEYS.MESSAGES, childId, messages);
}

function markChildMessageSeen(messageId, childId) {
  const messages = getChildMessages(childId);
  const index = messages.findIndex(message =>
    message && message.id === messageId && message.childId === childId
  );
  if (index < 0 || messages[index].seenAt) return false;
  const updated = messages.slice();
  updated[index] = { ...updated[index], seenAt: Date.now() };
  return setChildStorage(STORAGE_KEYS.MESSAGES, childId, updated);
}

function getRoutine(childId) {
  const routines = getChildStorage(STORAGE_KEYS.ROUTINES, childId, []);
  return Array.isArray(routines) ? routines : [];
}

function saveRoutine(childId, tasks) {
  if (!Array.isArray(tasks)) return false;
  return setChildStorage(STORAGE_KEYS.ROUTINES, childId, tasks);
}

function ensureDefaultRoutine(childId) {
  if (getChildStorage(STORAGE_KEYS.ROUTINES, childId, null) !== null) return true;
  const starters = [
    { title: 'Get dressed', icon: '👕', time: '07:30' },
    { title: 'Eat breakfast', icon: '🥣', time: '08:00' },
    { title: 'Pack my bag', icon: '🎒', time: '08:30' },
    { title: 'Take a calm break', icon: '🛋️', time: '' }
  ].map((task, order) => ({
    id: `task_${childId}_${order + 1}`,
    ...task,
    order
  }));
  return saveRoutine(childId, starters);
}

// ============================================================================
// 4. SHARED SOUND SETTINGS & STATE
// ============================================================================

const soundState = {
  soundEnabled: false,
  soundVolume: 0.7,
  speechVolume: 1.0,
  audioCtx: null
};

function loadSoundSettings() {
  migrateLegacySoundSettings();
  const settings = getStorage(STORAGE_KEYS.SETTINGS, {});
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return soundState;
  if (typeof settings.soundEnabled === 'boolean') {
    soundState.soundEnabled = settings.soundEnabled;
  }
  if (typeof settings.soundVolume === 'number') {
    soundState.soundVolume = settings.soundVolume;
  }
  if (typeof settings.speechVolume === 'number') {
    soundState.speechVolume = settings.speechVolume;
  }
  return soundState;
}

function saveSoundSettings() {
  const saved = getStorage(STORAGE_KEYS.SETTINGS, {});
  const settings = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  settings.soundEnabled = soundState.soundEnabled;
  settings.soundVolume = soundState.soundVolume;
  settings.speechVolume = soundState.speechVolume;
  return setStorage(STORAGE_KEYS.SETTINGS, settings);
}

function updateSoundSettings(patch) {
  const settings = getStorage(STORAGE_KEYS.SETTINGS, {});
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return false;
  Object.assign(settings, patch);
  const saved = setStorage(STORAGE_KEYS.SETTINGS, settings);
  if (saved) {
    if (typeof settings.soundEnabled === 'boolean') soundState.soundEnabled = settings.soundEnabled;
    if (typeof settings.soundVolume === 'number') soundState.soundVolume = settings.soundVolume;
    if (typeof settings.speechVolume === 'number') soundState.speechVolume = settings.speechVolume;
  }
  return saved;
}

function migrateLegacySoundSettings() {
  try {
    const legacy = {
      enabled: localStorage.getItem('autisense_sound_enabled'),
      volume: localStorage.getItem('autisense_sound_volume'),
      speechVolume: localStorage.getItem('autisense_speech_volume')
    };
    const anyLegacy = Object.values(legacy).some(value => value !== null);
    if (!anyLegacy) return;

    const settings = getStorage(STORAGE_KEYS.SETTINGS, {});
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) return;
    if (typeof settings.soundEnabled !== 'boolean' && legacy.enabled !== null) {
      settings.soundEnabled = legacy.enabled === 'true';
    }
    const volume = Number(legacy.volume);
    if (typeof settings.soundVolume !== 'number' && legacy.volume !== null &&
        Number.isFinite(volume) && volume >= 0 && volume <= 1) settings.soundVolume = volume;
    const speechVolume = Number(legacy.speechVolume);
    if (typeof settings.speechVolume !== 'number' && legacy.speechVolume !== null &&
        Number.isFinite(speechVolume) && speechVolume >= 0 && speechVolume <= 1) {
      settings.speechVolume = speechVolume;
    }
    if (setStorage(STORAGE_KEYS.SETTINGS, settings)) {
      ['autisense_sound_enabled', 'autisense_sound_volume', 'autisense_speech_volume']
        .forEach(key => localStorage.removeItem(key));
    }
  } catch (err) {
    console.warn('[AutiSense Storage] Could not migrate legacy sound settings:', err);
    showStorageWarning();
  }
}

function toggleSharedSound() {
  const previous = soundState.soundEnabled;
  soundState.soundEnabled = !soundState.soundEnabled;
  if (!saveSoundSettings()) {
    soundState.soundEnabled = previous;
    return previous;
  }
  if (soundState.soundEnabled) {
    playGentleSharedChime(520, 0.15);
  }
  return soundState.soundEnabled;
}

function setSharedSoundVolume(vol) {
  const previous = soundState.soundVolume;
  soundState.soundVolume = Math.max(0, Math.min(1, parseFloat(vol) || 0));
  const saved = saveSoundSettings();
  if (!saved) soundState.soundVolume = previous;
  return saved;
}

function setSharedSpeechVolume(vol) {
  const previous = soundState.speechVolume;
  soundState.speechVolume = Math.max(0, Math.min(1, parseFloat(vol) || 0));
  const saved = saveSoundSettings();
  if (!saved) soundState.speechVolume = previous;
  return saved;
}

function playGentleSharedChime(freq = 440, duration = 0.2) {
  if (!soundState.soundEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!soundState.audioCtx) {
      soundState.audioCtx = new AudioContext();
    }
    if (soundState.audioCtx.state === 'suspended') {
      soundState.audioCtx.resume();
    }

    const osc = soundState.audioCtx.createOscillator();
    const gain = soundState.audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, soundState.audioCtx.currentTime);

    const masterGain = 0.08 * soundState.soundVolume;
    gain.gain.setValueAtTime(0.001, soundState.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(masterGain, soundState.audioCtx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, soundState.audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(soundState.audioCtx.destination);

    osc.start();
    osc.stop(soundState.audioCtx.currentTime + duration + 0.05);
  } catch (e) {
    console.warn('[AutiSense Audio] Could not play sound:', e);
  }
}

// ============================================================================
// 5. CRYPTOGRAPHIC SALTED SHA-256 (WEB CRYPTO) FOR PASSWORDS & PINS
// ============================================================================

function generateRandomSalt(byteLength = 16) {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
}

async function hashStringWithSalt(rawString, saltHex) {
  const enc = new TextEncoder();
  const saltBytes = hexToBytes(saltHex);
  const rawBytes = enc.encode(rawString);
  const combined = new Uint8Array(saltBytes.length + rawBytes.length);
  combined.set(saltBytes, 0);
  combined.set(rawBytes, saltBytes.length);
  const hashBuffer = await crypto.subtle.digest('SHA-256', combined);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ============================================================================
// 6. DEMO MODE SEEDING & RIBBON DISPLAY
// ============================================================================

function checkIsDemo() {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('demo') === '1') {
      sessionStorage.setItem('autisense_demo', '1');
      return true;
    }
    return sessionStorage.getItem('autisense_demo') === '1';
  } catch (err) {
    console.warn('[AutiSense Storage] Could not read demo state:', err);
    return false;
  }
}

function seedSampleDemoDataIfMissing() {
  // 1. Account
  let account = getAccount();
  if (!account) {
    account = {
      name: 'Sarah (Caregiver)',
      relationship: 'parent',
      email: 'demo@autisense.org',
      language: 'English',
      phone: '(555) 234-5678'
    };
    setAccount(account);
  }

  // 2. Children
  let children = getChildren();
  if (children.length === 0) {
    children = [
      {
        id: 'child_aarav',
        childId: 'child_aarav',
        name: 'Aarav',
        age: 7,
        ageRange: '6-9',
        avatar: '🦁',
        communication: 'a few words',
        sensory: ['sound', 'crowds'],
        interests: 'Trains, space, drawing'
      },
      {
        id: 'child_meera',
        childId: 'child_meera',
        name: 'Meera',
        age: 12,
        ageRange: '10-13',
        avatar: '🐬',
        communication: 'speaks in sentences',
        sensory: ['bright light'],
        interests: 'Marine biology, ocean sounds'
      }
    ];
    setChildren(children);
    setActiveChild(children[0].childId);
  }
  children.forEach(child => {
    const childId = child.childId || child.id;
    ensureDefaultRoutine(childId);
    if (!getActivities(childId).length) {
      const now = Date.now();
      setChildStorage(STORAGE_KEYS.ACTIVITY, childId, childId === 'child_aarav' ? [
        { id: 'demo_aarav_mood', type: 'mood', value: { moodName: 'Happy', emoji: '😊' }, childId, timestamp: now - 18 * 60 * 1000, priority: 'normal', ackAt: null },
        { id: 'demo_aarav_routine', type: 'routine', value: { taskId: `task_${childId}_1`, taskTitle: 'Get dressed', completed: true }, childId, timestamp: now - 12 * 60 * 1000, priority: 'normal', ackAt: null },
        { id: 'demo_aarav_aac', type: 'aac', value: 'I feel calm now', childId, timestamp: now - 5 * 60 * 1000, priority: 'normal', ackAt: null }
      ] : [
        { id: 'demo_meera_mood', type: 'mood', value: { moodName: 'Need Help', emoji: '🫶' }, childId, timestamp: now - 32 * 60 * 1000, priority: 'attention', ackAt: null },
        { id: 'demo_meera_routine', type: 'routine', value: { taskId: `task_${childId}_1`, taskTitle: 'Get dressed', completed: true }, childId, timestamp: now - 22 * 60 * 1000, priority: 'normal', ackAt: null },
        { id: 'demo_meera_aac', type: 'aac', value: 'I need a break', childId, timestamp: now - 8 * 60 * 1000, priority: 'attention', ackAt: null }
      ]);
    }
    if (!getChildMessages(childId).length) {
      sendChildMessage(childId, childId === 'child_aarav' ? 'Well done!' : 'I can help', childId === 'child_aarav' ? '😊' : '🤝');
    }
    if (!getChildJournal(childId).length) {
      setChildJournal(childId, [{
        id: `demo_journal_${childId}`,
        date: 'Today',
        category: 'Daily observation',
        severity: 'normal',
        trigger: childId === 'child_aarav' ? 'A busy morning.' : 'A change in the afternoon plan.',
        intervention: 'Took a quiet break and checked the visual routine.',
        outcome: 'Returned to the next activity when ready.'
      }]);
    }
  });

  // 3. Contacts
  let contacts = getStorage(STORAGE_KEYS.CONTACTS, null);
  if (!contacts) {
    contacts = [
      {
        id: 'c1',
        name: 'Sarah (Mother)',
        role: 'Primary Guardian',
        phone: '(555) 234-5678',
        avatar: '👩'
      },
      {
        id: 'c2',
        name: 'Ms. Jenkins',
        role: 'School Special Ed Aide • Room 4B',
        phone: '(555) 456-7890',
        avatar: '🏫'
      },
      {
        id: 'c3',
        name: 'Dr. Elena Vance',
        role: 'Pediatric Neurologist • Children\'s Clinic',
        phone: '(555) 890-1234',
        avatar: '👩‍⚕️'
      }
    ];
    setStorage(STORAGE_KEYS.CONTACTS, contacts);
  }

}

function formatLocalDateValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function migrateLegacyAppointments() {
  const existing = getStorage(STORAGE_KEYS.APPOINTMENTS, null);
  const wellbeing = getStorage(STORAGE_KEYS.WELLBEING, null);
  if (!wellbeing || !Array.isArray(wellbeing.appointments)) return true;

  if (wellbeing.appointments.length) {
    if (existing !== null && !Array.isArray(existing)) return false;
    const migrated = wellbeing.appointments.map(entry => {
      const appointment = entry && typeof entry === 'object' ? entry : {};
      const legacyTime = String(appointment.time || '');
      const timeMatch = legacyTime.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      let date = new Date();
      const dayMatch = legacyTime.match(/\b(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
      if (dayMatch) {
        const namedDay = dayMatch[1].toLowerCase();
        if (namedDay === 'tomorrow') {
          date.setDate(date.getDate() + 1);
        } else if (namedDay !== 'today') {
          const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          let offset = (weekdays.indexOf(namedDay) - date.getDay() + 7) % 7;
          if (offset === 0) offset = 7;
          date.setDate(date.getDate() + offset);
        }
      } else {
        date.setDate(date.getDate() + 1);
      }

      let time = '09:00';
      if (timeMatch) {
        let hours = Number(timeMatch[1]);
        const minutes = Number(timeMatch[2]);
        if (timeMatch[3]) {
          const meridiem = timeMatch[3].toUpperCase();
          hours = (hours % 12) + (meridiem === 'PM' ? 12 : 0);
        }
        if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
          time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
        }
      }

      const notes = [legacyTime, appointment.details].filter(Boolean).join('\n');
      return {
        id: appointment.id || `appointment_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        ...(typeof appointment.childId === 'string' ? { childId: appointment.childId } : {}),
        title: String(appointment.title || 'Imported appointment'),
        date: formatLocalDateValue(date),
        time,
        duration: 1,
        location: '',
        notes,
        reminder: 'none',
        repeat: 'none',
        firedReminderDates: []
      };
    });

    const appointments = Array.isArray(existing) ? existing.slice() : [];
    const appointmentIds = new Set(appointments.map(item => item && item.id).filter(Boolean));
    appointments.push(...migrated.filter(item => !item.id || !appointmentIds.has(item.id)));
    if (!setStorage(STORAGE_KEYS.APPOINTMENTS, appointments)) return false;
  }

  delete wellbeing.appointments;
  return setStorage(STORAGE_KEYS.WELLBEING, wellbeing);
}

function seedDemoAppointmentsIfMissing() {
  const children = getChildren();
  if (!children.length) return;
  const childId = children[0].childId || children[0].id;
  if (getChildAppointments(childId).length) return;
  const makeDate = offset => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return formatLocalDateValue(date);
  };
  const appointments = [
    {
      id: 'demo_appointment_speech',
      title: 'Speech and language visit',
      date: makeDate(1),
      time: '15:30',
      duration: 1,
      location: 'Speech room 2',
      notes: 'A fictional sample appointment for the AutiSense demo.',
      reminder: '10',
      repeat: 'none',
      firedReminderDates: []
    },
    {
      id: 'demo_appointment_occupational',
      title: 'Occupational therapy',
      date: makeDate(3),
      time: '10:00',
      duration: 1,
      location: 'Clinic annex',
      notes: 'A fictional sample appointment for the AutiSense demo.',
      reminder: '60',
      repeat: 'weekly',
      firedReminderDates: []
    },
    {
      id: 'demo_appointment_past',
      title: 'Family check-in',
      date: makeDate(-2),
      time: '09:00',
      duration: 1,
      location: 'Home',
      notes: 'A fictional past appointment for the AutiSense demo.',
      reminder: 'none',
      repeat: 'none',
      firedReminderDates: []
    }
  ];
  setChildAppointments(childId, appointments);
}

function getAppointmentReminderOccurrence(appointment, now) {
  const dateParts = String(appointment.date || '').split('-').map(Number);
  const timeParts = String(appointment.time || '').split(':').map(Number);
  if (dateParts.length !== 3 || timeParts.length < 2 || dateParts.some(part => !Number.isInteger(part))) return null;

  let start = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], timeParts[0], timeParts[1]);
  if (Number.isNaN(start.getTime())) return null;
  const durationMinutes = (Number(appointment.duration) || 1) * 60;
  const anchorDay = start.getDate();
  let end = new Date(start.getTime() + durationMinutes * 60000);
  const repeats = appointment.repeat === 'weekly' || appointment.repeat === 'monthly';
  let iterations = 0;

  while (repeats && end <= now && iterations < 5000) {
    if (appointment.repeat === 'weekly') {
      start.setDate(start.getDate() + 7);
    } else {
      start.setDate(1);
      start.setMonth(start.getMonth() + 1);
      const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
      start.setDate(Math.min(anchorDay, lastDay));
    }
    end = new Date(start.getTime() + durationMinutes * 60000);
    iterations += 1;
  }
  if (end <= now) return null;
  return start;
}

function checkAppointmentReminders() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

  const appointmentGroups = getChildren().map(child => ({
    childId: child.childId || child.id,
    appointments: getChildAppointments(child.childId || child.id)
  }));
  const appointments = appointmentGroups.flatMap(group =>
    group.appointments.map(appointment => ({ ...appointment, childId: group.childId }))
  );
  const now = new Date();
  const isCaregiver = window.location.pathname.toLowerCase().includes('caregiver.html');
  const caregiverUnlocked = isCaregiver &&
    typeof isDashboardUnlocked !== 'undefined' &&
    isDashboardUnlocked;
  const changedChildIds = new Set();

  appointments.forEach(appointment => {
    const reminderMinutes = Number(appointment.reminder) || 0;
    if (!reminderMinutes) return;
    const start = getAppointmentReminderOccurrence(appointment, now);
    if (!start) return;

    const reminderTime = new Date(start.getTime() - reminderMinutes * 60000);
    const occurrenceKey = `${appointment.id}:${start.getTime()}`;
    if (now < reminderTime) return;

    const fired = Array.isArray(appointment.firedReminderDates)
      ? appointment.firedReminderDates
      : [];
    const firedTimestamp = start.toISOString();
    if (fired.includes(firedTimestamp) || firedAppointmentReminderKeys.has(occurrenceKey)) return;

    try {
      const notificationOptions = caregiverUnlocked
        ? {
            body: `Starts ${start.toLocaleString()}${appointment.location ? ` at ${appointment.location}` : ''}`,
            tag: `autisense-${occurrenceKey}`
          }
        : { body: '', tag: `autisense-${occurrenceKey}` };
      const notification = new Notification(
        caregiverUnlocked ? appointment.title : 'You have an appointment reminder',
        notificationOptions
      );
      if (!caregiverUnlocked) notification.onclick = () => window.focus();
      firedAppointmentReminderKeys.add(occurrenceKey);
      appointment.firedReminderDates = [...fired, firedTimestamp];
      changedChildIds.add(appointment.childId);
    } catch (error) {
      console.warn('[AutiSense Notifications] Could not show appointment reminder:', error);
    }
  });

  changedChildIds.forEach(childId => {
    const updated = appointments
      .filter(appointment => appointment.childId === childId)
      .map(({ childId: ignoredChildId, ...appointment }) => appointment);
    if (!setChildAppointments(childId, updated)) {
      console.warn('[AutiSense Notifications] Could not save appointment reminder state for a child.');
    }
  });
}

function startSharedAppointmentReminderChecks() {
  const page = window.location.pathname.toLowerCase();
  if (!page.includes('caregiver.html') && !page.includes('app.html')) return;
  checkAppointmentReminders();
  window.setInterval(checkAppointmentReminders, 60000);
  window.addEventListener('storage', event => {
    if (!event.key || event.key.startsWith(`${storageKey(STORAGE_KEYS.APPOINTMENTS)}:`)) {
      checkAppointmentReminders();
    }
  });
}

function renderDemoRibbonIfActive() {
  if (!checkIsDemo()) return;
  if (document.getElementById('autisense-demo-ribbon')) return;

  const ribbon = document.createElement('div');
  ribbon.id = 'autisense-demo-ribbon';
  ribbon.className = 'demo-mode-ribbon';
  ribbon.setAttribute('role', 'status');
  ribbon.innerHTML = `
    <span class="demo-pill" aria-hidden="true">Demo Mode</span>
    <span>Demo data: fictional example profiles and activity stay local in this browser.</span>
  `;

  document.body.insertBefore(ribbon, document.body.firstChild);
}

function preserveDemoFlagInNavigation() {
  if (!checkIsDemo()) return;
  document.querySelectorAll('a[data-preserve-demo]').forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;
    const hashIndex = href.indexOf('#');
    const hash = hashIndex >= 0 ? href.slice(hashIndex) : '';
    const withoutHash = hashIndex >= 0 ? href.slice(0, hashIndex) : href;
    const queryIndex = withoutHash.indexOf('?');
    const path = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
    const params = new URLSearchParams(queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : '');
    params.set('demo', '1');
    link.setAttribute('href', `${path}?${params.toString()}${hash}`);
  });
}

// ============================================================================
// 7. GLOBAL AUTH GUARD
// The head performs the synchronous marker check; this confirms the server session.
// ============================================================================

function enforceAuthGuard() {
  const currentPath = window.location.pathname.toLowerCase();
  const isProtectedPage = currentPath.includes('select.html') ||
                          currentPath.includes('app.html') ||
                          currentPath.includes('caregiver.html') ||
                          currentPath.includes('profile.html');

  if (!isProtectedPage) return;

  let hasDemo = false;
  let hasMarker = false;
  try {
    hasDemo = checkIsDemo();
    const marker = getStorage('autisense_session', null);
    hasMarker = Boolean(
      marker &&
      (typeof marker.userId === 'string' || Number.isInteger(marker.userId)) &&
      typeof marker.email === 'string' &&
      marker.email
    );
  } catch (err) {
    console.warn('[AutiSense Guard] Browser storage is unavailable; treating the user as logged out.', err);
    window.location.replace('index.html?storage=blocked');
    return;
  }

  if (!hasMarker && !hasDemo) {
    let childDeviceReady = false;
    try {
      childDeviceReady =
        currentPath.includes('app.html') &&
        localStorage.getItem('autisense_device_mode') === 'child' &&
        (['unpaired', 'invalid', 'storage-error'].includes(
          sessionStorage.getItem('autisense_pair_result')
        ) ||
          !localStorage.getItem('autisense_child_family_code') ||
          /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(
            localStorage.getItem('autisense_child_family_code') || ''
          ));
    } catch (error) {
      console.warn('[AutiSense Guard] Could not check child-device pairing:', error);
    }
    if (childDeviceReady) return;
    window.location.replace('index.html');
    return;
  }

  if (hasMarker && !hasDemo) {
    accountApiRequest('/api/me')
      .then(data => {
        try {
          setAuthenticatedAccount(data.user);
        } catch (error) {
          console.warn('[AutiSense Auth] Could not update saved account details:', error);
          showStorageWarning();
        }
      })
      .catch(error => {
        if (error.status === 401) {
          clearAuthenticatedMarker();
          window.location.replace('index.html');
          return;
        }
        showAccountServiceOfflineNotice();
      });
  }
}

function processChildDeviceLink() {
  if (!window.location.pathname.toLowerCase().includes('app.html')) return;
  const url = new URL(window.location.href);
  const familyCode = url.searchParams.get('pair');
  const requestedChildId = url.searchParams.get('child');
  const unpair = url.searchParams.get('unpair');
  if (familyCode === null && unpair === null) return;

  try {
    if (familyCode !== null) {
      const code = familyCode.toUpperCase();
      const currentChild = getActiveChild();
      const childId = requestedChildId ||
        localStorage.getItem('autisense_child_id') ||
        (currentChild && (currentChild.childId || currentChild.id)) ||
        'default_child';
      if (!/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(code) ||
          !/^[A-Za-z0-9_-]{1,80}$/.test(childId)) {
        sessionStorage.setItem('autisense_pair_result', 'invalid');
      } else {
        localStorage.setItem('autisense_child_family_code', code);
        localStorage.setItem('autisense_child_id', childId);
        localStorage.setItem('autisense_device_mode', 'child');
        localStorage.removeItem('autisense_device_unpaired');
        sessionStorage.setItem('autisense_pair_result', 'paired');
      }
    } else if (unpair === '1') {
      localStorage.removeItem('autisense_child_family_code');
      localStorage.removeItem('autisense_child_id');
      localStorage.setItem('autisense_device_mode', 'child');
      localStorage.setItem('autisense_device_unpaired', '1');
      sessionStorage.setItem('autisense_pair_result', 'unpaired');
    }
  } catch (error) {
    console.warn('[AutiSense Pairing] Could not save the child-device pairing:', error);
    sessionStorage.setItem('autisense_pair_result', 'storage-error');
  }

  url.searchParams.delete('pair');
  url.searchParams.delete('child');
  url.searchParams.delete('unpair');
  window.history.replaceState(null, '', url.toString());
}

// ============================================================================
// 8. THEME INITIALIZATION
// ============================================================================

function initSensoryTheme() {
  try {
    const savedTheme = getStorage('autisense_theme', null);
    if (savedTheme === 'twilight') {
      document.body.classList.add('theme-twilight');
    }
  } catch (e) {}
}

// Run shared initialization automatically on DOM load
window.addEventListener('DOMContentLoaded', () => {
  const isLandingPage = /(?:^|\/)index\.html$/i.test(window.location.pathname) ||
    window.location.pathname.endsWith('/');
  if (isLandingPage) initializeDemoReset();

  initSensoryTheme();
  requestPersistentStorage();
  if (new URLSearchParams(window.location.search).get('storage') === 'blocked') showStorageWarning();
  if (localStorageIsBlocked()) showStorageWarning();
  loadSoundSettings();
  if (!migrateLegacyAppointments()) {
    console.warn('[AutiSense Storage] Legacy appointments are still present because migration did not complete.');
    showStorageWarning();
  }
  preserveDemoFlagInNavigation();
  processChildDeviceLink();

  if (checkIsDemo()) {
    seedSampleDemoDataIfMissing();
    seedDemoAppointmentsIfMissing();
    renderDemoRibbonIfActive();
  }
  if (!migrateLegacyChildData()) {
    console.warn('[AutiSense Storage] Legacy child data is still present because migration did not complete.');
  }

  enforceAuthGuard();
  startSharedAppointmentReminderChecks();
});

function localStorageIsBlocked() {
  try {
    localStorage.getItem('autisense_account');
    return false;
  } catch (err) {
    console.warn('[AutiSense Storage] Browser storage is unavailable:', err);
    return true;
  }
}
