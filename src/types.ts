export type AssistantTab =
  | 'assistant'
  | 'device'
  | 'notifications'
  | 'cyber'
  | 'memory'
  | 'android'
  | 'download';

export type AssistantPhase = 'idle' | 'listening' | 'thinking' | 'speaking';

export type PersonalityMode = 'balanced' | 'analytical' | 'witty';

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  favorite?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  source: 'offline' | 'online' | 'security-shield' | 'system';
  latencyMs?: number;
  intent?: string;
  disambiguation?: {
    action: 'call';
    contacts: Contact[];
  };
  pendingConfirmation?: {
    id: string;
    label: string;
    description: string;
    actionType: 'call_contact' | 'erase_memory' | 'toggle_online';
    payload?: string;
    resolved?: 'confirmed' | 'cancelled';
  };
}

export interface DeviceState {
  flashlight: boolean;
  brightness: number; // 10..100
  volume: number; // 0..100
  wifi: boolean;
  bluetooth: boolean;
  hotspot: boolean;
  airplane: boolean;
  dnd: boolean;
  location: boolean;
  mediaPlaying: boolean;
  mediaTrack: string;
  mediaArtist: string;
  activeCall: {
    contactName: string;
    phone: string;
    direction: 'outgoing' | 'incoming';
    startedAt: number;
    muted: boolean;
  } | null;
}

export interface AlarmItem {
  id: string;
  time: string; // HH:MM
  label: string;
  enabled: boolean;
  days: string[];
  triggerBriefing: boolean;
}

export interface ReminderItem {
  id: string;
  title: string;
  dueTime: string;
  completed: boolean;
  category: 'personal' | 'security' | 'work';
}

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  location: string;
}

export interface MorningRoutineConfig {
  enabled: boolean;
  greetingTemplate: string;
  includeTime: boolean;
  includeBattery: boolean;
  includeReminders: boolean;
  includeEvents: boolean;
  includeMotivation: boolean;
  includeWeatherNote: boolean;
}

export type NotificationApp = 'SMS' | 'WhatsApp' | 'Telegram' | 'Signal' | 'Email';

export interface NotificationItem {
  id: string;
  app: NotificationApp;
  sender: string;
  message: string;
  timestamp: string;
  read: boolean;
  sensitive: boolean;
  replyDraft?: string;
  replied?: boolean;
}

export interface NotificationSettings {
  enabled: boolean; // OFF by default for privacy
  privateMode: boolean; // masks sensitive content from speech
  autoAnnounce: boolean;
  allowedApps: Record<NotificationApp, boolean>;
}

export interface MemoryItem {
  id: string;
  category: 'identity' | 'preference' | 'app' | 'contact' | 'routine' | 'note';
  key: string;
  value: string;
  updatedAt: string;
}

export interface PermissionSettings {
  microphone: boolean;
  wakeWord: boolean;
  contactsAccess: boolean;
  biometricGate: boolean;
  injectionShield: boolean;
  onlineAiEnabled: boolean;
  autoSpeak: boolean;
  voiceRate: number;
  voicePitch: number;
  lowMemoryMode: boolean;
  localLockEnabled: boolean;
  localLockPinHash: string;
}

export interface ProfileSettings {
  ownerName: string;
  personality: PersonalityMode;
  favoriteApps: string[];
  defaultGreeting: string;
}

export interface TerminalEntry {
  id: string;
  type: 'command' | 'output' | 'warning' | 'success';
  text: string;
  timestamp: string;
}

export interface CyberReferenceDoc {
  id: string;
  category: 'Networking' | 'Linux' | 'Tools' | 'Defense' | 'Incident Response';
  title: string;
  summary: string;
  commands?: Array<{cmd: string; desc: string}>;
  points: string[];
}

export interface AndroidSourceFile {
  path: string;
  title: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown';
  category: 'UI & App' | 'Voice & AI' | 'System & Services' | 'Cyber & Data' | 'Build & Docs';
  description: string;
  content: string;
}

export interface SensorState {
  profile: ProfileSettings;
  permissions: PermissionSettings;
  device: DeviceState;
  contacts: Contact[];
  alarms: AlarmItem[];
  reminders: ReminderItem[];
  events: CalendarEvent[];
  routine: MorningRoutineConfig;
  notifications: NotificationItem[];
  notificationSettings: NotificationSettings;
  memories: MemoryItem[];
  messages: ChatMessage[];
}
