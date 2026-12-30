import {useState, useRef, useEffect} from 'react';
import {
  Terminal,
  ShieldAlert,
  ShieldCheck,
  BookOpen,
  Search,
  Download,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import type {SensorState, TerminalEntry} from '../types';
import type {BatterySnapshot} from '../lib/intentEngine';
import {
  CYBER_REFERENCE_DOCS,
  analyzeLogsLocally,
  analyzeUrlLocally,
  runCyberTerminalCommand,
  type LogAnalysisResult,
  type UrlAnalysisResult,
} from '../lib/cyberKnowledge';

interface CyberModeViewProps {
  state: SensorState;
  battery: BatterySnapshot;
  isBrowserOnline: boolean;
  serverAiReady: boolean;
}

type CyberSubTab = 'terminal' | 'analyzer' | 'audit' | 'library';

const SAMPLE_LOG = `2026-12-29 04:11:02 sshd[2410]: Failed password for invalid user admin from 203.0.113.45 port 51244 ssh2
2026-12-29 04:11:05 sshd[2410]: Failed password for root from 203.0.113.45 port 51248 ssh2
2026-12-29 04:11:09 sshd[2410]: Failed password for root from 203.0.113.45 port 51251 ssh2
2026-12-29 04:11:13 sshd[2410]: Failed password for invalid user oracle from 198.51.100.12 port 40822 ssh2
2026-12-29 04:12:41 nginx: 198.51.100.12 "GET /login?user=admin%27%20OR%201=1-- HTTP/1.1" 403
2026-12-29 04:12:55 nginx: 198.51.100.12 "GET /../../etc/passwd HTTP/1.1" 400`;

const SAMPLE_URL = 'http://paypa1-verify-account.secure-login.xyz/signin?redirect=update';

export function CyberModeView({
  state,
  battery,
  isBrowserOnline,
  serverAiReady,
}: CyberModeViewProps) {
  const [subTab, setSubTab] = useState<CyberSubTab>('terminal');
  const [termInput, setTermInput] = useState('');
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: 't0',
      type: 'success',
      timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
      text: `SENSOR AI Cyber Mode initialized for ${state.profile.ownerName}.\nAuthorized defensive operations only. Type "help" to inspect local commands.`,
    },
  ]);
  const termEndRef = useRef<HTMLDivElement | null>(null);

  // Analyzer state
  const [analyzerMode, setAnalyzerMode] = useState<'url' | 'logs'>('url');
  const [urlInput, setUrlInput] = useState(SAMPLE_URL);
  const [logInput, setLogInput] = useState(SAMPLE_LOG);
  const [urlResult, setUrlResult] = useState<UrlAnalysisResult | null>(() => analyzeUrlLocally(SAMPLE_URL));
  const [logResult, setLogResult] = useState<LogAnalysisResult | null>(() => analyzeLogsLocally(SAMPLE_LOG));
  const [onlineAnalysis, setOnlineAnalysis] = useState('');
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState('');

  // Library state
  const [docSearch, setDocSearch] = useState('');
  const [docCategory, setDocCategory] = useState<string>('All');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    termEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [entries.length]);

  const handleTerminalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = termInput.trim();
    if (!cmd) return;
    setTermInput('');

    const ts = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
    const res = await runCyberTerminalCommand(cmd, {
      ownerName: state.profile.ownerName,
      online: state.permissions.onlineAiEnabled && isBrowserOnline,
      privateMode: state.notificationSettings.privateMode,
      injectionShield: state.permissions.injectionShield,
      biometricGate: state.permissions.biometricGate,
      notificationEnabled: state.notificationSettings.enabled,
      batteryText: battery.level !== null ? `${battery.level}%` : 'unavailable in browser',
    });

    if (res.clear) {
      setEntries([]);
      return;
    }

    setEntries((prev) => [
      ...prev,
      {id: `tc-${Date.now()}`, type: 'command', text: cmd, timestamp: ts},
      {id: `to-${Date.now() + 1}`, type: res.type, text: res.output, timestamp: ts},
    ]);
  };

  const runDeepOnlineAnalysis = async () => {
    setOnlineLoading(true);
    setOnlineError('');
    setOnlineAnalysis('');
    try {
      const response = await fetch('/api/cyber/analyze', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          kind: analyzerMode,
          payload: analyzerMode === 'url' ? urlInput : logInput,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Online analysis failed.');
      }
      setOnlineAnalysis(data.analysis);
    } catch (err: unknown) {
      setOnlineError(err instanceof Error ? err.message : 'Unable to reach online AI analyst.');
    } finally {
      setOnlineLoading(false);
    }
  };

  const auditChecks = [
    {
      name: 'Transport Encryption (HTTPS)',
      passed: location.protocol === 'https:' || location.hostname === 'localhost',
      detail: location.protocol === 'https:' ? 'Secure HTTPS origin detected.' : 'Local development origin (enforce HTTPS in production).',
    },
    {
      name: 'Web Crypto API (AES-GCM & SHA-256)',
      passed: Boolean(crypto?.subtle),
      detail: crypto?.subtle ? 'Hardware-backed browser cryptography ready for encrypted exports.' : 'SubtleCrypto unavailable in this context.',
    },
    {
      name: 'Notification Reader Privacy Gate',
      passed: !state.notificationSettings.enabled || state.notificationSettings.privateMode,
      detail: !state.notificationSettings.enabled
        ? 'Notification access is OFF by default.'
        : state.notificationSettings.privateMode
          ? 'Reader active with Private Mode OTP masking enabled.'
          : 'Reader is active without Private Mode — sensitive codes could be spoken aloud.',
    },
    {
      name: 'Voice-Command Injection Shield',
      passed: state.permissions.injectionShield,
      detail: state.permissions.injectionShield
        ? 'Unsafe directive overrides and unauthorized data requests are blocked locally.'
        : 'Injection shield is turned off. Re-enable in Security & Memory.',
    },
    {
      name: 'Sensitive Action Confirmation Gate',
      passed: state.permissions.biometricGate,
      detail: state.permissions.biometricGate
        ? 'Calls and vault erasure require explicit confirmation.'
        : 'Actions execute immediately without confirmation prompt.',
    },
    {
      name: 'Offline-First Execution Posture',
      passed: !state.permissions.onlineAiEnabled,
      detail: !state.permissions.onlineAiEnabled
        ? 'Zero outbound AI calls; everything runs inside this device.'
        : 'Hybrid mode enabled; unmatched prompts can escalate to Online AI.',
    },
  ];

  const passedCount = auditChecks.filter((c) => c.passed).length;

  const downloadAuditReport = () => {
    const report = {
      generatedAt: new Date().toISOString(),
      product: 'SENSOR AI — Cyber Mode Security Audit',
      owner: state.profile.ownerName,
      passed: passedCount,
      total: auditChecks.length,
      checks: auditChecks,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sensor-ai-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const categories = ['All', 'Networking', 'Linux', 'Tools', 'Defense', 'Incident Response'];
  const filteredDocs = CYBER_REFERENCE_DOCS.filter((doc) => {
    const catMatch = docCategory === 'All' || doc.category === docCategory;
    const q = docSearch.toLowerCase();
    const textMatch =
      !q ||
      doc.title.toLowerCase().includes(q) ||
      doc.summary.toLowerCase().includes(q) ||
      doc.points.some((p) => p.toLowerCase().includes(q)) ||
      (doc.commands || []).some((c) => c.cmd.toLowerCase().includes(q));
    return catMatch && textMatch;
  });

  const canRunOnline = state.permissions.onlineAiEnabled && isBrowserOnline && serverAiReady;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            Cyber Mode
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Defensive cybersecurity terminal, offline phishing & log analyzer, posture audit, and ethical-hacking reference library. Authorized testing only.
          </p>
        </div>

        {/* Sub-navigation segmented buttons */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0E131B] border border-white/[0.08] overflow-x-auto max-w-full">
          {(
            [
              ['terminal', 'Terminal', Terminal],
              ['analyzer', 'Log & URL', ShieldAlert],
              ['audit', 'Device Audit', ShieldCheck],
              ['library', 'Reference', BookOpen],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === id
                  ? 'bg-[#00E676] text-[#080B10]'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Terminal */}
      {subTab === 'terminal' && (
        <section className="rounded-2xl border border-[#00E676]/25 bg-[#05080D] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-[#0B1017]">
            <span className="font-mono text-xs text-slate-300">
              sensor@local-vault:~$ defensive-shell
            </span>
            <div className="flex items-center gap-2 overflow-x-auto">
              {['help', 'status', 'scan local', 'ports', 'hash sensor'].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  onClick={() => setTermInput(quick)}
                  className="font-mono text-[11px] px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-[#06281A] text-slate-300 hover:text-[#00E676] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {quick}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 font-mono text-xs md:text-[13px] leading-relaxed space-y-4 min-h-[360px] max-h-[460px] overflow-y-auto">
            {entries.map((entry) => (
              <div key={entry.id}>
                {entry.type === 'command' ? (
                  <div className="text-[#00E676]">
                    <span className="text-slate-500 mr-2 tabular-nums">[{entry.timestamp}]</span>
                    <span className="text-slate-400 mr-1.5">$</span>
                    <span>{entry.text}</span>
                  </div>
                ) : (
                  <pre
                    className={`whitespace-pre-wrap break-words font-mono ${
                      entry.type === 'warning'
                        ? 'text-amber-300'
                        : entry.type === 'success'
                          ? 'text-emerald-300'
                          : 'text-slate-200'
                    }`}
                  >
                    {entry.text}
                  </pre>
                )}
              </div>
            ))}
            <div ref={termEndRef} />
          </div>

          <form
            onSubmit={handleTerminalSubmit}
            className="flex items-center gap-2 px-4 py-3 border-t border-white/[0.08] bg-[#0B1017]"
          >
            <span className="font-mono text-xs text-[#00E676] shrink-0">$</span>
            <input
              type="text"
              value={termInput}
              onChange={(e) => setTermInput(e.target.value)}
              placeholder='Enter command (e.g. "nmap 192.168.1.0/24", "checkurl http://...", "hash text")'
              className="flex-1 min-w-0 bg-transparent font-mono text-xs md:text-sm text-white placeholder:text-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#00E676] text-[#080B10] font-semibold text-xs hover:bg-[#33eb91] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Run
            </button>
          </form>
        </section>
      )}

      {/* 2. Log & URL Analyzer */}
      {subTab === 'analyzer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAnalyzerMode('url');
                  setOnlineAnalysis('');
                  setOnlineError('');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                  analyzerMode === 'url'
                    ? 'bg-[#00E676] text-[#080B10]'
                    : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                }`}
              >
                URL / Phishing Check
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnalyzerMode('logs');
                  setOnlineAnalysis('');
                  setOnlineError('');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                  analyzerMode === 'logs'
                    ? 'bg-[#00E676] text-[#080B10]'
                    : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                }`}
              >
                Security Log Triage
              </button>
            </div>

            {analyzerMode === 'url' ? (
              <>
                <label className="block text-xs text-slate-400">
                  Paste suspicious URL (inspected locally — never fetched or opened)
                </label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#131A25] border border-white/10 font-mono text-xs text-white"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setUrlResult(analyzeUrlLocally(urlInput))}
                    className="px-4 py-2.5 rounded-xl bg-[#00E676] text-[#080B10] text-xs font-semibold hover:bg-[#33eb91] cursor-pointer"
                  >
                    Inspect Offline
                  </button>
                  <button
                    type="button"
                    disabled={!canRunOnline || onlineLoading}
                    onClick={runDeepOnlineAnalysis}
                    title={canRunOnline ? 'Escalate to Online Gemini AI analyst' : 'Enable Online AI in header to run deep analysis'}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-white hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#00E676]" />
                    {onlineLoading ? 'Analyzing...' : 'Deep Online Analysis'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <label className="block text-xs text-slate-400">
                  Paste auth, SSH, Nginx, or firewall log lines (parsed locally)
                </label>
                <textarea
                  rows={8}
                  value={logInput}
                  onChange={(e) => setLogInput(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-[#131A25] border border-white/10 font-mono text-xs text-white leading-relaxed"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setLogResult(analyzeLogsLocally(logInput))}
                    className="px-4 py-2.5 rounded-xl bg-[#00E676] text-[#080B10] text-xs font-semibold hover:bg-[#33eb91] cursor-pointer"
                  >
                    Parse Logs Offline
                  </button>
                  <button
                    type="button"
                    disabled={!canRunOnline || onlineLoading}
                    onClick={runDeepOnlineAnalysis}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.06] border border-white/12 text-xs font-medium text-white hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#00E676]" />
                    {onlineLoading ? 'Analyzing...' : 'Deep Online Analysis'}
                  </button>
                </div>
              </>
            )}
            {!canRunOnline && (
              <p className="text-xs text-slate-500">
                Deep online analysis is optional. Toggle Online AI in the top bar when you want cloud-assisted triage.
              </p>
            )}
          </section>

          <section className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5">
            {analyzerMode === 'url' && urlResult && (
              <>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                  <div>
                    <p className="text-xs text-slate-400">Heuristic Risk Assessment</p>
                    <h2
                      className={`text-xl font-semibold mt-0.5 ${
                        urlResult.riskLevel === 'High'
                          ? 'text-red-400'
                          : urlResult.riskLevel === 'Medium'
                            ? 'text-amber-300'
                            : 'text-[#00E676]'
                      }`}
                    >
                      {urlResult.riskLevel} Risk
                    </h2>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-mono font-semibold text-white tabular-nums">
                      {urlResult.score}/100
                    </div>
                    <div className="text-xs text-slate-400">Signal index</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-white">Observed Indicators</h3>
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {urlResult.indicators.map((ind, i) => (
                      <li key={i} className="leading-relaxed">
                        • {ind}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/[0.07]">
                  <h3 className="text-xs font-semibold text-white">Recommended Actions</h3>
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {urlResult.recommendations.map((rec, i) => (
                      <li key={i} className="leading-relaxed">
                        • {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {analyzerMode === 'logs' && logResult && (
              <>
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                  <div>
                    <p className="text-xs text-slate-400">Offline Log Summary</p>
                    <h2
                      className={`text-xl font-semibold mt-0.5 ${
                        logResult.riskLevel === 'High'
                          ? 'text-red-400'
                          : logResult.riskLevel === 'Medium'
                            ? 'text-amber-300'
                            : 'text-[#00E676]'
                      }`}
                    >
                      {logResult.riskLevel} Severity
                    </h2>
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {logResult.lineCount} log line{logResult.lineCount === 1 ? '' : 's'}
                  </div>
                </div>

                <div className="space-y-3">
                  {logResult.findings.map((f, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                    >
                      <p
                        className={`text-sm font-semibold ${
                          f.severity === 'critical'
                            ? 'text-red-400'
                            : f.severity === 'warning'
                              ? 'text-amber-300'
                              : 'text-[#00E676]'
                        }`}
                      >
                        {f.title}
                      </p>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{f.detail}</p>
                    </div>
                  ))}
                </div>

                {logResult.topIps.length > 0 && (
                  <div className="pt-3 border-t border-white/[0.07]">
                    <h3 className="text-xs font-semibold text-white mb-2">Source IP Frequency</h3>
                    <div className="divide-y divide-white/[0.06]">
                      {logResult.topIps.map((row) => (
                        <div key={row.ip} className="flex items-center justify-between py-2 font-mono text-xs">
                          <span className="text-slate-200">{row.ip}</span>
                          <span className="text-[#00E676] tabular-nums">{row.count} hit{row.count === 1 ? '' : 's'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {onlineError && (
              <p className="text-xs text-red-400 pt-3 border-t border-white/[0.07]">{onlineError}</p>
            )}
            {onlineAnalysis && (
              <div className="pt-4 border-t border-white/[0.07] space-y-2">
                <h3 className="text-xs font-semibold text-[#00E676]">Online AI Deep Analysis</h3>
                <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {onlineAnalysis}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* 3. Device Security Audit */}
      {subTab === 'audit' && (
        <section className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Local Security Posture Checks</h2>
              <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                {passedCount} of {auditChecks.length} defensive controls verified on this session
              </p>
            </div>
            <button
              type="button"
              onClick={downloadAuditReport}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#00E676]" />
              Export Audit JSON
            </button>
          </div>

          <div className="divide-y divide-white/[0.07]">
            {auditChecks.map((check) => (
              <div key={check.name} className="flex items-start justify-between gap-4 py-4">
                <div className="flex items-start gap-3">
                  {check.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-[#00E676] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-white">{check.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{check.detail}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-medium shrink-0 ${
                    check.passed ? 'text-[#00E676]' : 'text-amber-300'
                  }`}
                >
                  {check.passed ? 'Verified' : 'Review'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Offline Reference Library */}
      {subTab === 'library' && (
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search offline guides (Nmap, DNS, Wireshark, Linux...)"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#0E131B] border border-white/10 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDocCategory(cat)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    docCategory === cat
                      ? 'bg-[#00E676] text-[#080B10]'
                      : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredDocs.map((doc) => (
              <article key={doc.id} className="glass-panel rounded-2xl p-6 space-y-4">
                <div>
                  <p className="text-xs text-[#00E676] font-medium">{doc.category}</p>
                  <h3 className="text-lg font-semibold text-white mt-1">{doc.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{doc.summary}</p>
                </div>

                <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
                  {doc.points.map((pt, i) => (
                    <li key={i}>• {pt}</li>
                  ))}
                </ul>

                {doc.commands && (
                  <div className="pt-3 border-t border-white/[0.07] space-y-2">
                    {doc.commands.map((c) => (
                      <div
                        key={c.cmd}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#080B10] border border-white/[0.07]"
                      >
                        <div className="min-w-0">
                          <code className="block font-mono text-xs text-[#00E676] truncate">
                            {c.cmd}
                          </code>
                          <span className="block text-[11px] text-slate-400 truncate mt-0.5">
                            {c.desc}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(c.cmd).catch(() => {});
                            setCopiedCmd(c.cmd);
                            setTimeout(() => setCopiedCmd(null), 1400);
                          }}
                          className="p-2 text-slate-400 hover:text-white shrink-0 cursor-pointer"
                          aria-label={`Copy ${c.cmd}`}
                        >
                          {copiedCmd === c.cmd ? (
                            <Check className="w-3.5 h-3.5 text-[#00E676]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
