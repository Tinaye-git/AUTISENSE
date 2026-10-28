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
  MESSAGES: 'autisense_messages',
  SETTINGS: 'autisense_settings',
  CONTACTS: 'autisense_contacts',
  WELLBEING: 'autisense_wellbeing',
  ROUTINES: 'autisense_routines',
  APPOINTMENTS: 'autisense_appointments'
};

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
const firedAppointmentReminderKeys = new Set();

// ============================================================================
// 1. SAFE LOCALSTORAGE HELPERS (ALL WRAPPED IN TRY / CATCH)
// ============================================================================

function getStorage(key, defaultValue = null) {
  let raw;
  try {
    raw = localStorage.getItem(key);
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
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error writing key "${key}":`, err);
    showStorageWarning();
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error removing key "${key}":`, err);
    showStorageWarning();
    return false;
  }
}

function hasStorageKey(key) {
  try {
    return localStorage.getItem(key) !== null;
  } catch (err) {
    console.warn(`[AutiSense Storage] Error checking key "${key}":`, err);
    showStorageWarning();
    return null;
  }
}

function clearAllAutiSenseData() {
  try {
    sessionStorage.removeItem('autisense_demo');
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith('autisense_')) localStorage.removeItem(key);
    }
    return true;
  } catch (err) {
    console.warn('[AutiSense Storage] Error clearing data:', err);
    showStorageWarning();
    return false;
  }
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
  return setStorage(STORAGE_KEYS.CHILDREN, childrenList);
}

function setActiveChild(childOrId) {
  if (typeof childOrId === 'string') {
    const match = getChildren().find(c => c.id === childOrId);
    return match && setStorage(STORAGE_KEYS.ACTIVE_CHILD, match.id) ? match : null;
  }
  if (childOrId && typeof childOrId === 'object' &&
      childOrId.id && setStorage(STORAGE_KEYS.ACTIVE_CHILD, childOrId.id)) return childOrId;
  return null;
}

