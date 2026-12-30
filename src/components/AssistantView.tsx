import {useState, useRef, useEffect} from 'react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Flashlight,
  Wifi,
  Bluetooth,
  Shield,
  Sun,
  Terminal,
  Phone,
  Copy,
  Check,
  Radio,
  Square,
} from 'lucide-react';
import type {
  AssistantPhase,
  AssistantTab,
  ChatMessage,
  Contact,
  SensorState,
} from '../types';
import type {BatterySnapshot} from '../lib/intentEngine';
import {SensorOrb} from './SensorOrb';

interface AssistantViewProps {
  state: SensorState;
  phase: AssistantPhase;
  audioLevel: number;
  liveTranscript: string;
  battery: BatterySnapshot;
  isBrowserOnline: boolean;
  serverAiReady: boolean;
  speechSupported: boolean;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onToggleWakeWord: () => void;
  onToggleAutoSpeak: () => void;
  onSubmitCommand: (text: string) => void;
  onSpeakMessage: (text: string) => void;
  onConfirmAction: (messageId: string, confirmed: boolean) => void;
  onSelectDisambiguatedContact: (messageId: string, contact: Contact) => void;
  onToggleDevice: (key: 'flashlight' | 'wifi' | 'bluetooth' | 'dnd') => void;
  onTriggerBriefing: () => void;
  onNavigate: (tab: AssistantTab) => void;
  onClearConversation: () => void;
}

const QUICK_COMMANDS = [
  'Morning briefing',
  'Turn on flashlight',
  'Call Ahmed',
  "What's the time?",
  'Run security check',
  'Explain Nmap',
];

