import type {SensorState} from '../types';

export const STORAGE_KEY = 'sensor_ai_local_vault_v1';

export function getDefaultState(): SensorState {
  const now = new Date();
  const timeFmt = (offsetMin: number) => {
    const d = new Date(now.getTime() + offsetMin * 60000);
    return d.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  };

  return {
    profile: {
      ownerName: 'Faisal',
      personality: 'balanced',
      favoriteApps: ['WhatsApp', 'Telegram', 'Termux', 'Settings', 'Camera', 'YouTube'],
      defaultGreeting:
        'Good morning, {name}. Welcome back. This is SENSOR AI. Your device is fully operational. I hope you had a wonderful night.',
    },
    permissions: {
      microphone: true,
      wakeWord: false,
      contactsAccess: true,
      biometricGate: true,
      injectionShield: true,
      onlineAiEnabled: false, // Offline-first by default
      autoSpeak: true,
      voiceRate: 1.0,
      voicePitch: 0.96,
      lowMemoryMode: true,
      localLockEnabled: false,
      localLockPinHash: '',
    },
    device: {
      flashlight: false,
      brightness: 72,
      volume: 65,
      wifi: true,
      bluetooth: true,
      hotspot: false,
      airplane: false,
      dnd: false,
      location: true,
      mediaPlaying: false,
      mediaTrack: 'Midnight Signal',
      mediaArtist: 'Offline Focus Loop',
      activeCall: null,
    },
    contacts: [
      {id: 'c1', name: 'Ahmed Khan', phone: '+1 (555) 204-8812', relationship: 'Brother', favorite: true},
      {id: 'c2', name: 'Ahmed Raza', phone: '+1 (555) 391-4409', relationship: 'Security Colleague', favorite: true},
      {id: 'c3', name: 'Sara Malik', phone: '+1 (555) 612-7734', relationship: 'Project Lead', favorite: true},
      {id: 'c4', name: 'Omar Farooq', phone: '+1 (555) 845-1903', relationship: 'Friend'},
      {id: 'c5', name: 'Dr. Zainab Ali', phone: '+1 (555) 472-5591', relationship: 'Mentor'},
    ],
    alarms: [
      {
        id: 'a1',
        time: '06:30',
        label: 'Morning Briefing & Wake-Up',
        enabled: true,
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        triggerBriefing: true,
      },
      {
        id: 'a2',
        time: '22:00',
        label: 'Night Device Security Review',
        enabled: true,
        days: ['Daily'],
        triggerBriefing: false,
      },
    ],
    reminders: [
      {
        id: 'r1',
        title: 'Rotate home router WPA3 passphrase',
        dueTime: 'Today · 7:00 PM',
        completed: false,
        category: 'security',
      },
      {
        id: 'r2',
        title: 'Review authorized lab Nmap scan notes',
        dueTime: 'Today · 4:30 PM',
        completed: false,
        category: 'work',
      },
      {
        id: 'r3',
        title: 'Back up encrypted SENSOR AI memory JSON',
        dueTime: 'Tomorrow · 9:00 AM',
        completed: false,
        category: 'personal',
      },
    ],
    events: [
      {id: 'e1', title: 'Network Defense Study Block', time: '10:00 AM', location: 'Home Lab'},
      {id: 'e2', title: 'Sync with Ahmed Raza', time: '2:15 PM', location: 'Encrypted Call'},
    ],
    routine: {
      enabled: true,
      greetingTemplate:
        'Good morning, {name}. Welcome back. This is SENSOR AI. Your device is fully operational. I hope you had a wonderful night.',
      includeTime: true,
      includeBattery: true,
      includeReminders: true,
      includeEvents: true,
      includeMotivation: true,
      includeWeatherNote: true,
    },
    notifications: [
      {
        id: 'n1',
        app: 'WhatsApp',
        sender: 'Ahmed Khan',
        message: 'Are we still on for evening tea around 7?',
        timestamp: timeFmt(-12),
        read: false,
        sensitive: false,
      },
      {
        id: 'n2',
        app: 'SMS',
        sender: 'Bank Alert',
        message: 'One-time verification code 482910. Do not share this code with anyone.',
        timestamp: timeFmt(-24),
        read: false,
        sensitive: true,
      },
      {
        id: 'n3',
        app: 'Telegram',
        sender: 'Ahmed Raza',
        message: 'Uploaded the sanitized firewall log sample for your defensive review.',
        timestamp: timeFmt(-41),
        read: false,
        sensitive: false,
      },
      {
        id: 'n4',
        app: 'Email',
        sender: 'Sara Malik',
        message: 'Security audit checklist looks solid. Let us walk through section 3 tomorrow.',
        timestamp: timeFmt(-90),
        read: true,
        sensitive: false,
      },
    ],
    notificationSettings: {
      enabled: false, // Privacy rule: OFF by default
      privateMode: true,
      autoAnnounce: false,
      allowedApps: {
        SMS: true,
        WhatsApp: true,
        Telegram: true,
        Signal: true,
        Email: false,
      },
    },
    memories: [
      {
        id: 'm1',
        category: 'identity',
        key: 'Preferred name',
        value: 'Faisal',
        updatedAt: 'Today',
      },
      {
        id: 'm2',
        category: 'preference',
        key: 'Assistant mode',
        value: 'Offline-first with defensive ethical-hacker mindset',
        updatedAt: 'Today',
      },
      {
        id: 'm3',
        category: 'app',
        key: 'Primary apps',
        value: 'WhatsApp, Telegram, Termux, Settings',
        updatedAt: 'Today',
      },
      {
        id: 'm4',
        category: 'contact',
        key: 'Frequent contacts',
        value: 'Ahmed Khan, Ahmed Raza, Sara Malik',
        updatedAt: 'Today',
      },
      {
        id: 'm5',
        category: 'routine',
        key: 'Morning wake-up',
        value: '06:30 AM briefing with battery, time, and security reminders',
        updatedAt: 'Today',
      },
    ],
    messages: [
      {
        id: 'welcome-1',
        role: 'assistant',
        text: "Welcome back, Faisal. This is SENSOR AI running locally on your device. I'm ready for offline commands, morning briefings, or defensive cybersecurity analysis. Say \"Hey Sensor\" or tap the microphone whenever you need me.",
        timestamp: timeFmt(0),
        source: 'offline',
        latencyMs: 2,
        intent: 'system.ready',
      },
    ],
  };
}

