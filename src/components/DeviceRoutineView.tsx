import {useState} from 'react';
import {
  Flashlight,
  Wifi,
  Bluetooth,
  Radio,
  Plane,
  BellOff,
  MapPin,
  Volume2,
  Sun,
  Play,
  Pause,
  Phone,
  PhoneOff,
  PhoneIncoming,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  AlarmClock,
  Search,
  Delete,
  MicOff,
} from 'lucide-react';
import type {AlarmItem, Contact, ReminderItem, SensorState} from '../types';
import type {BatterySnapshot} from '../lib/intentEngine';

interface DeviceRoutineViewProps {
  state: SensorState;
  battery: BatterySnapshot;
  onUpdateDevice: (patch: Partial<SensorState['device']>) => void;
  onUpdateRoutine: (patch: Partial<SensorState['routine']>) => void;
  onPlayBriefing: () => void;
  onAddAlarm: (alarm: Omit<AlarmItem, 'id'>) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onAddReminder: (reminder: Omit<ReminderItem, 'id'>) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onStartCall: (name: string, phone: string, direction?: 'outgoing' | 'incoming') => void;
  onEndCall: () => void;
  onAddContact: (contact: Omit<Contact, 'id'>) => void;
}

const DIAL_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export function DeviceRoutineView({
  state,
  battery,
  onUpdateDevice,
  onUpdateRoutine,
  onPlayBriefing,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onStartCall,
  onEndCall,
  onAddContact,
}: DeviceRoutineViewProps) {
  const [contactSearch, setContactSearch] = useState('');
  const [dialValue, setDialValue] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);

  const [newAlarmTime, setNewAlarmTime] = useState('07:00');
  const [newAlarmLabel, setNewAlarmLabel] = useState('');
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderDue, setNewReminderDue] = useState('Today · 6:00 PM');

  const filteredContacts = state.contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.phone.includes(contactSearch) ||
      c.relationship.toLowerCase().includes(contactSearch.toLowerCase()),
  );

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    onAddContact({
      name: newContactName.trim(),
      phone: newContactPhone.trim(),
      relationship: 'Saved Contact',
    });
    setNewContactName('');
    setNewContactPhone('');
    setShowAddContact(false);
  };

  const handleCreateAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlarmTime) return;
    onAddAlarm({
      time: newAlarmTime,
      label: newAlarmLabel.trim() || 'Morning Alarm',
      enabled: true,
      days: ['Daily'],
      triggerBriefing: true,
    });
    setNewAlarmLabel('');
  };

  const handleCreateReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderTitle.trim()) return;
    onAddReminder({
      title: newReminderTitle.trim(),
      dueTime: newReminderDue.trim() || 'Today',
      completed: false,
      category: 'personal',
    });
    setNewReminderTitle('');
  };

  const radioControls: Array<{
    key: 'flashlight' | 'wifi' | 'bluetooth' | 'hotspot' | 'airplane' | 'dnd' | 'location';
    label: string;
    detail: string;
    icon: typeof Wifi;
  }> = [
    {key: 'flashlight', label: 'Flashlight', detail: state.device.flashlight ? 'Torch active' : 'Standby', icon: Flashlight},
    {key: 'wifi', label: 'Wi-Fi', detail: state.device.wifi ? 'Connected' : 'Disconnected', icon: Wifi},
    {key: 'bluetooth', label: 'Bluetooth', detail: state.device.bluetooth ? 'Enabled' : 'Disabled', icon: Bluetooth},
    {key: 'hotspot', label: 'Hotspot', detail: state.device.hotspot ? 'Broadcasting' : 'Off', icon: Radio},
    {key: 'airplane', label: 'Airplane Mode', detail: state.device.airplane ? 'Radios isolated' : 'Off', icon: Plane},
    {key: 'dnd', label: 'Do Not Disturb', detail: state.device.dnd ? 'Silenced' : 'Off', icon: BellOff},
    {key: 'location', label: 'Location', detail: state.device.location ? 'Enabled' : 'Off', icon: MapPin},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            Device Control & Morning Routine
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Interactive hardware state simulation wired to voice commands, plus real browser battery and morning briefing speech.
          </p>
        </div>
        <button
          type="button"
          onClick={onPlayBriefing}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm hover:bg-[#33eb91] transition-colors min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sun className="w-4 h-4" />
          Test Morning Briefing
        </button>
      </div>

      {/* Active Call Overlay Strip */}
      {state.device.activeCall && (
        <div className="rounded-2xl border border-[#00E676]/40 bg-[#06281A]/80 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#00E676] text-[#080B10] flex items-center justify-center shrink-0">
              {state.device.activeCall.direction === 'incoming' ? (
                <PhoneIncoming className="w-5 h-5" />
              ) : (
                <Phone className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs text-[#00E676] font-medium">
                {state.device.activeCall.direction === 'incoming' ? 'Incoming call preview' : 'Active outgoing call'}
              </p>
              <p className="text-lg font-semibold text-white">
                {state.device.activeCall.contactName}
              </p>
              <p className="text-xs text-slate-300 font-mono tabular-nums">
                {state.device.activeCall.phone}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                onUpdateDevice({
                  activeCall: {
                    ...state.device.activeCall!,
                    muted: !state.device.activeCall!.muted,
                  },
                })
              }
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors min-h-[44px] cursor-pointer ${
                state.device.activeCall.muted
                  ? 'bg-white text-[#080B10] border-white'
                  : 'bg-white/[0.06] text-white border-white/15 hover:bg-white/[0.12]'
              }`}
            >
              <MicOff className="w-4 h-4" />
              {state.device.activeCall.muted ? 'Muted' : 'Mute'}
            </button>
            <button
              type="button"
              onClick={onEndCall}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-400 transition-colors min-h-[44px] cursor-pointer"
            >
              <PhoneOff className="w-4 h-4" />
              End Call
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Hardware Toggles, Sliders & Media */}
        <section className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">System Controls</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              Battery: {battery.level !== null ? `${battery.level}%${battery.charging ? ' (charging)' : ''}` : 'Unavailable in browser'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {radioControls.map((ctrl) => {
              const Icon = ctrl.icon;
              const active = state.device[ctrl.key];
              return (
                <button
                  key={ctrl.key}
                  type="button"
                  onClick={() => {
                    if (ctrl.key === 'airplane' && !active) {
                      onUpdateDevice({airplane: true, wifi: false, bluetooth: false});
                    } else {
                      onUpdateDevice({[ctrl.key]: !active});
                    }
                  }}
                  className={`flex flex-col items-start gap-2.5 p-4 rounded-xl border text-left transition-colors min-h-[84px] cursor-pointer ${
                    active
                      ? 'bg-[#06281A] border-[#00E676]/55 text-[#00E676]'
                      : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <div>
                    <div className="text-sm font-medium text-white">{ctrl.label}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{ctrl.detail}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-white/[0.07]">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="inline-flex items-center gap-2 text-slate-200">
                  <Sun className="w-4 h-4 text-[#00E676]" />
                  Screen Brightness
                </span>
                <span className="font-mono text-xs text-white tabular-nums">{state.device.brightness}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={state.device.brightness}
                onChange={(e) => onUpdateDevice({brightness: Number(e.target.value)})}
                className="w-full accent-[#00E676] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="inline-flex items-center gap-2 text-slate-200">
                  <Volume2 className="w-4 h-4 text-[#00E676]" />
                  Media Volume
                </span>
                <span className="font-mono text-xs text-white tabular-nums">{state.device.volume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={state.device.volume}
                onChange={(e) => onUpdateDevice({volume: Number(e.target.value)})}
                className="w-full accent-[#00E676] cursor-pointer"
              />
            </div>
          </div>

          {/* Media Playback Card */}
          <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/[0.07]">
            <div className="min-w-0">
              <p className="text-xs text-slate-400">Media Playback Control</p>
              <p className="text-sm font-semibold text-white truncate mt-0.5">
                {state.device.mediaTrack}
              </p>
              <p className="text-xs text-slate-400 truncate">{state.device.mediaArtist}</p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateDevice({mediaPlaying: !state.device.mediaPlaying})}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-sm font-medium text-white min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {state.device.mediaPlaying ? (
                <>
                  <Pause className="w-4 h-4 text-[#00E676]" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-[#00E676]" />
                  Play
                </>
              )}
            </button>
          </div>
        </section>

        {/* Phone Dialer & Contacts */}
        <section className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">Phone & Contacts</h2>
            <button
              type="button"
              onClick={() =>
                onStartCall(
                  state.contacts[0]?.name || 'Ahmed Khan',
                  state.contacts[0]?.phone || '+1 (555) 204-8812',
                  'incoming',
                )
              }
              className="text-xs text-[#00E676] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simulate Incoming
            </button>
          </div>

          {/* Dialer */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="tel"
                value={dialValue}
                onChange={(e) => setDialValue(e.target.value)}
                placeholder="Enter number to dial"
                className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#131A25] border border-white/10 font-mono text-sm text-white placeholder:text-slate-500 tabular-nums"
              />
              <button
                type="button"
                onClick={() => setDialValue((v) => v.slice(0, -1))}
                className="w-11 h-11 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
                aria-label="Backspace digit"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DIAL_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDialValue((v) => v + key)}
                  className="h-11 rounded-xl bg-white/[0.03] hover:bg-white/[0.09] border border-white/[0.06] font-mono text-sm text-white transition-colors cursor-pointer"
                >
                  {key}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={!dialValue.trim()}
              onClick={() => {
                onStartCall(dialValue.trim(), dialValue.trim(), 'outgoing');
                setDialValue('');
              }}
              className="w-full h-11 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#33eb91] transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              Dial Number
            </button>
          </div>

          {/* Contacts Search & Directory */}
          <div className="pt-4 border-t border-white/[0.07] space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Search contacts..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white placeholder:text-slate-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddContact((s) => !s)}
                className="h-10 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            {showAddContact && (
              <form onSubmit={handleSaveContact} className="space-y-2 p-3 rounded-xl bg-[#131A25] border border-white/10">
                <input
                  type="text"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Full name"
                  className="w-full h-9 px-3 rounded-lg bg-[#080B10] border border-white/10 text-xs text-white"
                />
                <input
                  type="tel"
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  placeholder="Phone number"
                  className="w-full h-9 px-3 rounded-lg bg-[#080B10] border border-white/10 text-xs text-white font-mono"
                />
                <button
                  type="submit"
                  className="w-full h-9 rounded-lg bg-[#00E676] text-[#080B10] text-xs font-semibold cursor-pointer"
                >
                  Save Contact
                </button>
              </form>
            )}

            <div className="divide-y divide-white/[0.06] max-h-[210px] overflow-y-auto">
              {filteredContacts.map((contact) => (
                <div key={contact.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{contact.name}</p>
                    <p className="text-xs text-slate-400 tabular-nums truncate">
                      {contact.relationship} · {contact.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartCall(contact.name, contact.phone, 'outgoing')}
                    className="w-9 h-9 rounded-lg bg-white/[0.05] hover:bg-[#06281A] border border-white/10 hover:border-[#00E676]/40 flex items-center justify-center text-[#00E676] shrink-0 cursor-pointer"
                    aria-label={`Call ${contact.name}`}
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {filteredContacts.length === 0 && (
                <p className="text-xs text-slate-500 py-4 text-center">No matching contacts.</p>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Personal Morning Routine, Alarms & Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Morning Greeting Routine</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize what SENSOR AI speaks when you wake up or dismiss your morning alarm. Use <span className="font-mono text-slate-300">{'{name}'}</span> to insert your preferred name.
            </p>
          </div>

          <textarea
            rows={3}
            value={state.routine.greetingTemplate}
            onChange={(e) => onUpdateRoutine({greetingTemplate: e.target.value})}
            className="w-full p-3.5 rounded-xl bg-[#131A25] border border-white/10 text-sm text-white leading-relaxed focus:border-[#00E676]/50 focus:outline-none"
          />

          <div className="grid grid-cols-2 gap-3 text-sm">
            {(
              [
                ['includeTime', 'Current time & date'],
                ['includeBattery', 'Battery percentage'],
                ['includeReminders', 'Pending reminders'],
                ['includeEvents', 'Calendar events'],
                ['includeMotivation', 'Daily motivation'],
                ['includeWeatherNote', 'Weather (online only)'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] cursor-pointer hover:bg-white/[0.06]"
              >
                <input
                  type="checkbox"
                  checked={state.routine[key]}
                  onChange={(e) => onUpdateRoutine({[key]: e.target.checked})}
                  className="accent-[#00E676] w-4 h-4"
                />
                <span className="text-xs text-slate-200">{label}</span>
              </label>
            ))}
          </div>

          {/* Alarms */}
          <div className="pt-4 border-t border-white/[0.07] space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlarmClock className="w-4 h-4 text-[#00E676]" />
              Scheduled Alarms
            </h3>

            <form onSubmit={handleCreateAlarm} className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="time"
                value={newAlarmTime}
                onChange={(e) => setNewAlarmTime(e.target.value)}
                className="h-10 px-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white font-mono"
              />
              <input
                type="text"
                value={newAlarmLabel}
                onChange={(e) => setNewAlarmLabel(e.target.value)}
                placeholder="Alarm label"
                className="flex-1 min-w-[140px] h-10 px-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Add Alarm
              </button>
            </form>

            <div className="divide-y divide-white/[0.06]">
              {state.alarms.map((alarm) => (
                <div key={alarm.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-base font-mono font-semibold text-white tabular-nums">
                      {alarm.time}
                    </p>
                    <p className="text-xs text-slate-400">
                      {alarm.label} · {alarm.days.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleAlarm(alarm.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        alarm.enabled
                          ? 'bg-[#06281A] border-[#00E676]/50 text-[#00E676]'
                          : 'bg-white/[0.04] border-white/10 text-slate-400'
                      }`}
                    >
                      {alarm.enabled ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAlarm(alarm.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/[0.05] cursor-pointer"
                      aria-label={`Delete ${alarm.label}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Reminders & Events */}
        <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-white">Reminders & Daily Schedule</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Voice-searchable items included in your offline morning briefing.
            </p>
          </div>

          <form onSubmit={handleCreateReminder} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newReminderTitle}
              onChange={(e) => setNewReminderTitle(e.target.value)}
              placeholder="New reminder..."
              className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white placeholder:text-slate-500"
            />
            <input
              type="text"
              value={newReminderDue}
              onChange={(e) => setNewReminderDue(e.target.value)}
              placeholder="When"
              className="sm:w-36 h-10 px-3 rounded-xl bg-[#131A25] border border-white/10 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-[#00E676] text-[#080B10] text-xs font-semibold hover:bg-[#33eb91] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add
            </button>
          </form>

          <div className="divide-y divide-white/[0.06]">
            {state.reminders.map((rem) => (
              <div key={rem.id} className="flex items-start justify-between gap-3 py-3">
                <button
                  type="button"
                  onClick={() => onToggleReminder(rem.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  {rem.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#00E676] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm ${
                        rem.completed ? 'line-through text-slate-500' : 'text-white'
                      }`}
                    >
                      {rem.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {rem.dueTime} · {rem.category}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReminder(rem.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-white/[0.05] cursor-pointer shrink-0"
                  aria-label="Delete reminder"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/[0.07]">
            <h3 className="text-sm font-semibold text-white mb-3">Calendar Events</h3>
            <div className="divide-y divide-white/[0.06]">
              {state.events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="text-white font-medium">{ev.title}</p>
                    <p className="text-xs text-slate-400">{ev.location}</p>
                  </div>
                  <span className="text-xs font-mono text-[#00E676] tabular-nums">{ev.time}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
