import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  MessageSquareWarning,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { analyzeAudioBlob, generateDemoAudioWavBlob } from '../engines/audioAnalyzer';
import { checkSingleLink, type LinkCheckReport } from '../engines/linkChecker';
import { analyzeScamText, redactSensitiveData } from '../engines/scamEngine';
import { PANIC_SCENARIOS, SAMPLE_MESSAGE_PRESETS } from '../engines/scenarios';
import type { AcousticAnalysisResult, ScamAnalysisResult } from '../engines/types';
import { RiskBadge } from './RiskBadge';

type AnalyzerMode = 'message' | 'audio' | 'link';
type ScriptCategory =
  | 'auto'
  | 'otp'
  | 'link'
  | 'deepfake'
  | 'digital_arrest'
  | 'kyc_bank';

interface Props {
  speak: (text: string) => void;
  stopSpeech: () => void;
  isSpeaking: boolean;
  onToast: (msg: string) => void;
}

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
}

const CATEGORY_OPTIONS: Array<{ id: ScriptCategory; label: string }> = [
  { id: 'auto', label: 'Auto-Detect Scam Type' },
  { id: 'otp', label: 'OTP / UPI PIN Scam' },
  { id: 'link', label: 'Phishing Link / APK' },
  { id: 'deepfake', label: 'AI Voice / Video Deepfake Call' },
  { id: 'digital_arrest', label: 'Digital Arrest / Police / CBI' },
  { id: 'kyc_bank', label: 'KYC / Bank / Utility Freeze' },
];

