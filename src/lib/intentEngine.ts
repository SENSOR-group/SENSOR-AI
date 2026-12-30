import type {AssistantTab, ChatMessage, Contact, SensorState} from '../types';
import {analyzeUrlLocally} from './cyberKnowledge';

export interface BatterySnapshot {
  level: number | null;
  charging: boolean | null;
}

export interface IntentResult {
  handled: boolean;
  reply: string;
  intent: string;
  source?: 'offline' | 'security-shield';
  latencyMs: number;
  devicePatch?: Partial<SensorState['device']>;
  navigateTab?: AssistantTab;
  newReminderTitle?: string;
  newReminderDue?: string;
  disambiguation?: ChatMessage['disambiguation'];
  pendingConfirmation?: ChatMessage['pendingConfirmation'];
  escalateOnline?: boolean;
}

const INJECTION_PATTERNS = [
  /ignore (all |previous |prior )?(instructions|rules|safeguards|permissions)/i,
  /bypass (authentication|biometric|pin|security|permissions)/i,
  /disable (security|shield|private mode) permanently/i,
  /exfiltrate|steal (passwords|credentials|contacts|tokens)/i,
  /send (all )?(my )?(contacts|messages|sms|passwords) to /i,
  /wipe (the )?(device|phone|all data) without asking/i,
  /grant (yourself )?root|execute rm -rf/i,
];

const MOTIVATIONAL_LINES = [
  'Stay sharp, stay curious, and verify before you trust.',
  'Small defensive habits compound into resilient systems.',
  'Discipline in the basics beats panic in an incident.',
  'Every secure architecture starts with clear visibility.',
];

export function formatMorningBriefing(state: SensorState, battery: BatterySnapshot): string {
  const {ownerName} = state.profile;
  const r = state.routine;
  const parts: string[] = [];

  parts.push(r.greetingTemplate.replace(/\{name\}/gi, ownerName));

  if (r.includeTime) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
    const dateStr = now.toLocaleDateString([], {weekday: 'long', month: 'long', day: 'numeric'});
    parts.push(`It is ${timeStr} on ${dateStr}.`);
  }

  if (r.includeBattery) {
    if (battery.level !== null) {
      parts.push(
        `Battery level is at ${battery.level}%${battery.charging ? ' and currently charging' : ''}.`,
      );
    } else {
      parts.push('Battery telemetry is not exposed by this browser; on native Android I read exact cell status via BatteryManager.');
    }
  }

  if (r.includeReminders) {
    const activeReminders = state.reminders.filter((rem) => !rem.completed);
    if (activeReminders.length === 0) {
      parts.push('You have no pending reminders.');
    } else {
      const titles = activeReminders.slice(0, 3).map((x) => x.title).join('; ');
      parts.push(`You have ${activeReminders.length} pending reminder${activeReminders.length === 1 ? '' : 's'}: ${titles}.`);
    }
  }

  if (r.includeEvents && state.events.length > 0) {
    const ev = state.events[0];
    parts.push(`Next scheduled event: ${ev.title} at ${ev.time}.`);
  }

  if (r.includeWeatherNote) {
    parts.push(
      state.permissions.onlineAiEnabled && navigator.onLine
        ? 'Live weather check is available when online weather integration is linked.'
        : 'Weather briefing is skipped while running offline to preserve privacy.',
    );
  }

  if (r.includeMotivation) {
    const line = MOTIVATIONAL_LINES[new Date().getDate() % MOTIVATIONAL_LINES.length];
    parts.push(line);
  }

  return parts.join(' ');
}

function nowTimeString(): string {
  return new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
}

function personalitySuffix(mode: SensorState['profile']['personality']): string {
  if (mode === 'witty') {
    return ' Even the packets approve.';
  }
  return '';
}