export function loadState(): SensorState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<SensorState>;
    const defaults = getDefaultState();
    return {
      profile: {...defaults.profile, ...parsed.profile},
      permissions: {...defaults.permissions, ...parsed.permissions},
      device: {...defaults.device, ...parsed.device, activeCall: null},
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : defaults.contacts,
      alarms: Array.isArray(parsed.alarms) ? parsed.alarms : defaults.alarms,
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : defaults.reminders,
      events: Array.isArray(parsed.events) ? parsed.events : defaults.events,
      routine: {...defaults.routine, ...parsed.routine},
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : defaults.notifications,
      notificationSettings: {
        ...defaults.notificationSettings,
        ...parsed.notificationSettings,
        allowedApps: {
          ...defaults.notificationSettings.allowedApps,
          ...(parsed.notificationSettings?.allowedApps || {}),
        },
      },
      memories: Array.isArray(parsed.memories) ? parsed.memories : defaults.memories,
      messages: Array.isArray(parsed.messages) && parsed.messages.length > 0 ? parsed.messages : defaults.messages,
    };
  } catch {
    return getDefaultState();
  }
}

export function saveState(state: SensorState): void {
  try {
    const toStore = {
      ...state,
      device: {...state.device, activeCall: null},
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback non-cryptographic checksum for environments without subtle crypto
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export async function encryptVaultExport(jsonText: string, passphrase: string): Promise<string> {
  if (!crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser.');
  }
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const key = await crypto.subtle.deriveKey(
    {name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256'},
    keyMaterial,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt'],
  );
  const cipher = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, enc.encode(jsonText));

  const toB64 = (buf: ArrayBuffer | Uint8Array) => {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let str = '';
    bytes.forEach((b) => {
      str += String.fromCharCode(b);
    });
    return btoa(str);
  };

  return JSON.stringify(
    {
      format: 'SENSOR_AI_AES256_GCM',
      kdf: 'PBKDF2-SHA256-120000',
      salt: toB64(salt),
      iv: toB64(iv),
      ciphertext: toB64(cipher),
    },
    null,
    2,
  );
}
