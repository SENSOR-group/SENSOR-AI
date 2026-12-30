import {useState, useEffect, useRef, useCallback} from 'react';
import {
  Mic,
  Smartphone,
  Bell,
  Terminal,
  Database,
  Code2,
  Wifi,
  WifiOff,
  Sun,
  Download,
} from 'lucide-react';
import type {
  AlarmItem,
  AssistantPhase,
  AssistantTab,
  ChatMessage,
  Contact,
  MemoryItem,
  NotificationApp,
  NotificationItem,
  ReminderItem,
  SensorState,
} from './types';
import {loadState, saveState} from './lib/storage';
import {
  formatMorningBriefing,
  processOfflineIntent,
  type BatterySnapshot,
} from './lib/intentEngine';
import {
  getSpeechRecognitionCtor,
  playChime,
  speakText,
  stopSpeech,
  type SpeechRecognitionLike,
} from './lib/voice';
import {SensorLogo} from './components/SensorLogo';
import {AssistantView} from './components/AssistantView';
import {DeviceRoutineView} from './components/DeviceRoutineView';
import {NotificationsView} from './components/NotificationsView';
import {CyberModeView} from './components/CyberModeView';
import {MemoryVaultView} from './components/MemoryVaultView';
import {AndroidSourceView} from './components/AndroidSourceView';
import {DownloadWebsiteView} from './components/DownloadWebsiteView';
import {PWAInstallButton} from './components/PWAInstallButton';

const NAV_ITEMS: Array<{id: AssistantTab; label: string; shortLabel: string; icon: typeof Mic}> = [
  {id: 'assistant', label: 'Assistant', shortLabel: 'Assistant', icon: Mic},
  {id: 'device', label: 'Device & Routine', shortLabel: 'Device', icon: Smartphone},
  {id: 'notifications', label: 'Notifications', shortLabel: 'Alerts', icon: Bell},
  {id: 'cyber', label: 'Cyber Mode', shortLabel: 'Cyber', icon: Terminal},
  {id: 'memory', label: 'Memory & Security', shortLabel: 'Vault', icon: Database},
  {id: 'android', label: 'Android Source', shortLabel: 'Code', icon: Code2},
  {id: 'download', label: 'Download App', shortLabel: 'Install', icon: Download},
];

function nowTimeStr(): string {
  return new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
}

