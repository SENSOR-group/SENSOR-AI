import {useState} from 'react';
import {
  Bell,
  Lock,
  Volume2,
  Pause,
  Play,
  Square,
  Send,
  Plus,
  ShieldCheck,
  EyeOff,
} from 'lucide-react';
import type {NotificationApp, NotificationItem, SensorState} from '../types';
import {pauseSpeech, resumeSpeech, stopSpeech} from '../lib/voice';

interface NotificationsViewProps {
  state: SensorState;
  onUpdateSettings: (patch: Partial<SensorState['notificationSettings']>) => void;
  onToggleAllowedApp: (app: NotificationApp) => void;
  onReadNotification: (item: NotificationItem) => void;
  onReadAllUnread: () => void;
  onMarkRead: (id: string) => void;
  onSendReply: (id: string, reply: string) => void;
  onAddSimulated: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
}

const APPS: NotificationApp[] = ['SMS', 'WhatsApp', 'Telegram', 'Signal', 'Email'];

export function NotificationsView({
  state,
  onUpdateSettings,
  onToggleAllowedApp,
  onReadNotification,
  onReadAllUnread,
  onMarkRead,
  onSendReply,
  onAddSimulated,
}: NotificationsViewProps) {
  const {notificationSettings: ns, notifications} = state;
  const [speechPaused, setSpeechPaused] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [simApp, setSimApp] = useState<NotificationApp>('WhatsApp');
  const [simSender, setSimSender] = useState('Ahmed Raza');
  const [simMessage, setSimMessage] = useState('Can you verify the firewall rule before 8 PM?');
  const [simSensitive, setSimSensitive] = useState(false);

  const visibleNotifications = notifications.filter((n) => ns.allowedApps[n.app]);
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;

  const handleSimulate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simSender.trim() || !simMessage.trim()) return;
    onAddSimulated({
      app: simApp,
      sender: simSender.trim(),
      message: simMessage.trim(),
      sensitive: simSensitive || /\b(otp|code|password|pin|verification|bank)\b/i.test(simMessage),
    });
    setSimMessage('');
    setSimSensitive(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            Message & Notification Reader
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Disabled by default for privacy. Notifications stay strictly on-device and respect your app allowlist and Private Mode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!ns.enabled || unreadCount === 0}
            onClick={() => {
              setSpeechPaused(false);
              onReadAllUnread();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm hover:bg-[#33eb91] transition-colors min-h-[44px] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            Read Unread ({unreadCount})
          </button>

          <button
            type="button"
            onClick={() => {
              if (speechPaused) {
                resumeSpeech();
                setSpeechPaused(false);
              } else {
                pauseSpeech();
                setSpeechPaused(true);
              }
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-sm text-white min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {speechPaused ? <Play className="w-4 h-4 text-[#00E676]" /> : <Pause className="w-4 h-4" />}
            {speechPaused ? 'Resume' : 'Pause'}
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setSpeechPaused(false);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-sm text-white min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            Stop
          </button>
        </div>
      </div>

      {/* Consent & Privacy Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-6">
          <section className="glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Notification Access</h2>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Explicitly opt in before SENSOR AI can read incoming messages aloud.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({enabled: !ns.enabled})}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 min-h-[40px] cursor-pointer ${
                  ns.enabled
                    ? 'bg-[#00E676] text-[#080B10] border-[#00E676]'
                    : 'bg-white/[0.05] text-slate-200 border-white/15 hover:bg-white/[0.1]'
                }`}
              >
                {ns.enabled ? 'Enabled' : 'Enable'}
              </button>
            </div>

            <div className="pt-4 border-t border-white/[0.07] space-y-3">
              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <span className="text-sm font-medium text-white flex items-center gap-1.5">
                    <EyeOff className="w-4 h-4 text-[#00E676]" />
                    Private Mode
                  </span>
                  <span className="block text-xs text-slate-400 mt-0.5">
                    Prevents OTP codes, bank alerts, and sensitive messages from being spoken aloud.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={ns.privateMode}
                  onChange={(e) => onUpdateSettings({privateMode: e.target.checked})}
                  className="accent-[#00E676] w-4 h-4 mt-1 shrink-0"
                />
              </label>

              <label className="flex items-start justify-between gap-3 cursor-pointer pt-2">
                <div>
                  <span className="text-sm font-medium text-white">Auto-announce incoming</span>
                  <span className="block text-xs text-slate-400 mt-0.5">
                    Speak new allowlisted notifications immediately when reader is enabled.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={ns.autoAnnounce}
                  onChange={(e) => onUpdateSettings({autoAnnounce: e.target.checked})}
                  className="accent-[#00E676] w-4 h-4 mt-1 shrink-0"
                />
              </label>
            </div>

            <div className="pt-4 border-t border-white/[0.07]">
              <h3 className="text-sm font-semibold text-white mb-3">Allowed Applications</h3>
              <div className="space-y-2">
                {APPS.map((app) => (
                  <label
                    key={app}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] cursor-pointer hover:bg-white/[0.06]"
                  >
                    <span className="text-sm text-slate-200">{app}</span>
                    <input
                      type="checkbox"
                      checked={ns.allowedApps[app]}
                      onChange={() => onToggleAllowedApp(app)}
                      className="accent-[#00E676] w-4 h-4"
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>

          {/* Test Incoming Notification Simulator */}
          <section className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#00E676]" />
              Simulate Incoming Notification
            </h2>
            <form onSubmit={handleSimulate} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={simApp}
                  onChange={(e) => setSimApp(e.target.value as NotificationApp)}
                  className="h-10 px-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white"
                >
                  {APPS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={simSender}
                  onChange={(e) => setSimSender(e.target.value)}
                  placeholder="Sender name"
                  className="h-10 px-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white"
                />
              </div>
              <textarea
                rows={2}
                value={simMessage}
                onChange={(e) => setSimMessage(e.target.value)}
                placeholder="Message body (try including 'OTP' to test Private Mode)"
                className="w-full p-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white placeholder:text-slate-500"
              />
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simSensitive}
                  onChange={(e) => setSimSensitive(e.target.checked)}
                  className="accent-[#00E676]"
                />
                Mark as sensitive content
              </label>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-white cursor-pointer"
              >
                Push Local Test Notification
              </button>
            </form>
          </section>
        </aside>

        {/* Queue */}
        <section className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-5">
          {!ns.enabled && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.07] p-4 flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-100">
                  Notification Reader is paused (default privacy state)
                </p>
                <p className="text-xs text-amber-200/80 mt-1 leading-relaxed">
                  SENSOR AI will never access or speak messages until you explicitly click Enable. Private messages remain strictly on-device.
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#00E676]" />
              Allowlisted Notification Queue
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {visibleNotifications.length} item{visibleNotifications.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="divide-y divide-white/[0.07]">
            {visibleNotifications.map((item) => {
              const hiddenByPrivate = ns.privateMode && item.sensitive;
              return (
                <article key={item.id} className="py-5 first:pt-1 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                        <span className="text-[#00E676] font-medium">{item.app}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.timestamp}</span>
                        {!item.read && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-white font-medium">Unread</span>
                          </>
                        )}
                        {item.sensitive && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-300 font-medium inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Sensitive
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-white">{item.sender}</h3>
                      <p className="text-sm text-slate-300 mt-1 leading-relaxed">
                        {hiddenByPrivate
                          ? 'Hidden from spoken readout by Private Mode. Disable Private Mode or view directly in the originating app.'
                          : item.message}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!ns.enabled}
                        onClick={() => onReadNotification(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-[#06281A] border border-white/10 hover:border-[#00E676]/40 text-xs font-medium text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#00E676]" />
                        Read
                      </button>
                      {!item.read && (
                        <button
                          type="button"
                          onClick={() => onMarkRead(item.id)}
                          className="px-3 py-2 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-white/[0.05] cursor-pointer"
                        >
                          Mark Read
                        </button>
                      )}
                    </div>
                  </div>

                  {item.replied ? (
                    <p className="text-xs text-[#00E676]">
                      Reply queued locally: &ldquo;{item.replyDraft}&rdquo;
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = (replyDrafts[item.id] || '').trim();
                        if (!text) return;
                        onSendReply(item.id, text);
                        setReplyDrafts((prev) => ({...prev, [item.id]: ''}));
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={replyDrafts[item.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({...prev, [item.id]: e.target.value}))
                        }
                        placeholder={`Quick reply to ${item.sender}...`}
                        className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#131A25] border border-white/[0.08] text-xs text-white placeholder:text-slate-500"
                      />
                      <button
                        type="submit"
                        className="h-9 px-3 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        Reply
                      </button>
                    </form>
                  )}
                </article>
              );
            })}

            {visibleNotifications.length === 0 && (
              <div className="py-12 text-center">
                <p className="text-sm text-slate-400">
                  No notifications match your current app allowlist.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