function getActiveChild() {
  const children = getChildren();
  if (children.length === 0) {
    return {
      id: 'default_child',
      name: 'Friend',
      avatar: '🙂',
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
    const effectiveChildId = childId || (currentActive ? currentActive.id : 'unknown');
    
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

    const activities = getStorage(STORAGE_KEYS.ACTIVITY, []);
    const list = pruneActivityByDate(Array.isArray(activities) ? activities : []);
    list.unshift(activityItem);

    return setStorage(STORAGE_KEYS.ACTIVITY, list) ? activityItem : null;
  } catch (err) {
    console.warn('[AutiSense Activity] Error logging activity:', err);
    return null;
  }
}

function acknowledgeActivity(activityId, reply = null) {
  if (!activityId || (reply !== null && reply !== 'coming')) return false;
  const activities = getStorage(STORAGE_KEYS.ACTIVITY, []);
  if (!Array.isArray(activities)) return false;
  const index = activities.findIndex(item => item && item.id === activityId);
  if (index < 0) return false;
  const updated = activities.slice();
  updated[index] = {
    ...updated[index],
    ackAt: updated[index].ackAt || Date.now(),
    reply: reply === 'coming' ? 'coming' : (updated[index].reply || null)
  };
  return setStorage(STORAGE_KEYS.ACTIVITY, updated);
}

function getActivities(filterChildId = null) {
  const activities = getStorage(STORAGE_KEYS.ACTIVITY, []);
  if (!Array.isArray(activities)) return [];
  const recent = pruneActivityByDate(activities);
  if (recent.length !== activities.length) setStorage(STORAGE_KEYS.ACTIVITY, recent);
  if (!filterChildId) return recent;
  return recent.filter(a => a.childId === filterChildId);
}

function getChildMessages(childId = null) {
  const messages = getStorage(STORAGE_KEYS.MESSAGES, []);
  if (!Array.isArray(messages)) return [];
  return childId ? messages.filter(message => message && message.childId === childId) : messages;
}

function sendChildMessage(childId, text, emoji) {
  if (!childId || typeof text !== 'string' || !text.trim() ||
      text.trim().length > 60 || typeof emoji !== 'string') return false;
  const messages = getChildMessages();
  messages.unshift({
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    childId,
    text: text.trim(),
    emoji,
    createdAt: Date.now(),
    seenAt: null
  });
  return setStorage(STORAGE_KEYS.MESSAGES, messages);
}

function markChildMessageSeen(messageId, childId) {
  const messages = getChildMessages();
  const index = messages.findIndex(message =>
    message && message.id === messageId && message.childId === childId
  );
  if (index < 0 || messages[index].seenAt) return false;
  const updated = messages.slice();
  updated[index] = { ...updated[index], seenAt: Date.now() };
  return setStorage(STORAGE_KEYS.MESSAGES, updated);
}

function getRoutine(childId) {
  const routines = getStorage(STORAGE_KEYS.ROUTINES, {});
  return routines && Array.isArray(routines[childId]) ? routines[childId] : [];
}

function saveRoutine(childId, tasks) {
  const saved = getStorage(STORAGE_KEYS.ROUTINES, {});
  const routines = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  routines[childId] = tasks;
  return setStorage(STORAGE_KEYS.ROUTINES, routines);
}

function ensureDefaultRoutine(childId) {
  const routines = getStorage(STORAGE_KEYS.ROUTINES, {});
  if (routines && Array.isArray(routines[childId])) return true;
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
  children.forEach(child => ensureDefaultRoutine(child.id));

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

  if (existing === null) {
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

    if (!setStorage(STORAGE_KEYS.APPOINTMENTS, migrated)) return false;
  }

  delete wellbeing.appointments;
  return setStorage(STORAGE_KEYS.WELLBEING, wellbeing);
}

function seedDemoAppointmentsIfMissing() {
  if (getStorage(STORAGE_KEYS.APPOINTMENTS, null) !== null) return;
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
  setStorage(STORAGE_KEYS.APPOINTMENTS, appointments);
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

  const appointments = getStorage(STORAGE_KEYS.APPOINTMENTS, []);
  if (!Array.isArray(appointments)) return;
  const now = new Date();
  const isCaregiver = window.location.pathname.toLowerCase().includes('caregiver.html');
  const caregiverUnlocked = isCaregiver &&
    typeof isDashboardUnlocked !== 'undefined' &&
    isDashboardUnlocked;
  let changed = false;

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
      changed = true;
    } catch (error) {
      console.warn('[AutiSense Notifications] Could not show appointment reminder:', error);
    }
  });

  if (changed) setStorage(STORAGE_KEYS.APPOINTMENTS, appointments);
}

function startSharedAppointmentReminderChecks() {
  const page = window.location.pathname.toLowerCase();
  if (!page.includes('caregiver.html') && !page.includes('app.html')) return;
  checkAppointmentReminders();
  window.setInterval(checkAppointmentReminders, 60000);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === STORAGE_KEYS.APPOINTMENTS) checkAppointmentReminders();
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
    <span>Prototype demonstration: all data remains local in your browser.</span>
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
// If there is no account and no demo=1, redirect to index.html on protected pages.
// ============================================================================

function enforceAuthGuard() {
  const currentPath = window.location.pathname.toLowerCase();
  const isProtectedPage = currentPath.includes('select.html') ||
                          currentPath.includes('app.html') ||
                          currentPath.includes('caregiver.html');

  if (!isProtectedPage) return;

  let hasDemo = false;
  let hasAccount = false;
  try {
    hasDemo = checkIsDemo();
    hasAccount = !!localStorage.getItem('autisense_account');
  } catch (err) {
    console.warn('[AutiSense Guard] Browser storage is unavailable; treating the user as logged out.', err);
    window.location.replace('index.html?storage=blocked');
    return;
  }

  if (!hasAccount && !hasDemo) {
    console.warn('[AutiSense Guard] No autisense_account and no demo=1. Redirecting to index.html.');
    window.location.replace('index.html');
  }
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
  initSensoryTheme();
  requestPersistentStorage();
  if (new URLSearchParams(window.location.search).get('storage') === 'blocked') showStorageWarning();
  if (localStorageIsBlocked()) showStorageWarning();
  loadSoundSettings();
  migrateLegacyAppointments();
  preserveDemoFlagInNavigation();

  if (checkIsDemo()) {
    seedSampleDemoDataIfMissing();
    seedDemoAppointmentsIfMissing();
    renderDemoRibbonIfActive();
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