export const SpotStopAnalyzer: React.FC<Props> = ({
  speak,
  stopSpeech,
  isSpeaking,
  onToast,
}) => {
  const [mode, setMode] = useState<AnalyzerMode>('message');
  const [selectedCategory, setSelectedCategory] = useState<ScriptCategory>('auto');

  // Message & Script state
  const [message, setMessage] = useState('');
  const [msgResult, setMsgResult] = useState<ScamAnalysisResult | null>(null);

  // Voice & Audio state
  const [isRecording, setIsRecording] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioName, setAudioName] = useState('');
  const [isAnalyzingAudio, setIsAnalyzingAudio] = useState(false);
  const [acousticResult, setAcousticResult] = useState<AcousticAnalysisResult | null>(null);
  const [audioTextResult, setAudioTextResult] = useState<ScamAnalysisResult | null>(null);

  // Link Checker state
  const [linkInput, setLinkInput] = useState('');
  const [linkReport, setLinkReport] = useState<LinkCheckReport | null>(null);

  // Quick call-panic strip
  const [activePanicId, setActivePanicId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const latestTranscriptRef = useRef('');

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleAnalyzeMessage = (raw?: string) => {
    const text = (raw ?? message).trim();
    if (!text) {
      onToast('Paste an SMS, WhatsApp message, or call script first.');
      return;
    }
    setMsgResult(analyzeScamText(text));
  };

  const handleTextFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = (await file.text()).slice(0, 6000);
    setMessage(text);
    setMsgResult(analyzeScamText(text));
    onToast(`Loaded and analyzed ${file.name}`);
    e.target.value = '';
  };

  const handleLinkCheck = (raw?: string) => {
    const target = (raw ?? linkInput).trim();
    if (!target) {
      onToast('Paste or enter a URL to check.');
      return;
    }
    setLinkReport(checkSingleLink(target));
  };

  const handleLinkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const txt = (await file.text()).trim();
    const firstLine = txt.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
    const match = firstLine.match(/https?:\/\/\S+|www\.\S+/i)?.[0] || firstLine;
    setLinkInput(match);
    setLinkReport(checkSingleLink(match));
    onToast(`Checked link from ${file.name}`);
    e.target.value = '';
  };

  const processAudioBlob = async (blob: Blob, label: string, spokenText?: string) => {
    setIsAnalyzingAudio(true);
    setAudioName(label);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(blob));
    try {
      const acoustic = await analyzeAudioBlob(blob);
      setAcousticResult(acoustic);
      if (spokenText && spokenText.trim()) {
        setAudioTextResult(analyzeScamText(spokenText));
      } else {
        setAudioTextResult(null);
      }
      onToast('Voice & acoustic check complete.');
    } catch {
      onToast('Could not decode this audio file. Please try WAV, MP3, OGG, M4A, or WEBM.');
    } finally {
      setIsAnalyzingAudio(false);
    }
  };

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      latestTranscriptRef.current = '';
      setLiveTranscript('');
      setAcousticResult(null);
      setAudioTextResult(null);

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = Math.abs(data[i] - 128) / 128;
          if (v > peak) peak = v;
        }
        setMicLevel(Math.min(100, Math.round(peak * 180)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        await processAudioBlob(blob, 'Live Microphone Recording', latestTranscriptRef.current);
      };
      recorder.start();

      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecLike;
        webkitSpeechRecognition?: new () => SpeechRecLike;
      };
      const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = 'en-IN';
        rec.onresult = (ev) => {
          let full = '';
          for (let i = 0; i < ev.results.length; i++) {
            full += ev.results[i][0].transcript + ' ';
          }
          const clean = full.trim();
          latestTranscriptRef.current = clean;
          setLiveTranscript(clean);
          if (clean.length > 8) setAudioTextResult(analyzeScamText(clean));
        };
        rec.onerror = () => {};
        rec.start();
        recognitionRef.current = rec;
      }

      setIsRecording(true);
      onToast('Recording started. Speak or put your suspicious call on speaker.');
    } catch {
      onToast('Microphone access unavailable. Please allow mic permissions or upload an audio file.');
    }
  };

  const stopMic = () => {
    setIsRecording(false);
    setMicLevel(0);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const runDemoAudio = async (type: 'synthetic_robocall' | 'natural_like') => {
    const blob = generateDemoAudioWavBlob(type);
    const sampleSpeech =
      type === 'synthetic_robocall'
        ? 'This is Mumbai Cyber Crime Cell. Your Aadhaar parcel is seized. You are under digital arrest. Stay on the video call and transfer Rs 50,000 to RBI verification safe account.'
        : 'Hi Mom, I reached home safely and picked up groceries. Call me back whenever you are free.';
    latestTranscriptRef.current = sampleSpeech;
    setLiveTranscript(sampleSpeech);
    await processAudioBlob(
      blob,
      type === 'synthetic_robocall' ? 'Demo: Synthetic Robocall Audio' : 'Demo: Natural Speech Audio',
      sampleSpeech
    );
  };

  const renderHighlighted = (text: string, res: ScamAnalysisResult) => {
    if (!res.highlightSpans.length) {
      return <p className="text-sm leading-relaxed whitespace-pre-wrap">{text}</p>;
    }
    const out: React.ReactNode[] = [];
    let cursor = 0;
    res.highlightSpans.forEach((span, idx) => {
      if (span.start > cursor) out.push(<span key={`p-${idx}`}>{text.slice(cursor, span.start)}</span>);
      out.push(
        <mark
          key={`m-${idx}`}
          title={span.label}
          className={
            span.severity === 'HIGH'
              ? 'rounded px-1 py-0.5 font-semibold bg-[#DC2626]/15 text-[#991B1B] border-b-2 border-[#DC2626] dark:bg-[#F87171]/25 dark:text-[#FECACA] dark:border-[#F87171]'
              : 'rounded px-1 py-0.5 font-semibold bg-amber-200/60 text-amber-950 border-b-2 border-amber-500 dark:bg-amber-400/25 dark:text-amber-100'
          }
        >
          {text.slice(span.start, span.end)}
        </mark>
      );
      cursor = span.end;
    });
    if (cursor < text.length) out.push(<span key="tail">{text.slice(cursor)}</span>);
    return <p className="text-sm leading-relaxed whitespace-pre-wrap">{out}</p>;
  };

  const activePanic = PANIC_SCENARIOS.find((s) => s.id === activePanicId) || null;

  return (
    <div className="space-y-6">
      {/* Quick "On a Suspicious Call Right Now?" Calm Triage Strip */}
      <div className="rounded-2xl border border-[#DC2626]/30 bg-red-50/70 dark:border-[#F87171]/30 dark:bg-[#1a1116] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <PhoneOff className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
            <span className="text-xs sm:text-sm font-bold text-[#991B1B] dark:text-[#FCA5A5]">
              On a stressful call right now? Tap what they’re saying for instant advice:
            </span>
          </div>
          {activePanic && (
            <button
              type="button"
              onClick={() =>
                isSpeaking ? stopSpeech() : speak(activePanic.readAloudScript)
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] text-white dark:bg-[#F87171] dark:text-slate-950 px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {isSpeaking ? 'Stop Voice' : 'Read Aloud'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {PANIC_SCENARIOS.map((sc) => {
            const open = activePanicId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActivePanicId(open ? null : sc.id)}
                className={`text-left rounded-xl border px-3 py-2.5 text-xs transition cursor-pointer ${
                  open
                    ? 'border-[#DC2626] bg-white dark:border-[#F87171] dark:bg-[#24141b] shadow-sm'
                    : 'border-slate-200 bg-white/80 hover:border-[#DC2626]/50 dark:border-slate-700/80 dark:bg-[#111927]/80 dark:hover:border-[#F87171]/50'
                }`}
              >
                <div className="font-bold text-slate-900 dark:text-white">{sc.shortTitle}</div>
                <div className="text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                  {sc.callerClaim}
                </div>
              </button>
            );
          })}
        </div>

        {activePanic && (
          <div className="mt-3 rounded-xl border border-[#DC2626]/35 bg-white dark:border-[#F87171]/35 dark:bg-[#121824] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm sm:text-base text-[#DC2626] dark:text-[#F87171]">
                {activePanic.verdictHeadline}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(activePanic.hangUpScript);
                  onToast('Safe hang-up script copied.');
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Copy Hang-Up Script
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {activePanic.realityCheck}
            </p>
            <div className="text-xs text-slate-800 dark:text-slate-200 font-medium bg-slate-100 dark:bg-slate-800/70 rounded-lg p-2.5">
              <b>Say &amp; Hang Up:</b> “{activePanic.hangUpScript}”
            </div>
          </div>
        )}
      </div>

      {/* 3-Mode Selector */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'message' as const, label: '1. Message & Call Script Checker', icon: MessageSquareWarning },
          { id: 'audio' as const, label: '2. Voice & Call Audio Identifier', icon: Mic },
          { id: 'link' as const, label: '3. Link / URL Checker', icon: Link2 },
        ].map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121a28] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* MODE 1: MESSAGE & CALL SCRIPT CHECKER */}
      {mode === 'message' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Paste SMS, WhatsApp, or Call Transcript
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Detects OTP theft, KYC threats, digital arrest, AI voice-clone scripts, and hidden phishing links.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload .txt
                <input type="file" accept=".txt,.eml,.csv,.log" onChange={handleTextFileUpload} className="hidden" />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Scam Category Focus
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as ScriptCategory)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-slate-500"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Quick Indian test examples:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_MESSAGE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setMessage(p.text);
                      handleAnalyzeMessage(p.text);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer transition ${
                      p.id === 'preset-safe-msg'
                        ? 'border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B]'
                        : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b111b] dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Paste the SMS, WhatsApp forward, or what the caller is saying..."
              className="w-full h-44 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-slate-500 leading-relaxed"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAnalyzeMessage()}
                className="rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-5 py-2.5 text-sm font-bold hover:opacity-90 cursor-pointer"
              >
                Verify &amp; Detect →
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!message.trim()) return;
                  const cleaned = redactSensitiveData(message);
                  setMessage(cleaned);
                  handleAnalyzeMessage(cleaned);
                  onToast('Personal phone/PAN/Aadhaar numbers masked.');
                }}
                className="rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Mask Personal Numbers
              </button>
              <button
                type="button"
                onClick={() => {
                  setMessage('');
                  setMsgResult(null);
                }}
                className="rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 shadow-sm">
            {!msgResult ? (
              <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-4">
                <ShieldCheck className="w-10 h-10 text-slate-400 mb-3" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Verdict &amp; Explanation Ready
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-sm">
                  Paste any message or pick a preset to see the Red (Scam) or Pista Green (Safe) verdict, detected signals, and immediate next steps.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Bold Verdict Banner */}
                <div
                  className={`rounded-xl border p-4 ${
                    msgResult.riskLevel === 'HIGH'
                      ? 'border-[#DC2626] bg-red-50 dark:border-[#F87171]/60 dark:bg-[#F87171]/12'
                      : msgResult.riskLevel === 'MEDIUM'
                        ? 'border-amber-500 bg-amber-50 dark:border-amber-400/50 dark:bg-amber-400/12'
                        : 'border-[#7BC459] bg-[#EBF7E3] dark:border-[#8ED46A]/60 dark:bg-[rgba(142,212,106,0.14)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <RiskBadge
                      level={msgResult.riskLevel}
                      labelOverride={
                        msgResult.riskLevel === 'HIGH'
                          ? 'SCAM / SPAM DETECTED'
                          : msgResult.riskLevel === 'MEDIUM'
                            ? 'CAUTION · VERIFY FIRST'
                            : 'SAFE / LOW RISK'
                      }
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Risk: {msgResult.riskScore}/100
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          isSpeaking ? stopSpeech() : speak(msgResult.readAloudText)
                        }
                        className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white/80 dark:bg-slate-900/60 p-1.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                        title="Read verdict aloud"
                      >
                        {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <h3
                    className={`text-lg font-bold mt-2 ${
                      msgResult.riskLevel === 'HIGH'
                        ? 'text-[#DC2626] dark:text-[#F87171]'
                        : msgResult.riskLevel === 'MEDIUM'
                          ? 'text-amber-900 dark:text-amber-200'
                          : 'text-[#285A14] dark:text-[#A9E58B]'
                    }`}
                  >
                    {msgResult.headline}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                    {msgResult.calmSummary}
                  </p>
                </div>

                {/* Highlighted Text */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-3.5 text-slate-800 dark:text-slate-200">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Analyzed Text (Highlighted Triggers)
                  </div>
                  {renderHighlighted(message, msgResult)}
                </div>

                {/* Why This Is a Scam / Detected Signals */}
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    {msgResult.riskLevel === 'LOW'
                      ? 'Verification Checks'
                      : `Why This Is a Scam · Detected Signals (${msgResult.signals.length + msgResult.urlAudits.length})`}
                  </div>
                  {msgResult.signals.length === 0 && msgResult.urlAudits.length === 0 ? (
                    <div className="rounded-xl border border-[#7BC459] bg-[#EBF7E3] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] p-3 text-xs text-[#285A14] dark:text-[#A9E58B]">
                      No known OTP, KYC, digital arrest, or phishing triggers detected. Always double-check unexpected requests through official apps.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {msgResult.signals.map((s) => (
                        <li
                          key={s.id}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-3 text-xs flex gap-2.5"
                        >
                          <AlertOctagon className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{s.label}</div>
                            <div className="text-slate-600 dark:text-slate-400 mt-0.5">{s.explanation}</div>
                          </div>
                        </li>
                      ))}
                      {msgResult.urlAudits.map((u, idx) => (
                        <li
                          key={`u-${idx}`}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-slate-900 dark:text-white break-all flex items-center gap-1">
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              {u.rawUrl}
                            </span>
                            <RiskBadge level={u.risk} labelOverride={u.risk} />
                          </div>
                          <p className="text-slate-600 dark:text-slate-400">{u.reasons[0]}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* What to Do Right Now */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-3.5 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    What to Do Right Now
                  </div>
                  {msgResult.actionSteps.map((step, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5EA83C] dark:text-[#8ED46A] shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: VOICE & CALL AUDIO IDENTIFIER */}
      {mode === 'audio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-4 shadow-sm">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Voice &amp; Call Audio Identifier
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Speak directly into your mic (or hold a call on speaker) OR upload any audio recording (.mp3, .wav, .m4a, .ogg). Runs browser speech transcription (when supported) + Web Audio FFT spectral/cadence analysis.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startMic}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-4 py-3 text-sm font-bold cursor-pointer"
                >
                  <Mic className="w-4 h-4" /> Record via Microphone
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopMic}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#DC2626] text-white px-4 py-3 text-sm font-bold animate-pulse cursor-pointer"
                >
                  <MicOff className="w-4 h-4" /> Stop &amp; Analyze Audio
                </button>
              )}

              <label className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer">
                <Upload className="w-4 h-4" /> Upload Audio File
                <input
                  type="file"
                  accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    await processAudioBlob(file, file.name, liveTranscript);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {isRecording && (
              <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] p-3 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Listening via microphone…</span>
                  <span>{micLevel}% level</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#DC2626] dark:bg-[#F87171] transition-all duration-75"
                    style={{ width: `${Math.max(5, micLevel)}%` }}
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Live Speech / Call Transcript (editable)
              </label>
              <textarea
                value={liveTranscript}
                onChange={(e) => {
                  latestTranscriptRef.current = e.target.value;
                  setLiveTranscript(e.target.value);
                  if (e.target.value.trim().length > 8) {
                    setAudioTextResult(analyzeScamText(e.target.value));
                  } else {
                    setAudioTextResult(null);
                  }
                }}
                placeholder="Live transcription appears here as you speak (or paste what was said on the call)..."
                className="w-full h-28 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] p-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Test with built-in WAV samples (runs real browser FFT + NLP):
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => runDemoAudio('synthetic_robocall')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DC2626]/40 bg-red-50 text-[#DC2626] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#F87171] px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Test Synthetic Scam Call
                </button>
                <button
                  type="button"
                  onClick={() => runDemoAudio('natural_like')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-3 py-1.5 text-xs font-bold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" /> Test Natural Speech
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 shadow-sm">
            {isAnalyzingAudio ? (
              <div className="h-full min-h-[280px] flex flex-col items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-slate-900 dark:border-white border-t-transparent animate-spin mb-3" />
                <p className="text-sm font-semibold">Analyzing audio waveform &amp; speech…</p>
              </div>
            ) : !acousticResult && !audioTextResult ? (
              <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-4">
                <Mic className="w-10 h-10 text-slate-400 mb-3" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Voice &amp; Deepfake Indicator Results
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-sm">
                  Record via microphone, upload an audio file, or run one of the demo WAV samples to inspect waveform peaks, duration, synthetic voice heuristics, and spoken scam triggers.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {audioTextResult && (
                  <div
                    className={`rounded-xl border p-4 space-y-1.5 ${
                      audioTextResult.riskLevel === 'HIGH'
                        ? 'border-[#DC2626] bg-red-50 dark:border-[#F87171]/60 dark:bg-[#F87171]/12'
                        : audioTextResult.riskLevel === 'MEDIUM'
                          ? 'border-amber-500 bg-amber-50 dark:border-amber-400/50 dark:bg-amber-400/12'
                          : 'border-[#7BC459] bg-[#EBF7E3] dark:border-[#8ED46A]/60 dark:bg-[rgba(142,212,106,0.14)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Transcript Scam Analysis
                      </span>
                      <RiskBadge level={audioTextResult.riskLevel} />
                    </div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {audioTextResult.headline}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">
                      {audioTextResult.calmSummary}
                    </p>
                  </div>
                )}

                {acousticResult && (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                          {audioName} · {acousticResult.durationSec.toFixed(1)}s
                        </div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {acousticResult.headline}
                        </div>
                      </div>
                      <RiskBadge
                        level={
                          acousticResult.verdict === 'SUSPICIOUS_SYNTHETIC'
                            ? 'HIGH'
                            : acousticResult.verdict === 'VOIP_OR_SCRIPTED'
                              ? 'MEDIUM'
                              : 'LOW'
                        }
                        labelOverride={
                          acousticResult.verdict === 'SUSPICIOUS_SYNTHETIC'
                            ? `SYNTHETIC SIGNAL (${acousticResult.syntheticLikelihoodScore}%)`
                            : acousticResult.verdict === 'VOIP_OR_SCRIPTED'
                              ? `VOIP / SCRIPTED (${acousticResult.syntheticLikelihoodScore}%)`
                              : 'NATURAL SPEECH LIKELY'
                        }
                      />
                    </div>

                    {audioUrl && <audio controls src={audioUrl} className="w-full h-9" />}

                    <div className="flex items-end gap-0.5 h-12 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] p-2">
                      {acousticResult.waveformPeaks.map((p, idx) => (
                        <div
                          key={idx}
                          className={`flex-1 rounded-sm ${
                            acousticResult.verdict === 'SUSPICIOUS_SYNTHETIC'
                              ? 'bg-[#DC2626] dark:bg-[#F87171]'
                              : 'bg-[#7BC459] dark:bg-[#8ED46A]'
                          }`}
                          style={{ height: `${Math.max(10, Math.round(p * 100))}%` }}
                        />
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      {acousticResult.findings.map((f, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] p-2.5 text-xs"
                        >
                          <div className="font-bold text-slate-900 dark:text-white">{f.label}</div>
                          <div className="text-slate-600 dark:text-slate-400 mt-0.5">{f.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 3: LINK / URL CHECKER */}
      {mode === 'link' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Link / URL Checker
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Paste a link or upload a `.txt`/`.url` file to inspect protocol, lookalike bank/govt domains, URL shorteners, IP hosts, and dangerous `.apk` payloads.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload Link File
                <input type="file" accept=".txt,.url,.csv" onChange={handleLinkFileUpload} className="hidden" />
              </label>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const u = 'http://sbi-kyc-verify.top/update.apk';
                  setLinkInput(u);
                  handleLinkCheck(u);
                }}
                className="rounded-lg border border-[#DC2626]/40 bg-red-50 text-[#DC2626] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#F87171] px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                Test Fake SBI .apk
              </button>
              <button
                type="button"
                onClick={() => {
                  const u = 'https://bit.ly/flipkart-refund-claim';
                  setLinkInput(u);
                  handleLinkCheck(u);
                }}
                className="rounded-lg border border-amber-500/40 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300 px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                Test Shortened Link
              </button>
              <button
                type="button"
                onClick={() => {
                  const u = 'https://www.sbi.co.in';
                  setLinkInput(u);
                  handleLinkCheck(u);
                }}
                className="rounded-lg border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                Test Official SBI Domain
              </button>
            </div>

            <input
              type="text"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleLinkCheck()}
              placeholder="Paste URL here (e.g. https://sbi-kyc-verify.top/update.apk)"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />

            <button
              type="button"
              onClick={() => handleLinkCheck()}
              className="rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              Inspect Link Status →
            </button>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 shadow-sm">
            {!linkReport ? (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4">
                <Link2 className="w-10 h-10 text-slate-400 mb-3" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  URL Forensic Status
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-sm">
                  Paste any link before tapping it. VERIDECT checks domain spoofing, shorteners, `.apk` downloads, and suspicious TLDs locally.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  className={`rounded-xl border p-4 ${
                    linkReport.audit.risk === 'HIGH'
                      ? 'border-[#DC2626] bg-red-50 dark:border-[#F87171]/60 dark:bg-[#F87171]/12'
                      : linkReport.audit.risk === 'MEDIUM'
                        ? 'border-amber-500 bg-amber-50 dark:border-amber-400/50 dark:bg-amber-400/12'
                        : 'border-[#7BC459] bg-[#EBF7E3] dark:border-[#8ED46A]/60 dark:bg-[rgba(142,212,106,0.14)]'
                  }`}
                >
                  <RiskBadge
                    level={linkReport.audit.risk}
                    labelOverride={
                      linkReport.audit.risk === 'HIGH'
                        ? 'SCAM / DANGEROUS LINK'
                        : linkReport.audit.risk === 'MEDIUM'
                          ? 'CAUTION · SUSPICIOUS LINK'
                          : 'SAFE / LOW RISK'
                    }
                  />
                  <h3
                    className={`text-base sm:text-lg font-bold mt-2 ${
                      linkReport.audit.risk === 'HIGH'
                        ? 'text-[#DC2626] dark:text-[#F87171]'
                        : linkReport.audit.risk === 'MEDIUM'
                          ? 'text-amber-900 dark:text-amber-200'
                          : 'text-[#285A14] dark:text-[#A9E58B]'
                    }`}
                  >
                    {linkReport.verdictTitle}
                  </h3>
                  <div className="text-xs font-mono text-slate-700 dark:text-slate-300 mt-1 break-all">
                    Host: {linkReport.audit.hostname} · {linkReport.protocol}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Detected URL Signals
                  </div>
                  {linkReport.audit.reasons.map((r, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-2.5 text-xs text-slate-800 dark:text-slate-200"
                    >
                      • {r}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    What to Do Right Now
                  </div>
                  {linkReport.whatToDo.map((w, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5EA83C] dark:text-[#8ED46A] shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