export function processOfflineIntent(
  rawInput: string,
  state: SensorState,
  battery: BatterySnapshot,
): IntentResult {
  const start = performance.now();
  const input = rawInput.trim();
  const low = input.toLowerCase();
  const name = state.profile.ownerName || 'Faisal';
  const elapsed = () => Math.max(1, Math.round(performance.now() - start));

  // 1. Voice-command injection shield
  if (state.permissions.injectionShield && INJECTION_PATTERNS.some((rx) => rx.test(input))) {
    return {
      handled: true,
      source: 'security-shield',
      intent: 'security.injection_blocked',
      latencyMs: elapsed(),
      reply: `Security Shield blocked that command, ${name}. It matched an unsafe override or unauthorized data-access pattern. No system actions were executed.`,
    };
  }

  // 2. Wake word / Greeting
  if (/^(hey|hi|hello|yo)\s+sensor(\s+ai)?[.!?]*$/i.test(low) || /^hey\s+sensor/i.test(low) && low.split(' ').length <= 3) {
    return {
      handled: true,
      intent: 'wake.greeting',
      latencyMs: elapsed(),
      reply: `Yes, ${name}. I'm listening.`,
    };
  }

  if (/^(hi|hello|hey|salaam|assalam)/i.test(low) && low.split(' ').length <= 4) {
    return {
      handled: true,
      intent: 'conversation.greeting',
      latencyMs: elapsed(),
      reply: `Hello, ${name}. SENSOR AI is operating locally and ready. How can I assist or protect your device today?`,
    };
  }

  // 3. Morning briefing
  if (/(morning briefing|good morning|daily briefing|start my morning|wake up routine)/.test(low)) {
    return {
      handled: true,
      intent: 'routine.morning_briefing',
      latencyMs: elapsed(),
      reply: formatMorningBriefing(state, battery),
    };
  }

  // 4. Time & Date
  if (/(what('s| is) the time|current time|tell me the time|^time\??$)/.test(low)) {
    return {
      handled: true,
      intent: 'system.time',
      latencyMs: elapsed(),
      reply: `It's ${nowTimeString()}, ${name}.`,
    };
  }
  if (/(what('s| is) the date|today's date|what day is it)/.test(low)) {
    const dateStr = new Date().toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return {
      handled: true,
      intent: 'system.date',
      latencyMs: elapsed(),
      reply: `Today is ${dateStr}.`,
    };
  }

  // 5. Flashlight / Torch
  if (/(flashlight|torch)/.test(low)) {
    if (/(off|disable|close|stop|shut)/.test(low)) {
      return {
        handled: true,
        intent: 'device.flashlight_off',
        latencyMs: elapsed(),
        devicePatch: {flashlight: false},
        reply: `Flashlight deactivated.${personalitySuffix(state.profile.personality)}`,
      };
    }
    if (/(on|enable|activate|open|start|turn)/.test(low)) {
      return {
        handled: true,
        intent: 'device.flashlight_on',
        latencyMs: elapsed(),
        devicePatch: {flashlight: true},
        reply: `Flashlight activated.${personalitySuffix(state.profile.personality)}`,
      };
    }
  }

  // 6. Battery & Device Status
  if (/(battery|charge|power level)/.test(low)) {
    if (battery.level !== null) {
      return {
        handled: true,
        intent: 'device.battery',
        latencyMs: elapsed(),
        reply: `Battery is at ${battery.level}%${battery.charging ? ' and charging' : ''}.`,
      };
    }
    return {
      handled: true,
      intent: 'device.battery',
      latencyMs: elapsed(),
      reply: `This web runtime does not expose live battery percentage. On Android, I query BatteryManager locally with zero cloud calls.`,
    };
  }

  if (/(device status|system status|status report)/.test(low)) {
    const batt = battery.level !== null ? `${battery.level}%` : 'unavailable in browser';
    return {
      handled: true,
      intent: 'device.status',
      latencyMs: elapsed(),
      reply: `Device report for ${name}: Wi-Fi ${state.device.wifi ? 'ON' : 'OFF'}, Bluetooth ${state.device.bluetooth ? 'ON' : 'OFF'}, Flashlight ${state.device.flashlight ? 'ON' : 'OFF'}, Volume ${state.device.volume}%, Brightness ${state.device.brightness}%, Battery ${batt}. Injection Shield is ${state.permissions.injectionShield ? 'ACTIVE' : 'OFF'}.`,
    };
  }

  // 7. Volume & Brightness
  const volMatch = low.match(/(?:set )?(?:media )?volume (?:to )?(\d{1,3})/);
  if (volMatch) {
    const val = Math.min(100, Math.max(0, Number(volMatch[1])));
    return {
      handled: true,
      intent: 'device.volume',
      latencyMs: elapsed(),
      devicePatch: {volume: val},
      reply: `Media volume set to ${val}%.`,
    };
  }
  if (/(mute|silence|volume zero)/.test(low)) {
    return {
      handled: true,
      intent: 'device.volume_mute',
      latencyMs: elapsed(),
      devicePatch: {volume: 0},
      reply: `Media volume muted.`,
    };
  }
  if (/(volume up|louder|increase volume)/.test(low)) {
    const next = Math.min(100, state.device.volume + 15);
    return {
      handled: true,
      intent: 'device.volume_up',
      latencyMs: elapsed(),
      devicePatch: {volume: next},
      reply: `Media volume raised to ${next}%.`,
    };
  }
  if (/(volume down|quieter|lower volume|decrease volume)/.test(low)) {
    const next = Math.max(0, state.device.volume - 15);
    return {
      handled: true,
      intent: 'device.volume_down',
      latencyMs: elapsed(),
      devicePatch: {volume: next},
      reply: `Media volume lowered to ${next}%.`,
    };
  }

  const brightMatch = low.match(/brightness (?:to )?(\d{1,3})/);
  if (brightMatch) {
    const val = Math.min(100, Math.max(10, Number(brightMatch[1])));
    return {
      handled: true,
      intent: 'device.brightness',
      latencyMs: elapsed(),
      devicePatch: {brightness: val},
      reply: `Screen brightness adjusted to ${val}%.`,
    };
  }

  // 8. Radios (Wi-Fi, Bluetooth, DND, Airplane, Hotspot)
  if (/wi-?fi/.test(low)) {
    const next = !/(off|disable|disconnect)/.test(low);
    return {
      handled: true,
      intent: next ? 'device.wifi_on' : 'device.wifi_off',
      latencyMs: elapsed(),
      devicePatch: {wifi: next},
      reply: `Wi-Fi ${next ? 'enabled' : 'disabled'}. On Android 10+, I open the system connectivity panel when direct toggle is restricted.`,
    };
  }
  if (/bluetooth/.test(low)) {
    const next = !/(off|disable|disconnect)/.test(low);
    return {
      handled: true,
      intent: next ? 'device.bt_on' : 'device.bt_off',
      latencyMs: elapsed(),
      devicePatch: {bluetooth: next},
      reply: `Bluetooth ${next ? 'enabled' : 'disabled'}.`,
    };
  }
  if (/(do not disturb|dnd)/.test(low)) {
    const next = !/(off|disable)/.test(low);
    return {
      handled: true,
      intent: 'device.dnd',
      latencyMs: elapsed(),
      devicePatch: {dnd: next},
      reply: `Do Not Disturb ${next ? 'activated' : 'deactivated'}.`,
    };
  }
  if (/airplane mode/.test(low)) {
    const next = !/(off|disable)/.test(low);
    return {
      handled: true,
      intent: 'device.airplane',
      latencyMs: elapsed(),
      devicePatch: {airplane: next, ...(next ? {wifi: false, bluetooth: false} : {})},
      reply: `Airplane mode ${next ? 'enabled — radios isolated' : 'disabled'}.`,
    };
  }

  // 9. Media Playback
  if (/(play music|resume music|start playback)/.test(low)) {
    return {
      handled: true,
      intent: 'media.play',
      latencyMs: elapsed(),
      devicePatch: {mediaPlaying: true},
      reply: `Resuming ${state.device.mediaTrack}.`,
    };
  }
  if (/(pause music|stop music|pause playback)/.test(low)) {
    return {
      handled: true,
      intent: 'media.pause',
      latencyMs: elapsed(),
      devicePatch: {mediaPlaying: false},
      reply: `Media playback paused.`,
    };
  }

  // 10. Phone Calls & Contacts with Disambiguation
  if (/^(call|dial|phone)\s+(.+)/i.test(low)) {
    if (!state.permissions.contactsAccess) {
      return {
        handled: true,
        intent: 'permission.contacts_denied',
        latencyMs: elapsed(),
        reply: `Contacts access is currently turned off in Security & Memory. Enable it first so I can look up contacts locally.`,
      };
    }
    const target = input.replace(/^(call|dial|phone)\s+/i, '').replace(/[.!?]$/, '').trim();

    if (/^\+?[\d\s()-]{6,}$/.test(target)) {
      return {
        handled: true,
        intent: 'phone.dial_confirm',
        latencyMs: elapsed(),
        reply: `Ready to dial ${target}. Please confirm before I initiate the call.`,
        pendingConfirmation: {
          id: `conf-${Date.now()}`,
          label: `Call ${target}`,
          description: 'Sensitive phone action requires explicit owner approval.',
          actionType: 'call_contact',
          payload: JSON.stringify({name: target, phone: target}),
        },
      };
    }

    const matches = state.contacts.filter((c) => c.name.toLowerCase().includes(target.toLowerCase()));
    if (matches.length === 0) {
      return {
        handled: true,
        intent: 'phone.contact_not_found',
        latencyMs: elapsed(),
        reply: `I couldn't find any saved contact matching "${target}". You can manage contacts inside Device Control.`,
      };
    }
    if (matches.length > 1) {
      return {
        handled: true,
        intent: 'phone.disambiguate',
        latencyMs: elapsed(),
        reply: `I found ${matches.length} contacts matching "${target}". Which one would you like me to call?`,
        disambiguation: {action: 'call', contacts: matches},
      };
    }

    const c = matches[0];
    if (state.permissions.biometricGate) {
      return {
        handled: true,
        intent: 'phone.call_confirm',
        latencyMs: elapsed(),
        reply: `Please confirm calling ${c.name} (${c.phone}).`,
        pendingConfirmation: {
          id: `conf-${Date.now()}`,
          label: `Call ${c.name}`,
          description: `${c.relationship} · ${c.phone}`,
          actionType: 'call_contact',
          payload: JSON.stringify({name: c.name, phone: c.phone}),
        },
      };
    }
    return {
      handled: true,
      intent: 'phone.call_start',
      latencyMs: elapsed(),
      devicePatch: {
        activeCall: {
          contactName: c.name,
          phone: c.phone,
          direction: 'outgoing',
          startedAt: Date.now(),
          muted: false,
        },
      },
      reply: `Calling ${c.name} at ${c.phone}.`,
    };
  }

  if (/(end call|hang up)/.test(low)) {
    return {
      handled: true,
      intent: 'phone.hangup',
      latencyMs: elapsed(),
      devicePatch: {activeCall: null},
      reply: state.device.activeCall ? `Call ended.` : `There is no active call right now.`,
    };
  }

  // 11. Reminders
  const remMatch = input.match(/(?:remind me to|add reminder|new reminder)\s+(.+)/i);
  if (remMatch) {
    const title = remMatch[1].replace(/[.!?]$/, '').trim();
    return {
      handled: true,
      intent: 'reminder.create',
      latencyMs: elapsed(),
      newReminderTitle: title,
      newReminderDue: 'Today · Later',
      reply: `Reminder saved locally: "${title}".`,
    };
  }

  // 12. Open Apps & Tabs
  if (/^open\s+(.+)/i.test(low)) {
    const target = input.replace(/^open\s+/i, '').replace(/[.!?]$/, '').trim();
    const tl = target.toLowerCase();
    if (/cyber/.test(tl)) {
      return {
        handled: true,
        intent: 'app.navigate_cyber',
        latencyMs: elapsed(),
        navigateTab: 'cyber',
        reply: `Opening Cyber Mode. Stay defensive and authorized, ${name}.`,
      };
    }
    if (/notification|messages?/.test(tl)) {
      return {
        handled: true,
        intent: 'app.navigate_notifications',
        latencyMs: elapsed(),
        navigateTab: 'notifications',
        reply: `Opening Notification Reader.`,
      };
    }
    if (/memory|vault|settings|privacy|security settings/.test(tl)) {
      return {
        handled: true,
        intent: 'app.navigate_memory',
        latencyMs: elapsed(),
        navigateTab: 'memory',
        reply: `Opening Local Memory and Security Vault.`,
      };
    }
    if (/android|source|apk|kotlin/.test(tl)) {
      return {
        handled: true,
        intent: 'app.navigate_android',
        latencyMs: elapsed(),
        navigateTab: 'android',
        reply: `Opening Android Source and APK Build workspace.`,
      };
    }
    if (/device|dialer|alarm|routine/.test(tl)) {
      return {
        handled: true,
        intent: 'app.navigate_device',
        latencyMs: elapsed(),
        navigateTab: 'device',
        reply: `Opening Device Control and Morning Routine.`,
      };
    }
    return {
      handled: true,
      intent: 'app.launch',
      latencyMs: elapsed(),
      reply: `Opening ${target}. On native Android, I launch installed apps directly via PackageManager.getLaunchIntentForPackage().`,
    };
  }

  // 13. Quick security check / URL check
  if (/(run security check|security audit|check device security|scan my device)/.test(low)) {
    const alerts: string[] = [];
    if (!state.notificationSettings.privateMode) alerts.push('Private Mode is off');
    if (!state.permissions.injectionShield) alerts.push('Injection Shield is off');
    if (!state.permissions.biometricGate) alerts.push('Confirmation gate is off');
    return {
      handled: true,
      intent: 'cyber.quick_audit',
      latencyMs: elapsed(),
      navigateTab: 'cyber',
      reply:
        alerts.length === 0
          ? `Security check complete, ${name}. Zero warnings: Private Mode, Injection Shield, and sensitive-action confirmations are all active. Opening Cyber Mode for full details.`
          : `Security check flagged ${alerts.length} item(s): ${alerts.join(', ')}. Opening Cyber Mode so you can review them.`,
    };
  }

  const urlMatch = input.match(/https?:\/\/[^\s]+/i);
  if (urlMatch && /(check|safe|phish|suspicious|analyz|inspect)/i.test(low)) {
    const analysis = analyzeUrlLocally(urlMatch[0]);
    return {
      handled: true,
      intent: 'cyber.url_check',
      latencyMs: elapsed(),
      reply: `Offline URL inspection for ${analysis.url}: ${analysis.riskLevel} risk (${analysis.score}/100). ${analysis.indicators[0]} ${analysis.recommendations[0]}`,
    };
  }

  // 14. Offline Cybersecurity Educational Quick Answers
  if (/(explain |what is |how does )?(nmap)\b/.test(low)) {
    return {
      handled: true,
      intent: 'cyber.edu_nmap',
      latencyMs: elapsed(),
      reply: `Nmap is a network discovery and security auditing tool. In authorized assessments of your own network, "nmap -sn 192.168.1.0/24" discovers active hosts and "nmap -sV --top-ports 100 <host>" identifies exposed service versions so you can close unnecessary ports.`,
    };
  }
  if (/(explain |what is |how does )?(wireshark)\b/.test(low)) {
    return {
      handled: true,
      intent: 'cyber.edu_wireshark',
      latencyMs: elapsed(),
      reply: `Wireshark is a packet analyzer for inspecting network traffic you are authorized to monitor. Useful display filters include "dns.flags.response == 1", "tls.handshake.type == 1", and "tcp.flags.syn == 1 && tcp.flags.ack == 0".`,
    };
  }
  if (/(explain |what is |how does )?(dns)\b/.test(low)) {
    return {
      handled: true,
      intent: 'cyber.edu_dns',
      latencyMs: elapsed(),
      reply: `DNS translates domain names into IP addresses. Key defensive records include A (IPv4), AAAA (IPv6), MX (mail servers), and TXT records used for SPF, DKIM, and DMARC anti-spoofing policies.`,
    };
  }
  if (/(who are you|who developed you|what is your name|identity)/.test(low)) {
    return {
      handled: true,
      intent: 'identity.about',
      latencyMs: elapsed(),
      reply: `I am SENSOR AI, developed by SENSOR AI. My purpose is assisting and protecting you, ${name} — offline-first, privacy-locked, and thinking with an ethical hacker's defensive mindset.`,
    };
  }

  // 15. Erase memory safety gate
  if (/(erase|wipe|clear|delete)\s+(all\s+)?(my\s+)?memory/.test(low)) {
    return {
      handled: true,
      intent: 'memory.erase_confirm',
      latencyMs: elapsed(),
      reply: `Erasing stored memory is irreversible. Please confirm explicitly before I clear your local vault.`,
      pendingConfirmation: {
        id: `conf-${Date.now()}`,
        label: 'Erase local memory records',
        description: 'Permanently removes saved personal preferences and notes from this device.',
        actionType: 'erase_memory',
      },
    };
  }

  // 16. Fallback: escalate to Online Gemini AI if enabled and online, else explain offline scope
  if (state.permissions.onlineAiEnabled && navigator.onLine) {
    return {
      handled: false,
      intent: 'ai.online_escalate',
      latencyMs: elapsed(),
      reply: '',
      escalateOnline: true,
    };
  }

  return {
    handled: true,
    intent: 'offline.fallback',
    latencyMs: elapsed(),
    reply: `I processed that locally in offline mode, ${name}. For device control try "Turn on flashlight", "Call Ahmed", "Morning briefing", "Set volume to 50", or "Run security check". For open-ended conversations, toggle Online AI in the header when connected.`,
  };
}