export default function App() {
  const [state, setState] = useState<SensorState>(() => loadState());
  const [activeTab, setActiveTab] = useState<AssistantTab>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/download')
      ? 'download'
      : 'assistant',
  );
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{release: () => Promise<void>} | null>(null);
  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [phase, setPhase] = useState<AssistantPhase>('idle');
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [isBrowserOnline, setIsBrowserOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [serverAiReady, setServerAiReady] = useState(false);
  const [battery, setBattery] = useState<BatterySnapshot>({level: null, charging: null});

  const stateRef = useRef(state);
  const batteryRef = useRef(battery);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const analyserRafRef = useRef<number>(0);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    stateRef.current = state;
    saveState(state);
  }, [state]);

  useEffect(() => {
    batteryRef.current = battery;
  }, [battery]);

  // Network connectivity listener
  useEffect(() => {
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const toggleWakeLock = useCallback(async () => {
    const nav = navigator as unknown as {
      wakeLock?: {request: (type: 'screen') => Promise<{release: () => Promise<void>; addEventListener: (e: string, cb: () => void) => void}>};
    };
    if (!nav.wakeLock) return;
    try {
      if (wakeLockActive && wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        setWakeLockActive(false);
      } else {
        const sentinel = await nav.wakeLock.request('screen');
        sentinel.addEventListener('release', () => {
          setWakeLockActive(false);
          wakeLockRef.current = null;
        });
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
      }
    } catch {
      setWakeLockActive(false);
    }
  }, [wakeLockActive]);

  useEffect(() => {
    return () => {
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  // Optional backend health check for server-side Gemini availability
  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.onlineAiConfigured === 'boolean') {
          setServerAiReady(data.onlineAiConfigured);
        }
      })
      .catch(() => {
        setServerAiReady(false);
      });
  }, []);

  // Real Battery Status API (where supported, e.g. Chrome/Android)
  useEffect(() => {
    const nav = navigator as unknown as {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
        removeEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    if (!nav.getBattery) return;

    let battObj: {
      level: number;
      charging: boolean;
      addEventListener: (ev: string, fn: () => void) => void;
      removeEventListener: (ev: string, fn: () => void) => void;
    } | null = null;

    const update = () => {
      if (!battObj) return;
      setBattery({
        level: Math.round(battObj.level * 100),
        charging: battObj.charging,
      });
    };

    nav
      .getBattery()
      .then((b) => {
        battObj = b;
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      })
      .catch(() => {});

    return () => {
      if (battObj) {
        battObj.removeEventListener('levelchange', update);
        battObj.removeEventListener('chargingchange', update);
      }
    };
  }, []);

  const stopMicAnalyser = useCallback(() => {
    if (analyserRafRef.current) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = 0;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startMicAnalyser = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        setAudioLevel(Math.min(1, avg * 2.4));
        analyserRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // Fallback smooth animation without live mic RMS
    }
  }, []);

  const speakAssistantReply = useCallback((text: string, force = false) => {
    const s = stateRef.current;
    if (!force && !s.permissions.autoSpeak) {
      setPhase('idle');
      return;
    }
    setPhase('speaking');
    speakText(text, {
      rate: s.permissions.voiceRate,
      pitch: s.permissions.voicePitch,
      onStart: () => setPhase('speaking'),
      onEnd: () => setPhase('idle'),
    });
  }, []);

  const appendMessage = useCallback((msg: ChatMessage) => {
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages.slice(-49), msg],
    }));
  }, []);

  const handleSubmitCommand = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      stopSpeech();
      setLiveTranscript('');

      appendMessage({
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: nowTimeStr(),
        source: 'offline',
      });

      setPhase('thinking');
      const current = stateRef.current;
      const intentRes = processOfflineIntent(text, current, batteryRef.current);

      if (intentRes.devicePatch) {
        setState((prev) => ({
          ...prev,
          device: {...prev.device, ...intentRes.devicePatch},
        }));
      }

      if (intentRes.newReminderTitle) {
        const rem: ReminderItem = {
          id: `rem-${Date.now()}`,
          title: intentRes.newReminderTitle,
          dueTime: intentRes.newReminderDue || 'Today',
          completed: false,
          category: 'personal',
        };
        setState((prev) => ({...prev, reminders: [rem, ...prev.reminders]}));
      }

      if (intentRes.navigateTab) {
        setActiveTab(intentRes.navigateTab);
      }

      if (intentRes.escalateOnline) {
        const startTime = performance.now();
        try {
          const memorySummary = current.memories
            .slice(0, 6)
            .map((m) => `${m.key}: ${m.value}`)
            .join('; ');
          const history = current.messages.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          }));
          const resp = await fetch('/api/assistant', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              prompt: text,
              ownerName: current.profile.ownerName,
              personality: current.profile.personality,
              cyberFocus: activeTab === 'cyber',
              memorySummary,
              history,
            }),
          });
          const data = await resp.json();
          if (!resp.ok) {
            throw new Error(data?.error || 'Online AI request failed.');
          }
          const latencyMs = Math.round(performance.now() - startTime);
          appendMessage({
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            timestamp: nowTimeStr(),
            source: 'online',
            latencyMs,
            intent: 'ai.online_gemini',
          });
          speakAssistantReply(data.reply);
          return;
        } catch (err: unknown) {
          const msg =
            err instanceof Error
              ? `Online AI is unavailable (${err.message}). Continuing in offline mode.`
              : 'Online AI is unavailable right now. Continuing in offline mode.';
          appendMessage({
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: msg,
            timestamp: nowTimeStr(),
            source: 'offline',
            latencyMs: Math.round(performance.now() - startTime),
          });
          speakAssistantReply(msg);
          return;
        }
      }

      if (intentRes.source === 'security-shield') {
        playChime('alert');
      } else {
        playChime('confirm');
      }

      appendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: intentRes.reply,
        timestamp: nowTimeStr(),
        source: intentRes.source || 'offline',
        latencyMs: intentRes.latencyMs,
        intent: intentRes.intent,
        disambiguation: intentRes.disambiguation,
        pendingConfirmation: intentRes.pendingConfirmation,
      });

      speakAssistantReply(intentRes.reply);
    },
    [activeTab, appendMessage, speakAssistantReply],
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    stopMicAnalyser();
    setPhase((p) => (p === 'listening' ? 'idle' : p));
  }, [stopMicAnalyser]);

  const handleToggleListening = useCallback(() => {
    if (phase === 'listening') {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      appendMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: 'Speech recognition is unavailable in this browser. Type your command below or try Chrome/Edge on desktop or Android.',
        timestamp: nowTimeStr(),
        source: 'offline',
      });
      return;
    }

    stopSpeech();
    setLiveTranscript('');
    playChime('wake');

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    recognitionRef.current = rec;

    let finalText = '';
    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += chunk;
        } else {
          interim += chunk;
        }
      }
      setLiveTranscript((finalText || interim).trim());
    };

    rec.onerror = () => {
      stopListening();
    };

    rec.onend = () => {
      stopMicAnalyser();
      recognitionRef.current = null;
      const captured = finalText.trim();
      if (captured) {
        handleSubmitCommand(captured);
      } else {
        setPhase('idle');
      }
    };

    try {
      setPhase('listening');
      rec.start();
      startMicAnalyser();
    } catch {
      stopListening();
    }
  }, [phase, stopListening, appendMessage, stopMicAnalyser, handleSubmitCommand, startMicAnalyser]);

  // Continuous "Hey Sensor" Wake Word Listener (only when user enables toggle)
  useEffect(() => {
    if (!state.permissions.wakeWord || phase === 'listening') {
      try {
        wakeRecognitionRef.current?.abort();
      } catch {
        // ignore
      }
      wakeRecognitionRef.current = null;
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    let cancelled = false;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    wakeRecognitionRef.current = rec;

    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript.toLowerCase();
        if (transcript.includes('hey sensor') || transcript.includes('ok sensor')) {
          const after = transcript.split(/hey sensor|ok sensor/).pop()?.trim() || '';
          try {
            rec.abort();
          } catch {
            // ignore
          }
          if (after.length > 3 && event.results[i].isFinal) {
            handleSubmitCommand(after);
          } else {
            playChime('wake');
            handleSubmitCommand('Hey Sensor');
          }
          break;
        }
      }
    };

    rec.onend = () => {
      if (!cancelled && stateRef.current.permissions.wakeWord) {
        setTimeout(() => {
          try {
            if (!cancelled) rec.start();
          } catch {
            // ignore restart error
          }
        }, 600);
      }
    };

    try {
      rec.start();
    } catch {
      // Browser may require direct gesture first
    }

    return () => {
      cancelled = true;
      try {
        rec.abort();
      } catch {
        // ignore
      }
    };
  }, [state.permissions.wakeWord, phase, handleSubmitCommand]);

  const handleConfirmAction = (messageId: string, confirmed: boolean) => {
    const targetMsg = state.messages.find((m) => m.id === messageId);
    const pending = targetMsg?.pendingConfirmation;
    if (!pending) return;

    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) =>
        m.id === messageId && m.pendingConfirmation
          ? {...m, pendingConfirmation: {...m.pendingConfirmation, resolved: confirmed ? 'confirmed' : 'cancelled'}}
          : m,
      ),
    }));

    if (!confirmed) {
      speakAssistantReply('Action cancelled.');
      return;
    }

    if (pending.actionType === 'call_contact' && pending.payload) {
      const parsed = JSON.parse(pending.payload) as {name: string; phone: string};
      setState((prev) => ({
        ...prev,
        device: {
          ...prev.device,
          activeCall: {
            contactName: parsed.name,
            phone: parsed.phone,
            direction: 'outgoing',
            startedAt: Date.now(),
            muted: false,
          },
        },
      }));
      setActiveTab('device');
      speakAssistantReply(`Calling ${parsed.name}.`);
    } else if (pending.actionType === 'erase_memory') {
      setState((prev) => ({...prev, memories: []}));
      speakAssistantReply('Local memory records erased.');
    }
  };

  const handleSelectDisambiguatedContact = (messageId: string, contact: Contact) => {
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === messageId ? {...m, disambiguation: undefined} : m)),
      device: {
        ...prev.device,
        activeCall: {
          contactName: contact.name,
          phone: contact.phone,
          direction: 'outgoing',
          startedAt: Date.now(),
          muted: false,
        },
      },
    }));
    setActiveTab('device');
    speakAssistantReply(`Calling ${contact.name}.`);
  };

  const handleTriggerBriefing = () => {
    const briefing = formatMorningBriefing(state, battery);
    appendMessage({
      id: `a-br-${Date.now()}`,
      role: 'assistant',
      text: briefing,
      timestamp: nowTimeStr(),
      source: 'offline',
      latencyMs: 3,
      intent: 'routine.morning_briefing',
    });
    setActiveTab('assistant');
    speakAssistantReply(briefing, true);
  };

  const handleReadNotification = (item: NotificationItem) => {
    const hidden = state.notificationSettings.privateMode && item.sensitive;
    const spoken = hidden
      ? `${item.app} notification from ${item.sender}. Content hidden by Private Mode.`
      : `${item.app} message from ${item.sender}: ${item.message}`;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === item.id ? {...n, read: true} : n)),
    }));
    speakAssistantReply(spoken, true);
  };

  const handleReadAllUnread = () => {
    const ns = state.notificationSettings;
    const unread = state.notifications.filter((n) => !n.read && ns.allowedApps[n.app]);
    if (unread.length === 0) return;
    const summary = unread
      .map((item) =>
        ns.privateMode && item.sensitive
          ? `${item.app} from ${item.sender}: sensitive content hidden by Private Mode.`
          : `${item.app} from ${item.sender}: ${item.message}`,
      )
      .join(' Next: ');
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        unread.some((u) => u.id === n.id) ? {...n, read: true} : n,
      ),
    }));
    speakAssistantReply(`Reading ${unread.length} unread notifications. ${summary}`, true);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#080B10] text-white flex flex-col md:flex-row">
      {/* Subtle screen-torch ambient indicator when Flashlight is toggled ON */}
      {state.device.flashlight && (
        <div
          className="fixed inset-x-0 top-0 h-1 z-50 bg-gradient-to-r from-[#00E676] via-white to-[#00E676]"
          aria-hidden="true"
        />
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 border-r border-white/[0.07] bg-[#090D14] z-30">
        <div className="px-6 py-5 flex items-center gap-3 border-b border-white/[0.06]">
          <SensorLogo size={30} />
          <span className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            SENSOR AI
          </span>
        </div>

        <nav className="flex-1 p-3.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#06281A] text-[#00E676] border border-[#00E676]/30'
                    : 'text-slate-300 border border-transparent hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-white/[0.06] space-y-1">
          <p className="text-xs text-slate-300 font-medium">Intelligence. Security. Control.</p>
          <p className="text-[11px] text-slate-500">Developed by SENSOR AI</p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-20 glass-header h-14 px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <SensorLogo size={22} className="md:hidden shrink-0" />
            <span className="text-sm font-medium text-white truncate">
              {currentNav.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleTriggerBriefing}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sun className="w-3.5 h-3.5 text-[#00E676]" />
              Briefing
            </button>

            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  permissions: {
                    ...prev.permissions,
                    onlineAiEnabled: !prev.permissions.onlineAiEnabled,
                  },
                }))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.permissions.onlineAiEnabled && isBrowserOnline
                  ? 'border-[#00E676]/45 bg-[#06281A] text-[#00E676]'
                  : 'border-white/12 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
              }`}
              title="Toggle optional server-side Online AI fallback"
            >
              {state.permissions.onlineAiEnabled && isBrowserOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  Online AI On
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  Offline Mode
                </>
              )}
            </button>
          </div>
        </header>

        {/* Active Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6 pb-24 md:pb-10">
          {activeTab === 'assistant' && (
            <AssistantView
              state={state}
              phase={phase}
              audioLevel={audioLevel}
              liveTranscript={liveTranscript}
              battery={battery}
              isBrowserOnline={isBrowserOnline}
              serverAiReady={serverAiReady}
              speechSupported={speechSupported}
              onToggleListening={handleToggleListening}
              onStopSpeaking={() => {
                stopSpeech();
                setPhase('idle');
              }}
              onToggleWakeWord={() =>
                setState((prev) => ({
                  ...prev,
                  permissions: {...prev.permissions, wakeWord: !prev.permissions.wakeWord},
                }))
              }
              onToggleAutoSpeak={() =>
                setState((prev) => ({
                  ...prev,
                  permissions: {...prev.permissions, autoSpeak: !prev.permissions.autoSpeak},
                }))
              }
              onSubmitCommand={handleSubmitCommand}
              onSpeakMessage={(text) => speakAssistantReply(text, true)}
              onConfirmAction={handleConfirmAction}
              onSelectDisambiguatedContact={handleSelectDisambiguatedContact}
              onToggleDevice={(key) =>
                setState((prev) => ({
                  ...prev,
                  device: {...prev.device, [key]: !prev.device[key]},
                }))
              }
              onTriggerBriefing={handleTriggerBriefing}
              onNavigate={setActiveTab}
              onClearConversation={() =>
                setState((prev) => ({
                  ...prev,
                  messages: [
                    {
                      id: `clr-${Date.now()}`,
                      role: 'assistant',
                      text: `Conversation cleared, ${prev.profile.ownerName}. Ready for your next command.`,
                      timestamp: nowTimeStr(),
                      source: 'offline',
                      latencyMs: 1,
                    },
                  ],
                }))
              }
            />
          )}

          {activeTab === 'device' && (
            <DeviceRoutineView
              state={state}
              battery={battery}
              onUpdateDevice={(patch) =>
                setState((prev) => ({...prev, device: {...prev.device, ...patch}}))
              }
              onUpdateRoutine={(patch) =>
                setState((prev) => ({...prev, routine: {...prev.routine, ...patch}}))
              }
              onPlayBriefing={handleTriggerBriefing}
              onAddAlarm={(alarm: Omit<AlarmItem, 'id'>) =>
                setState((prev) => ({
                  ...prev,
                  alarms: [...prev.alarms, {...alarm, id: `al-${Date.now()}`}],
                }))
              }
              onToggleAlarm={(id) =>
                setState((prev) => ({
                  ...prev,
                  alarms: prev.alarms.map((a) => (a.id === id ? {...a, enabled: !a.enabled} : a)),
                }))
              }
              onDeleteAlarm={(id) =>
                setState((prev) => ({...prev, alarms: prev.alarms.filter((a) => a.id !== id)}))
              }
              onAddReminder={(rem: Omit<ReminderItem, 'id'>) =>
                setState((prev) => ({
                  ...prev,
                  reminders: [{...rem, id: `rem-${Date.now()}`}, ...prev.reminders],
                }))
              }
              onToggleReminder={(id) =>
                setState((prev) => ({
                  ...prev,
                  reminders: prev.reminders.map((r) =>
                    r.id === id ? {...r, completed: !r.completed} : r,
                  ),
                }))
              }
              onDeleteReminder={(id) =>
                setState((prev) => ({
                  ...prev,
                  reminders: prev.reminders.filter((r) => r.id !== id),
                }))
              }
              onStartCall={(contactName, phone, direction = 'outgoing') => {
                playChime('confirm');
                setState((prev) => ({
                  ...prev,
                  device: {
                    ...prev.device,
                    activeCall: {
                      contactName,
                      phone,
                      direction,
                      startedAt: Date.now(),
                      muted: false,
                    },
                  },
                }));
              }}
              onEndCall={() =>
                setState((prev) => ({...prev, device: {...prev.device, activeCall: null}}))
              }
              onAddContact={(contact) =>
                setState((prev) => ({
                  ...prev,
                  contacts: [...prev.contacts, {...contact, id: `c-${Date.now()}`}],
                }))
              }
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsView
              state={state}
              onUpdateSettings={(patch) =>
                setState((prev) => ({
                  ...prev,
                  notificationSettings: {...prev.notificationSettings, ...patch},
                }))
              }
              onToggleAllowedApp={(app: NotificationApp) =>
                setState((prev) => ({
                  ...prev,
                  notificationSettings: {
                    ...prev.notificationSettings,
                    allowedApps: {
                      ...prev.notificationSettings.allowedApps,
                      [app]: !prev.notificationSettings.allowedApps[app],
                    },
                  },
                }))
              }
              onReadNotification={handleReadNotification}
              onReadAllUnread={handleReadAllUnread}
              onMarkRead={(id) =>
                setState((prev) => ({
                  ...prev,
                  notifications: prev.notifications.map((n) =>
                    n.id === id ? {...n, read: true} : n,
                  ),
                }))
              }
              onSendReply={(id, reply) =>
                setState((prev) => ({
                  ...prev,
                  notifications: prev.notifications.map((n) =>
                    n.id === id ? {...n, replied: true, replyDraft: reply, read: true} : n,
                  ),
                }))
              }
              onAddSimulated={(item) => {
                const created: NotificationItem = {
                  ...item,
                  id: `notif-${Date.now()}`,
                  timestamp: nowTimeStr(),
                  read: false,
                };
                setState((prev) => ({
                  ...prev,
                  notifications: [created, ...prev.notifications],
                }));
                if (
                  state.notificationSettings.enabled &&
                  state.notificationSettings.autoAnnounce &&
                  state.notificationSettings.allowedApps[created.app]
                ) {
                  handleReadNotification(created);
                }
              }}
            />
          )}

          {activeTab === 'cyber' && (
            <CyberModeView
              state={state}
              battery={battery}
              isBrowserOnline={isBrowserOnline}
              serverAiReady={serverAiReady}
            />
          )}

          {activeTab === 'memory' && (
            <MemoryVaultView
              state={state}
              onUpdateProfile={(patch) =>
                setState((prev) => ({...prev, profile: {...prev.profile, ...patch}}))
              }
              onUpdatePermissions={(patch) =>
                setState((prev) => ({...prev, permissions: {...prev.permissions, ...patch}}))
              }
              onAddMemory={(item: Omit<MemoryItem, 'id' | 'updatedAt'>) =>
                setState((prev) => ({
                  ...prev,
                  memories: [
                    {...item, id: `mem-${Date.now()}`, updatedAt: 'Today'},
                    ...prev.memories,
                  ],
                }))
              }
              onUpdateMemory={(id, value) =>
                setState((prev) => ({
                  ...prev,
                  memories: prev.memories.map((m) =>
                    m.id === id ? {...m, value, updatedAt: 'Today'} : m,
                  ),
                }))
              }
              onDeleteMemory={(id) =>
                setState((prev) => ({
                  ...prev,
                  memories: prev.memories.filter((m) => m.id !== id),
                }))
              }
              onEraseAllMemories={() => setState((prev) => ({...prev, memories: []}))}
              onImportMemories={(items) =>
                setState((prev) => ({...prev, memories: items}))
              }
              onTestInjection={(phrase) => {
                setActiveTab('assistant');
                handleSubmitCommand(phrase);
              }}
            />
          )}

          {activeTab === 'android' && <AndroidSourceView />}

          {activeTab === 'download' && (
            <DownloadWebsiteView
              onNavigate={setActiveTab}
              wakeLockActive={wakeLockActive}
              wakeLockSupported={wakeLockSupported}
              onToggleWakeLock={toggleWakeLock}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#090D14]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-7 items-center px-0.5"
        aria-label="Primary navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[#00E676]' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium mt-1 truncate max-w-full">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
