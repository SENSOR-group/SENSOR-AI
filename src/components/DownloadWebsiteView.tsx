import {useEffect, useState} from 'react';
import {
  Download,
  Smartphone,
  ShieldCheck,
  FolderArchive,
  CheckCircle2,
  XCircle,
  Moon,
  Sun,
  FileCode2,
  Info,
  Copy,
  Check,
} from 'lucide-react';
import type {AssistantTab} from '../types';
import {ANDROID_SOURCE_FILES} from '../lib/androidSourceBundle';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {SensorLogo} from './SensorLogo';

interface ApkStatus {
  available: boolean;
  filename: string;
  sizeBytes: number;
  updatedAt?: string;
  downloadUrl: string;
  reason?: string;
}

interface DownloadWebsiteViewProps {
  onNavigate: (tab: AssistantTab) => void;
  wakeLockActive: boolean;
  wakeLockSupported: boolean;
  onToggleWakeLock: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DownloadWebsiteView({
  onNavigate,
  wakeLockActive,
  wakeLockSupported,
  onToggleWakeLock,
}: DownloadWebsiteViewProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [apkStatus, setApkStatus] = useState<ApkStatus | null>(null);
  const [showBrowserGuide, setShowBrowserGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    fetch('/api/apk-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: ApkStatus | null) => {
        if (data) setApkStatus(data);
      })
      .catch(() => {
        setApkStatus(null);
      });
  }, []);

  const handleDownloadSourceBundle = () => {
    const bundle = ANDROID_SOURCE_FILES.map(
      (f) =>
        `================================================================\nFILE: ${f.path}\nDESC: ${f.description}\n================================================================\n\n${f.content}\n`,
    ).join('\n\n');
    const blob = new Blob([bundle], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SENSOR-AI-Android-Kotlin-Bundle.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadWorkflow = () => {
    const wf = ANDROID_SOURCE_FILES.find((f) => f.title === 'build-apk.yml');
    if (!wf) return;
    const blob = new Blob([wf.content], {type: 'text/yaml;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'build-apk.yml';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyShareUrl = () => {
    const url = `${window.location.origin}/download`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const comparisonRows = [
    {feature: 'Offline voice commands & TTS', pwa: true, apk: true},
    {feature: 'Cyber Mode terminal & log/URL triage', pwa: true, apk: true},
    {feature: 'Encrypted local memory vault (AES-256)', pwa: true, apk: true},
    {feature: 'Install to Android home screen', pwa: true, apk: true},
    {feature: 'Run with screen OFF (Foreground Service)', pwa: false, apk: true},
    {feature: 'Auto-start after phone reboot (BootReceiver)', pwa: false, apk: true},
    {feature: 'Physical LED flashlight & volume control', pwa: false, apk: true},
    {feature: 'Real system SMS / WhatsApp NotificationListener', pwa: false, apk: true},
  ];

  return (
    <div className="space-y-8">
      {/* Flagship Product Download Hero */}
      <section
        className="rounded-3xl border border-white/10 p-7 md:p-12 overflow-hidden relative"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(8,11,16,0.92) 0%, rgba(14,19,27,0.86) 55%, rgba(6,40,26,0.72) 100%), url('/src/assets/images/obsidian_grid_surface_1798587987385.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="max-w-3xl space-y-5">
          <div className="flex items-center gap-3">
            <SensorLogo size={38} />
            <span className="text-xs font-medium tracking-wide text-[#00E676]">
              SENSOR AI for Android · Intelligence. Security. Control.
            </span>
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight text-white leading-tight">
            Install SENSOR AI on your Android device
          </h1>

          <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-2xl">
            Get the instant offline-capable web app right now on Android Chrome, or deploy the native Kotlin APK with full screen-off background wake-word listening via <span className="font-mono text-white">SensorBackgroundService</span>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {apkStatus?.available ? (
              <a
                href={apkStatus.downloadUrl}
                download="SENSOR-AI-Android.apk"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm hover:bg-[#33eb91] transition-colors min-h-[48px] whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Download APK ({formatBytes(apkStatus.sizeBytes)})
              </a>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm hover:bg-[#33eb91] transition-colors min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                Install App Now (Offline PWA)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowBrowserGuide((v) => !v)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm hover:bg-[#33eb91] transition-colors min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                {isInstalled ? 'Installed on This Device' : 'Install on Android Browser'}
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadSourceBundle}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-white/15 bg-white/[0.05] text-white font-medium text-sm hover:bg-white/[0.1] transition-colors min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderArchive className="w-4 h-4 text-[#00E676]" />
              Download Android Source Bundle
            </button>

            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-white/12 bg-white/[0.03] text-slate-200 text-sm hover:bg-white/[0.08] transition-colors min-h-[48px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-4 h-4 text-[#00E676]" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Page Link
                </>
              )}
            </button>
          </div>

          {showBrowserGuide && !isInstalled && (
            <div className="rounded-xl border border-white/12 bg-[#080B10]/85 p-4 text-xs text-slate-300 leading-relaxed max-w-xl">
              {isIOS
                ? 'On iPhone/iPad Safari: tap Share, then select "Add to Home Screen" for fullscreen offline access.'
                : 'On Android Chrome: tap the three-dot menu in the top right and select "Add to Home screen" or "Install app".'}
            </div>
          )}
        </div>
      </section>

      {/* Honest APK Status & Cloud Build Option */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Native Android APK Package</h2>
              <p className="text-xs text-slate-400 mt-1">
                Direct download endpoint: <span className="font-mono text-slate-300">/download/sensor-ai.apk</span>
              </p>
            </div>
            <span
              className={`text-xs font-medium shrink-0 ${
                apkStatus?.available ? 'text-[#00E676]' : 'text-amber-300'
              }`}
            >
              {apkStatus?.available ? 'APK Ready' : 'Source Ready · Build Needed'}
            </span>
          </div>

          {apkStatus?.available ? (
            <div className="rounded-xl border border-[#00E676]/35 bg-[#06281A]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">{apkStatus.filename}</p>
                <p className="text-xs text-slate-300 tabular-nums mt-0.5">
                  Size: {formatBytes(apkStatus.sizeBytes)} · Uploaded{' '}
                  {apkStatus.updatedAt ? new Date(apkStatus.updatedAt).toLocaleDateString() : 'recently'}
                </p>
              </div>
              <a
                href={apkStatus.downloadUrl}
                download="SENSOR-AI-Android.apk"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-xs hover:bg-[#33eb91] whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Download APK
              </a>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.07] p-4 flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1.5 text-xs text-amber-100/90 leading-relaxed">
                <p className="font-semibold text-amber-100">
                  No compiled .apk binary is hosted here yet (we never serve a fake APK).
                </p>
                <p>
                  This cloud preview server runs Node.js without the Android SDK compiler. To generate a real installable APK without installing Android Studio locally, download the free GitHub Actions workflow below. Once you drop the built <span className="font-mono">sensor-ai.apk</span> into <span className="font-mono">public/downloads/sensor-ai.apk</span>, this page automatically turns into a live one-tap APK download site.
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadWorkflow}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-xs font-medium text-white cursor-pointer"
            >
              <FileCode2 className="w-4 h-4 text-[#00E676]" />
              Download build-apk.yml (GitHub CI)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('android')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Inspect All Kotlin Source Files
            </button>
          </div>
        </section>

        {/* Screen-Off Background Status & Wake Lock */}
        <section className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Moon className="w-5 h-5 text-[#00E676] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-semibold text-white">Screen-Off Background Mode</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Android browsers suspend microphones when the screen locks for privacy. True screen-off listening runs inside the native Kotlin <span className="font-mono text-slate-200">SensorBackgroundService.kt</span> using <span className="font-mono text-slate-200">FOREGROUND_SERVICE_MICROPHONE</span> and <span className="font-mono text-slate-200">PARTIAL_WAKE_LOCK</span>.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#131A25] p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white flex items-center gap-2">
                <Sun className="w-4 h-4 text-[#00E676]" />
                Keep Screen Awake (Web Mode)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                {wakeLockSupported
                  ? wakeLockActive
                    ? 'Active — screen stays on for hands-free listening'
                    : 'Prevents phone display sleep while SENSOR AI is open'
                  : 'Wake Lock API not supported in this browser'}
              </p>
            </div>
            <button
              type="button"
              disabled={!wakeLockSupported}
              onClick={onToggleWakeLock}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors shrink-0 min-h-[40px] disabled:opacity-40 cursor-pointer ${
                wakeLockActive
                  ? 'bg-[#00E676] text-[#080B10] border-[#00E676]'
                  : 'bg-white/[0.06] text-white border-white/15 hover:bg-white/[0.12]'
              }`}
            >
              {wakeLockActive ? 'On' : 'Enable'}
            </button>
          </div>

          <div className="text-xs text-slate-300 space-y-1.5 pt-2 border-t border-white/[0.07]">
            <p className="font-semibold text-white">Native Android background features added:</p>
            <p>• <span className="font-mono text-[#00E676]">SensorBackgroundService.kt</span> — persistent notification with Pause & Stop controls.</p>
            <p>• <span className="font-mono text-[#00E676]">BootReceiver.kt</span> — optional auto-start after device reboot.</p>
            <p>• <span className="font-mono text-[#00E676]">BatteryOptimizationHelper.kt</span> — official Doze exemption prompt.</p>
          </div>
        </section>
      </div>

      {/* Feature Comparison Table */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.07]">
          <h2 className="text-base font-semibold text-white">Web App (PWA) vs. Native Android APK</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07] text-xs text-slate-400">
                <th className="text-left font-medium px-6 py-3">Capability</th>
                <th className="text-center font-medium px-4 py-3 whitespace-nowrap">Offline Web App</th>
                <th className="text-center font-medium px-4 py-3 whitespace-nowrap text-[#00E676]">Native Android APK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {comparisonRows.map((row) => (
                <tr key={row.feature} className="hover:bg-white/[0.02]">
                  <td className="px-6 py-3 text-slate-200">{row.feature}</td>
                  <td className="px-4 py-3 text-center">
                    {row.pwa ? (
                      <CheckCircle2 className="w-4 h-4 text-[#00E676] inline-block" aria-label="Supported" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-600 inline-block" aria-label="Not supported in browser" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.apk ? (
                      <CheckCircle2 className="w-4 h-4 text-[#00E676] inline-block" aria-label="Supported" />
                    ) : (
                      <XCircle className="w-4 h-4 text-slate-600 inline-block" aria-label="Not supported" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Install Steps */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#00E676]" />
          <h2 className="text-lg font-semibold text-white">How to Install & Enable Screen-Off Mode on Android</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs leading-relaxed">
          {[
            {
              step: '01. Build the APK',
              body: 'Open the exported Kotlin files in Android Studio and run ./gradlew assembleDebug, or push them with build-apk.yml to GitHub to download a compiled app-debug.apk artifact.',
            },
            {
              step: '02. Install on Android',
              body: 'Transfer sensor-ai.apk to your phone (or host it in public/downloads/sensor-ai.apk on this server), tap it, and approve "Install unknown apps" for your browser or file manager.',
            },
            {
              step: '03. Grant Permissions',
              body: 'On first launch, allow Microphone, Notifications, and optional Contacts/Camera. Leave Notification Access off unless you explicitly want messages read aloud.',
            },
            {
              step: '04. Enable Screen-Off',
              body: 'Set Battery usage for SENSOR AI to "Unrestricted" so Android Doze never kills the service, then enable Background Mode for persistent wake-word readiness.',
            },
          ].map((item) => (
            <div key={item.step} className="space-y-1.5 border-t border-white/[0.08] pt-3">
              <h3 className="text-sm font-semibold text-white">{item.step}</h3>
              <p className="text-slate-400">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
