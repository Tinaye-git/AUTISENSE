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
  ACTIVE_CHILD: 'autisense_activeChild',
  PIN_HASH: 'autisense_pinHash',
  ACTIVITY: 'autisense_activity',
  SETTINGS: 'autisense_settings',
  CONTACTS: 'autisense_contacts',
  WELLBEING: 'autisense_wellbeing'
};

// ============================================================================
// 1. SAFE LOCALSTORAGE HELPERS (ALL WRAPPED IN TRY / CATCH)
// ============================================================================

function getStorage(key, defaultValue = null) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[AutiSense Storage] Error reading key "${key}":`, err);
    return defaultValue;
  }
}

function setStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error writing key "${key}":`, err);
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error removing key "${key}":`, err);
    return false;
  }
}

function clearAllAutiSenseData() {
  try {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem('autisense_theme');
    return true;
  } catch (err) {
    console.warn('[AutiSense Storage] Error clearing data:', err);
    return false;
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
  return setStorage(STORAGE_KEYS.CHILDREN, childrenList);
}

function getActiveChild() {
  const children = getChildren();
  if (children.length === 0) {
    return {
      id: 'default_child',
      name: 'Leo',
      avatar: '🦁',
      ageRange: '6-9',
      communication: 'a few words'
    };
  }

  const activeIdOrChild = getStorage(STORAGE_KEYS.ACTIVE_CHILD, null);
  if (activeIdOrChild) {
    if (typeof activeIdOrChild === 'object' && activeIdOrChild.id) {
      const match = children.find(c => c.id === activeIdOrChild.id);
      return match || activeIdOrChild;
    }
    if (typeof activeIdOrChild === 'string') {
      const match = children.find(c => c.id === activeIdOrChild);
      if (match) return match;
    }
  }

  // Fallback to first child
  return children[0];
}

function setActiveChild(childOrId) {
  if (typeof childOrId === 'string') {
    const match = getChildren().find(c => c.id === childOrId);
    if (match) {
      setStorage(STORAGE_KEYS.ACTIVE_CHILD, match);
      return match;
    }
  } else if (childOrId && typeof childOrId === 'object') {
    setStorage(STORAGE_KEYS.ACTIVE_CHILD, childOrId);
    return childOrId;
  }
  return null;
}

// ============================================================================
// 3. ACTIVITY LOGGING & RETRIEVAL
// ({ type: 'mood'|'routine'|'aac', value, childId, timestamp })
// ============================================================================

function logActivity(type, value, childId = null) {
  try {
    const currentActive = getActiveChild();
    const effectiveChildId = childId || (currentActive ? currentActive.id : 'unknown');
    
    const activityItem = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      type, // 'mood' | 'routine' | 'aac'
      value,
      childId: effectiveChildId,
      timestamp: Date.now()
    };

    const activities = getStorage(STORAGE_KEYS.ACTIVITY, []);
    const list = Array.isArray(activities) ? activities : [];
    list.unshift(activityItem);

    // Keep the most recent 150 items to ensure fast browser performance
    if (list.length > 150) list.length = 150;

    setStorage(STORAGE_KEYS.ACTIVITY, list);
    return activityItem;
  } catch (err) {
    console.warn('[AutiSense Activity] Error logging activity:', err);
    return null;
  }
}

function getActivities(filterChildId = null) {
  const activities = getStorage(STORAGE_KEYS.ACTIVITY, []);
  if (!Array.isArray(activities)) return [];
  if (!filterChildId) return activities;
  return activities.filter(a => a.childId === filterChildId);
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
  const settings = getStorage(STORAGE_KEYS.SETTINGS, {});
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
  const settings = getStorage(STORAGE_KEYS.SETTINGS, {}) || {};
  settings.soundEnabled = soundState.soundEnabled;
  settings.soundVolume = soundState.soundVolume;
  settings.speechVolume = soundState.speechVolume;
  setStorage(STORAGE_KEYS.SETTINGS, settings);
}

function toggleSharedSound() {
  soundState.soundEnabled = !soundState.soundEnabled;
  saveSoundSettings();
  if (soundState.soundEnabled) {
    playGentleSharedChime(520, 0.15);
  }
  return soundState.soundEnabled;
}

function setSharedSoundVolume(vol) {
  soundState.soundVolume = Math.max(0, Math.min(1, parseFloat(vol) || 0));
  saveSoundSettings();
}

function setSharedSpeechVolume(vol) {
  soundState.speechVolume = Math.max(0, Math.min(1, parseFloat(vol) || 0));
  saveSoundSettings();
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
    // Audio autostart rules may suppress until interaction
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
      const settings = getStorage(STORAGE_KEYS.SETTINGS, {}) || {};
      settings.isDemo = true;
      setStorage(STORAGE_KEYS.SETTINGS, settings);
      return true;
    }
    const settings = getStorage(STORAGE_KEYS.SETTINGS, {});
    return Boolean(settings && settings.isDemo);
  } catch (err) {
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
      phone: '(555) 234-5678',
      passwordHash: 'demopasshash',
      salt: 'demosalt'
    };
    setAccount(account);
  }

  // 2. Children
  let children = getChildren();
  if (children.length === 0) {
    children = [
      {
        id: 'child_leo',
        name: 'Leo',
        ageRange: '6-9',
        avatar: '🦁',
        communication: 'a few words',
        sensory: ['sound', 'crowds'],
        interests: 'Trains, space, drawing',
        calmers: 'Paced breathing, quiet tent, bubble popping',
        overwhelmers: 'Sudden alarms, busy cafeterias',
        supportNeeds: 'Needs some support (often called Level 1)'
      },
      {
        id: 'child_maya',
        name: 'Maya',
        ageRange: '10-13',
        avatar: '🐬',
        communication: 'speaks in sentences',
        sensory: ['bright light'],
        interests: 'Marine biology, ocean sounds',
        calmers: 'Ocean waves audio, dim lighting',
        overwhelmers: 'Fluorescent lights',
        supportNeeds: 'Needs some support (often called Level 1)'
      }
    ];
    setChildren(children);
    setActiveChild(children[0]);
  }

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

  // 4. Wellbeing (Journal & Appointments)
  let wellbeing = getStorage(STORAGE_KEYS.WELLBEING, null);
  if (!wellbeing) {
    wellbeing = {
      journal: [
        {
          id: 'j1',
          date: 'Yesterday, 12:15 PM',
          category: 'Auditory Overload',
          severity: 'high',
          trigger: 'Sudden school fire drill alarm test.',
          intervention: 'Put on noise-cancelling headphones + 4-4 breathing circle.',
          outcome: 'Calmed down in 7 minutes. Safely returned to class.'
        },
        {
          id: 'j2',
          date: '2 Days Ago, 10:30 AM',
          category: 'Visual Flicker',
          severity: 'normal',
          trigger: 'Fluorescent lights buzzing in hallway.',
          intervention: 'Moved to low-sensory annex with dim warm lighting.',
          outcome: 'Successfully resumed reading activity.'
        }
      ],
      appointments: [
        {
          id: 'a1',
          title: 'Speech & Language Therapy',
          time: 'Tomorrow at 03:30 PM',
          details: 'With Sarah • Speech room 2',
          status: 'Confirmed'
        },
        {
          id: 'a2',
          title: 'Occupational Therapy (Sensory Gym)',
          time: 'Friday at 10:00 AM',
          details: 'Clinic Annex • Balance & motor calm',
          status: 'Confirmed'
        }
      ]
    };
    setStorage(STORAGE_KEYS.WELLBEING, wellbeing);
  }

  // 5. Activity seed
  let activities = getStorage(STORAGE_KEYS.ACTIVITY, null);
  if (!activities || activities.length === 0) {
    const now = Date.now();
    activities = [
      {
        id: 'act_init_1',
        type: 'mood',
        value: { moodName: 'Happy', emoji: '😊' },
        childId: 'child_leo',
        timestamp: now - 1000 * 60 * 35
      },
      {
        id: 'act_init_2',
        type: 'routine',
        value: { taskTitle: 'Pack Sensory Backpack', completed: true },
        childId: 'child_leo',
        timestamp: now - 1000 * 60 * 25
      },
      {
        id: 'act_init_3',
        type: 'aac',
        value: 'I feel calm now',
        childId: 'child_leo',
        timestamp: now - 1000 * 60 * 10
      }
    ];
    setStorage(STORAGE_KEYS.ACTIVITY, activities);
  }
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
    <span>Prototype demonstration: all data remains local in your browser.</span>
  `;

  document.body.insertBefore(ribbon, document.body.firstChild);
}