export function AssistantView({
  state,
  phase,
  audioLevel,
  liveTranscript,
  battery,
  isBrowserOnline,
  serverAiReady,
  speechSupported,
  onToggleListening,
  onStopSpeaking,
  onToggleWakeWord,
  onToggleAutoSpeak,
  onSubmitCommand,
  onSpeakMessage,
  onConfirmAction,
  onSelectDisambiguatedContact,
  onToggleDevice,
  onTriggerBriefing,
  onNavigate,
  onClearConversation,
}: AssistantViewProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [state.messages.length, phase]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    onSubmitCommand(text);
    setInput('');
  };

  const copyMessage = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.text).catch(() => {});
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const phaseLabel =
    phase === 'listening'
      ? liveTranscript
        ? `"${liveTranscript}"`
        : 'Listening for your voice...'
      : phase === 'thinking'
        ? state.permissions.onlineAiEnabled && isBrowserOnline
          ? 'Processing command...'
          : 'Executing locally offline...'
        : phase === 'speaking'
          ? 'Speaking response aloud'
          : `Ready, ${state.profile.ownerName}`;

  const activeEngineLabel =
    state.permissions.onlineAiEnabled && isBrowserOnline && serverAiReady
      ? 'Hybrid mode · Offline commands + Online AI'
      : 'Offline-first mode · Local processing active';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Interactive Assistant Column */}
      <div className="lg:col-span-8 flex flex-col gap-6">
        {/* Hero AI Orb Surface */}
        <section
          className="relative overflow-hidden rounded-2xl border border-white/10 p-6 md:p-8"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(8,11,16,0.72) 0%, rgba(14,19,27,0.92) 100%), url('/src/assets/images/obsidian_grid_surface_1798587987385.jpg')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="flex flex-col md:flex-row items-center gap-6 md:gap-10">
            <div className="shrink-0">
              <SensorOrb
                phase={phase}
                audioLevel={audioLevel}
                size={212}
                lowMemoryMode={state.permissions.lowMemoryMode}
                onClick={phase === 'speaking' ? onStopSpeaking : onToggleListening}
              />
            </div>

            <div className="flex-1 text-center md:text-left min-w-0">
              <p className="text-xs text-slate-400 tracking-wide mb-2">
                {activeEngineLabel}
              </p>
              <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-white mb-2">
                {phaseLabel}
              </h1>
              <p className="text-sm text-slate-300/85 max-w-xl leading-relaxed mb-6">
                Say <span className="text-white font-medium">&ldquo;Hey Sensor&rdquo;</span>, tap the microphone, or type a command below. Every everyday phone task runs locally without sending data off your device.
              </p>

              {/* Primary Voice Controls */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                {phase === 'speaking' ? (
                  <button
                    type="button"
                    onClick={onStopSpeaking}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#080B10] font-semibold text-sm hover:bg-slate-200 transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    Stop Speaking
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onToggleListening}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer ${
                      phase === 'listening'
                        ? 'bg-red-500 text-white hover:bg-red-400'
                        : 'bg-[#00E676] text-[#080B10] hover:bg-[#33eb91]'
                    }`}
                  >
                    {phase === 'listening' ? (
                      <>
                        <MicOff className="w-4 h-4" />
                        Stop Listening
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4" />
                        Speak Command
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleWakeWord}
                  disabled={!speechSupported}
                  title={speechSupported ? 'Listen continuously for "Hey Sensor"' : 'Speech recognition unavailable in this browser'}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    state.permissions.wakeWord
                      ? 'border-[#00E676]/50 bg-[#06281A] text-[#00E676]'
                      : 'border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <Radio className="w-4 h-4" />
                  Wake Word {state.permissions.wakeWord ? 'On' : 'Off'}
                </button>

                <button
                  type="button"
                  onClick={onToggleAutoSpeak}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium border border-white/12 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08] transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={state.permissions.autoSpeak ? 'Mute spoken replies' : 'Unmute spoken replies'}
                >
                  {state.permissions.autoSpeak ? (
                    <>
                      <Volume2 className="w-4 h-4 text-[#00E676]" />
                      Voice On
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-4 h-4 text-slate-400" />
                      Muted
                    </>
                  )}
                </button>
              </div>
              {!speechSupported && (
                <p className="text-xs text-amber-300/90 mt-3">
                  Browser speech recognition is unavailable here. Use the command bar below — spoken TTS output still works.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Conversation Thread + Command Composer */}
        <section className="glass-panel rounded-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.07]">
            <div>
              <h2 className="text-base font-semibold text-white">Conversation History</h2>
              <p className="text-xs text-slate-400">
                Stored locally on this device · {state.messages.length} turn{state.messages.length === 1 ? '' : 's'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClearConversation}
              className="text-xs font-medium text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/[0.06] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear Thread
            </button>
          </div>

          <div className="p-5 space-y-5 max-h-[420px] overflow-y-auto">
            {state.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
                  <span className="font-medium text-slate-300">
                    {msg.role === 'user' ? state.profile.ownerName : 'SENSOR AI'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{msg.timestamp}</span>
                  {msg.role === 'assistant' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          msg.source === 'security-shield'
                            ? 'text-amber-400'
                            : msg.source === 'online'
                              ? 'text-sky-300'
                              : 'text-[#00E676]'
                        }
                      >
                        {msg.source === 'security-shield'
                          ? 'Injection Shield'
                          : msg.source === 'online'
                            ? 'Online AI'
                            : 'Offline Engine'}
                      </span>
                      {typeof msg.latencyMs === 'number' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{msg.latencyMs}ms</span>
                        </>
                      )}
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#00E676] text-[#080B10] font-medium'
                      : msg.source === 'security-shield'
                        ? 'bg-amber-500/10 border border-amber-400/25 text-amber-100'
                        : 'bg-[#131A25] border border-white/[0.08] text-slate-100'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {/* Multi-contact disambiguation */}
                  {msg.disambiguation && (
                    <div className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2">
                      {msg.disambiguation.contacts.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSelectDisambiguatedContact(msg.id, c)}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-[#06281A] border border-white/10 hover:border-[#00E676]/40 transition-colors text-left cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-white truncate">{c.name}</span>
                            <span className="block text-xs text-slate-400 tabular-nums">
                              {c.relationship} · {c.phone}
                            </span>
                          </span>
                          <Phone className="w-4 h-4 text-[#00E676] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Explicit confirmation gate */}
                  {msg.pendingConfirmation && !msg.pendingConfirmation.resolved && (
                    <div className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2.5">
                      <div>
                        <p className="text-xs font-semibold text-white">{msg.pendingConfirmation.label}</p>
                        <p className="text-xs text-slate-400">{msg.pendingConfirmation.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onConfirmAction(msg.id, true)}
                          className="px-3.5 py-2 rounded-lg bg-[#00E676] text-[#080B10] text-xs font-semibold hover:bg-[#33eb91] transition-colors cursor-pointer"
                        >
                          Confirm Action
                        </button>
                        <button
                          type="button"
                          onClick={() => onConfirmAction(msg.id, false)}
                          className="px-3.5 py-2 rounded-lg bg-white/[0.06] text-slate-200 text-xs font-medium hover:bg-white/[0.12] transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {msg.pendingConfirmation?.resolved && (
                    <p className="mt-2 text-xs text-slate-400">
                      Action {msg.pendingConfirmation.resolved === 'confirmed' ? 'approved and executed' : 'cancelled'}.
                    </p>
                  )}
                </div>

                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      onClick={() => onSpeakMessage(msg.text)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-white/[0.05] cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Replay
                    </button>
                    <button
                      type="button"
                      onClick={() => copyMessage(msg)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-white/[0.05] cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#00E676]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))}
            <div ref={feedEndRef} />
          </div>

          {/* Command Suggestions & Composer */}
          <div className="border-t border-white/[0.07] p-4 bg-[#0B0F16]/80 space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {QUICK_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => onSubmitCommand(cmd)}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-[#06281A] border border-white/[0.08] hover:border-[#00E676]/40 text-xs text-slate-300 hover:text-[#00E676] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder='Ask SENSOR AI or issue a command (e.g. "Turn on flashlight")'
                className="flex-1 min-w-0 h-12 px-4 rounded-xl bg-[#131A25] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:border-[#00E676]/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="h-12 px-5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm inline-flex items-center gap-2 hover:bg-[#33eb91] transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* Right Context Rail */}
      <aside className="lg:col-span-4 flex flex-col gap-6">
        {/* Quick Device Controls */}
        <section className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Quick Controls</h2>
            <button
              type="button"
              onClick={() => onNavigate('device')}
              className="text-xs text-[#00E676] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Panel
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onToggleDevice('flashlight')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors min-h-[56px] cursor-pointer ${
                state.device.flashlight
                  ? 'bg-[#06281A] border-[#00E676]/50 text-[#00E676]'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Flashlight className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Flashlight</div>
                <div className="text-xs text-slate-400">
                  {state.device.flashlight ? 'On' : 'Off'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleDevice('wifi')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors min-h-[56px] cursor-pointer ${
                state.device.wifi
                  ? 'bg-[#06281A] border-[#00E676]/50 text-[#00E676]'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Wifi className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Wi-Fi</div>
                <div className="text-xs text-slate-400">{state.device.wifi ? 'On' : 'Off'}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleDevice('bluetooth')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors min-h-[56px] cursor-pointer ${
                state.device.bluetooth
                  ? 'bg-[#06281A] border-[#00E676]/50 text-[#00E676]'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Bluetooth className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Bluetooth</div>
                <div className="text-xs text-slate-400">
                  {state.device.bluetooth ? 'On' : 'Off'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleDevice('dnd')}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors min-h-[56px] cursor-pointer ${
                state.device.dnd
                  ? 'bg-[#06281A] border-[#00E676]/50 text-[#00E676]'
                  : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">Do Not Disturb</div>
                <div className="text-xs text-slate-400">{state.device.dnd ? 'On' : 'Off'}</div>
              </div>
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-white/[0.07] grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-lg font-semibold text-white tabular-nums">
                {battery.level !== null ? `${battery.level}%` : '—'}
              </div>
              <div className="text-xs text-slate-400">Battery</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-white tabular-nums">
                {state.device.volume}%
              </div>
              <div className="text-xs text-slate-400">Volume</div>
            </div>
            <div>
              <div className="text-lg font-semibold text-white tabular-nums">
                {state.device.brightness}%
              </div>
              <div className="text-xs text-slate-400">Brightness</div>
            </div>
          </div>
        </section>

        {/* Cyber Mode & Morning Briefing Shortcuts */}
        <section className="glass-panel rounded-2xl p-5 flex flex-col gap-3">
          <h2 className="text-base font-semibold text-white mb-1">Dedicated Modes</h2>

          <button
            type="button"
            onClick={() => onNavigate('cyber')}
            className="flex items-start gap-3.5 p-4 rounded-xl bg-white/[0.03] hover:bg-[#06281A]/70 border border-white/[0.08] hover:border-[#00E676]/40 text-left transition-colors cursor-pointer"
          >
            <Terminal className="w-5 h-5 text-[#00E676] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">Cyber Mode Console</div>
              <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                Ethical hacker terminal, URL phishing inspector, log analyzer, and offline security guides.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onTriggerBriefing}
            className="flex items-start gap-3.5 p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] text-left transition-colors cursor-pointer"
          >
            <Sun className="w-5 h-5 text-white shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">Play Morning Briefing</div>
              <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                Speak today&rsquo;s greeting, battery check, reminders, and schedule aloud.
              </div>
            </div>
          </button>
        </section>

        {/* Privacy Posture Summary */}
        <section className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-white">Privacy Guards</h2>
            <button
              type="button"
              onClick={() => onNavigate('memory')}
              className="text-xs text-[#00E676] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage
            </button>
          </div>
          <div className="divide-y divide-white/[0.06] text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-300">Notification reader</span>
              <span className={state.notificationSettings.enabled ? 'text-amber-300 font-medium' : 'text-[#00E676] font-medium'}>
                {state.notificationSettings.enabled ? 'Enabled' : 'Off by default'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-300">Private mode speech mask</span>
              <span className={state.notificationSettings.privateMode ? 'text-[#00E676] font-medium' : 'text-slate-400'}>
                {state.notificationSettings.privateMode ? 'Active' : 'Off'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-300">Injection shield</span>
              <span className={state.permissions.injectionShield ? 'text-[#00E676] font-medium' : 'text-amber-300'}>
                {state.permissions.injectionShield ? 'Active' : 'Disabled'}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-slate-300">Saved memory entries</span>
              <span className="text-white font-mono tabular-nums">{state.memories.length}</span>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
