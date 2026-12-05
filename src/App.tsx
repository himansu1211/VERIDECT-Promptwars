import { useEffect, useState } from 'react';
import {
  FileWarning,
  Moon,
  Phone,
  Shield,
  ShieldCheck,
  Sun,
  Type,
} from 'lucide-react';
import { NumberUpiCheckView } from './components/NumberUpiCheckView';
import { ProtectionShieldView } from './components/ProtectionShieldView';
import { ReportingGuideView } from './components/ReportingGuideView';
import { SpotStopAnalyzer } from './components/SpotStopAnalyzer';
import { useSpeech } from './hooks/useSpeech';
import { applyTheme, getInitialTheme, type ThemeMode } from './theme';

type TabId = 'analyzer' | 'shield' | 'lookup' | 'report';

export function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [activeTab, setActiveTab] = useState<TabId>('analyzer');
  const [seniorMode, setSeniorMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const { speak, stop, isSpeaking } = useSpeech();

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className={seniorMode ? 'senior-mode min-h-screen' : 'min-h-screen'}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0b111b]/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 flex items-center justify-center font-display font-bold text-lg shadow-sm">
              V
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white">
                  VERIDECT
                </span>
                <span className="hidden sm:inline-block text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  verify. detect. protect.
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                India Scam Spotter &amp; Shield · Runs locally in your browser
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSeniorMode((s) => !s)}
              aria-pressed={seniorMode}
              aria-label="Toggle larger text for easier reading"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                seniorMode
                  ? 'border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/60 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B]'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111927] dark:text-slate-200'
              }`}
              title="Toggle larger text for easier reading"
            >
              <Type className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{seniorMode ? 'Large Text: ON' : 'Large Text'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark or Light Mode"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111927] dark:text-slate-100 dark:hover:bg-slate-800 px-3 py-2 text-xs font-bold transition cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <a
              href="tel:1930"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] text-white dark:bg-[#F87171] dark:text-slate-950 px-3.5 py-2 text-xs font-bold hover:opacity-90 transition"
            >
              1930 Helpline
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero */}
        <section className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-3 py-1 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Spot the hook. Stop it before any money or OTP is lost.
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Pause, check, and <span className="gradient-text">protect yourself</span> in seconds.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
            Check suspicious SMS, WhatsApp messages, call recordings, live mic audio, phishing links, phone numbers, and UPI IDs—with instant steps for India.
          </p>
        </section>

        {/* Primary Navigation Tabs */}
        <nav className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {[
            { id: 'analyzer' as const, label: 'Spot & Stop Analyzer', icon: ShieldCheck },
            { id: 'shield' as const, label: 'Protection Shield & Log', icon: Shield },
            { id: 'lookup' as const, label: 'Number & UPI Check', icon: Phone },
            { id: 'report' as const, label: 'Where & How to Complain', icon: FileWarning },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Active View */}
        <div key={activeTab} className="animate-fade-in">
          {activeTab === 'analyzer' && (
            <SpotStopAnalyzer
              speak={speak}
              stopSpeech={stop}
              isSpeaking={isSpeaking}
              onToast={showToast}
            />
          )}
          {activeTab === 'shield' && <ProtectionShieldView onToast={showToast} />}
          {activeTab === 'lookup' && <NumberUpiCheckView onToast={showToast} />}
          {activeTab === 'report' && <ReportingGuideView />}
        </div>

        <footer className="pt-6 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <p>
            <b>VERIDECT</b> runs locally in your browser with heuristic &amp; Web Audio DSP checks. It does not guarantee detection of every new scam or replace official verification.
          </p>
          <p>
            For active financial fraud in India, call <b>1930</b> or report at <b>cybercrime.gov.in</b>. Report suspected scam calls/SMS/WhatsApp at <b>sancharsaathi.gov.in</b> (Chakshu).
          </p>
        </footer>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-slate-300 bg-slate-900 text-white dark:border-slate-700 dark:bg-slate-100 dark:text-slate-950 px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
