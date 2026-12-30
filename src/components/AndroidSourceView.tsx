import {useState} from 'react';
import {Copy, Check, Download, FileCode2, FolderArchive} from 'lucide-react';
import {ANDROID_SOURCE_FILES} from '../lib/androidSourceBundle';

export function AndroidSourceView() {
  const [selectedPath, setSelectedPath] = useState(ANDROID_SOURCE_FILES[0].path);
  const [copied, setCopied] = useState(false);

  const activeFile =
    ANDROID_SOURCE_FILES.find((f) => f.path === selectedPath) || ANDROID_SOURCE_FILES[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(activeFile.content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([activeFile.content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.title;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBundle = () => {
    const bundle = ANDROID_SOURCE_FILES.map(
      (f) => `================================================================\nFILE: ${f.path}\nDESC: ${f.description}\n================================================================\n\n${f.content}\n`,
    ).join('\n\n');
    const blob = new Blob([bundle], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SENSOR-AI-Android-Kotlin-Bundle.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section
        className="rounded-2xl border border-white/10 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(8,11,16,0.92) 0%, rgba(14,19,27,0.82) 100%), url('/src/assets/images/obsidian_grid_surface_1798587987385.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="max-w-2xl">
          <p className="text-xs text-[#00E676] font-medium mb-2">
            Native Android 10+ · Kotlin & Jetpack Compose
          </p>
          <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">
            Android Source Code & APK Build Guide
          </h1>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">
            This live preview runs as an interactive offline-first web app. Inspect, copy, or export the companion native Android Kotlin source files and step-by-step APK build instructions below to compile on Android Studio.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadBundle}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#00E676] text-[#080B10] font-semibold text-sm hover:bg-[#33eb91] transition-colors whitespace-nowrap shrink-0 min-h-[46px] cursor-pointer"
        >
          <FolderArchive className="w-4 h-4" />
          Download Full Source Bundle
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* File Explorer */}
        <aside className="lg:col-span-4 glass-panel rounded-2xl p-4 space-y-1.5">
          <div className="px-2 pb-2 border-b border-white/[0.07] mb-2">
            <h2 className="text-sm font-semibold text-white">Project Files</h2>
            <p className="text-xs text-slate-400">
              {ANDROID_SOURCE_FILES.length} source & build artifacts
            </p>
          </div>
          {ANDROID_SOURCE_FILES.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full flex items-start gap-2.5 p-3 rounded-xl text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#06281A] border border-[#00E676]/45 text-white'
                    : 'border border-transparent hover:bg-white/[0.05] text-slate-300'
                }`}
              >
                <FileCode2
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    active ? 'text-[#00E676]' : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-mono font-medium truncate">{file.title}</div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    {file.category} · {file.language}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Source Viewer */}
        <section className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#05080D] overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] bg-[#0B1017]">
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#00E676] truncate">{activeFile.path}</p>
              <p className="text-xs text-slate-400 mt-0.5">{activeFile.description}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-white cursor-pointer"
              >
                {copied ? (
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
              <button
                type="button"
                onClick={handleDownloadSingle}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Save File
              </button>
            </div>
          </div>

          <pre className="p-5 font-mono text-xs leading-relaxed text-slate-200 overflow-x-auto max-h-[580px] overflow-y-auto">
            <code>{activeFile.content}</code>
          </pre>
        </section>
      </div>
    </div>
  );
}