// ============================================================================
// 7. GLOBAL AUTH GUARD
// If there is no account and no demo=1, redirect to index.html on protected pages.
// ============================================================================

function enforceAuthGuard() {
  const currentPath = window.location.pathname.toLowerCase();
  const isProtectedPage = currentPath.includes('select.html') ||
                          currentPath.includes('app.html') ||
                          currentPath.includes('caregiver.html');

  if (!isProtectedPage) return;

  const isDemo = checkIsDemo();
  const account = getAccount();

  if (!account && !isDemo) {
    console.warn('[AutiSense Guard] No account or demo detected. Redirecting to index.html.');
    window.location.replace('index.html');
  }
}

// ============================================================================
// 8. THEME INITIALIZATION
// ============================================================================

function initSensoryTheme() {
  try {
    const savedTheme = localStorage.getItem('autisense_theme');
    if (savedTheme === 'twilight') {
      document.body.classList.add('theme-twilight');
    }
  } catch (e) {}
}

// Run shared initialization automatically on DOM load
window.addEventListener('DOMContentLoaded', () => {
  initSensoryTheme();
  loadSoundSettings();

  if (checkIsDemo()) {
    seedSampleDemoDataIfMissing();
    renderDemoRibbonIfActive();
  }

  enforceAuthGuard();
});
