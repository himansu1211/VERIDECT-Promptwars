import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowRight, Ban, Check, ChevronRight, CircleHelp, FileAudio,
  FileText, Headphones, Link2, LockKeyhole, Mic, Moon, Phone, Search, Shield,
  ShieldAlert, ShieldCheck, Smartphone, Sun, Upload, Volume2,
} from 'lucide-react';
import {
  analyzeScamText, auditPhoneNumber, auditUrl, extractIndianPhoneNumbers, saveLocalPhoneReport,
} from './engines/scamEngine';
import { SAMPLE_MESSAGE_PRESETS } from './engines/scenarios';
import { analyzeAudioBlob, generateDemoAudioWavBlob } from './engines/audioAnalyzer';
import { ReportingGuideView } from './components/ReportingGuideView';
import { decideShieldAction, getShieldRules, makeShieldRule, saveShieldRules } from './engines/shieldRules';
import type { RuleAction, RuleKind, ShieldRule } from './engines/shieldRules';
import type { AcousticAnalysisResult, PhoneAudit, RiskLevel, ScamAnalysisResult, UrlAudit } from './engines/types';

type Theme = 'dark' | 'light';
type Tab = 'scan' | 'link' | 'numbers' | 'shield' | 'voice' | 'report';
type DemoEvent = { id: number; channel: string; text: string; risk: RiskLevel; action: string; time: string };

const sampleText = (text: string) => text.replace(/(?<!\d)(?:\+?91[\s().-]*)?[6-9]\d{4}[\s().-]?\d{5}(?![\d@])/g, '[number removed]');

function Badge({ risk, children }: { risk: RiskLevel; children?: React.ReactNode }) {
  return <span className={`badge badge-${risk.toLowerCase()}`}>{children || risk}</span>;
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('veridect-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });
  const [tab, setTab] = useState<Tab>('scan');
  const [protection, setProtection] = useState(false);
  const [channel, setChannel] = useState<'SMS' | 'WhatsApp' | 'Call transcript'>('SMS');
  const [message, setMessage] = useState('');
  const [analysis, setAnalysis] = useState<ScamAnalysisResult | null>(null);
  const [phone, setPhone] = useState('');
  const [phoneAudit, setPhoneAudit] = useState<PhoneAudit | null>(null);
  const [reportType, setReportType] = useState('OTP / bank scam');
  const [events, setEvents] = useState<DemoEvent[]>([]);
  const [rules, setRules] = useState<ShieldRule[]>(() => getShieldRules());
  const [ruleKind, setRuleKind] = useState<RuleKind>('keyword');
  const [ruleAction, setRuleAction] = useState<RuleAction>('block');
  const [ruleValue, setRuleValue] = useState('');
  const [blockHighRisk, setBlockHighRisk] = useState(true);
  const [quarantineMedium, setQuarantineMedium] = useState(true);
  const [blocked, setBlocked] = useState<{ channel: string; label: string } | null>(null);
  const [linkInput, setLinkInput] = useState('');
  const [linkAudit, setLinkAudit] = useState<UrlAudit | null>(null);
  const [audio, setAudio] = useState<AcousticAnalysisResult | null>(null);
  const [audioBusy, setAudioBusy] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [audioLink, setAudioLink] = useState('');
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const nextEventId = useRef(1);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('veridect-theme', theme);
  }, [theme]);

  const detectedNumbers = useMemo(() => extractIndianPhoneNumbers(message), [message]);

  function analyzeMessage() {
    if (!message.trim()) return;
    setAnalysis(analyzeScamText(message));
  }

  function useSample(text: string, nextChannel: string) {
    setMessage(sampleText(text));
    setChannel(nextChannel === 'Call Transcript' ? 'Call transcript' : nextChannel as typeof channel);
    setAnalysis(null);
    setTab('scan');
  }

  function simulateIntercept(text = message, source = channel) {
    if (!text.trim()) return;
    const result = analyzeScamText(text);
    setAnalysis(result);
    const decision = decideShieldAction(text, rules, protection, blockHighRisk, quarantineMedium);
    const action = !protection ? 'PASSED THROUGH — demo shield is off'
      : decision.action === 'BLOCKED' ? `BLOCKED IN DEMO${decision.reasons.length ? ` · ${decision.reasons.join('; ')}` : ''}`
        : decision.action === 'QUARANTINED' ? `QUARANTINED IN DEMO${decision.reasons.length ? ` · ${decision.reasons.join('; ')}` : ''}` : 'ALLOWED IN DEMO';
    setEvents((items) => [{ id: nextEventId.current++, channel: source, text, risk: result.riskLevel, action, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...items].slice(0, 12));
    if (protection && decision.action === 'BLOCKED') {
      setBlocked({ channel: source, label: result.primaryCategory?.title || 'High-risk scam pattern' });
    }
    setTab('shield');
  }

  function updateRules(next: ShieldRule[]) {
    setRules(next);
    saveShieldRules(next);
  }

  function addRule() {
    const rule = makeShieldRule(ruleKind, ruleValue, ruleAction);
    if (rule) { updateRules([rule, ...rules]); setRuleValue(''); }
  }

  function exportRules() {
    const blob = new Blob([JSON.stringify({ app: 'VERIDECT', version: 1, rules }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'veridect-shield-rules.json'; anchor.click();
    URL.revokeObjectURL(url);
  }

  function importRules(file?: File) {
    if (!file) return;
    void file.text().then((raw) => {
      const parsed: unknown = JSON.parse(raw);
      const items = Array.isArray(parsed) ? parsed : parsed && typeof parsed === 'object' && 'rules' in parsed ? (parsed as { rules: unknown }).rules : [];
      if (!Array.isArray(items)) return;
      const clean = items.flatMap((item) => {
        if (!item || typeof item !== 'object') return [];
        const row = item as Partial<ShieldRule>;
        const rule = row.kind && row.action && typeof row.value === 'string' ? makeShieldRule(row.kind, row.value, row.action) : null;
        return rule ? [{ ...rule, enabled: row.enabled !== false }] : [];
      }).slice(0, 100);
      updateRules(clean);
    }).catch(() => window.alert('That file is not a valid VERIDECT rules export.'));
  }

  function checkPhone(value = phone) {
    setPhone(value);
    setPhoneAudit(auditPhoneNumber(value));
  }

  function checkLink(value = linkInput) {
    setLinkInput(value);
    setLinkAudit(auditUrl(value));
  }

  function reportPhone() {
    const saved = saveLocalPhoneReport(phone, reportType, 'User-submitted demo report stored in this browser only.');
    if (saved) setPhoneAudit(auditPhoneNumber(phone));
  }

  async function analyzeAudio(blob: Blob) {
    setAudioBusy(true);
    setAudioError('');
    setAudio(null);
    try {
      const result = await analyzeAudioBlob(blob);
      setAudio(result);
    } catch {
      setAudioError('This audio could not be decoded. Try a WAV, MP3, M4A, or OGG file supported by your browser.');
    } finally {
      setAudioBusy(false);
    }
  }

  async function startRecording() {
    setAudioError('');
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setAudioError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((x) => MediaRecorder.isTypeSupported(x));
      recorder.current = new MediaRecorder(stream.current, mime ? { mimeType: mime } : undefined);
      recorder.current.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.current.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.current?.mimeType || 'audio/webm' });
        stream.current?.getTracks().forEach((track) => track.stop());
        stream.current = null;
        void analyzeAudio(blob);
      };
      recorder.current.start();
      setRecording(true);
    } catch {
      setAudioError('Microphone access was unavailable. Allow microphone access in your browser, then try again.');
    }
  }

  function stopRecording() {
    if (recorder.current?.state === 'recording') recorder.current.stop();
    setRecording(false);
  }

  async function analyzeAudioLink() {
    setAudioError('');
    try {
      const url = new URL(audioLink);
      if (url.protocol !== 'https:') throw new Error('Use a secure HTTPS audio link.');
      const response = await fetch(url, { credentials: 'omit', mode: 'cors' });
      if (!response.ok) throw new Error('The link could not be opened.');
      const type = response.headers.get('content-type') || '';
      if (!type.startsWith('audio/')) throw new Error('The link must point directly to an audio file.');
      const blob = await response.blob();
      if (blob.size > 20 * 1024 * 1024) throw new Error('Audio links must be under 20 MB.');
      await analyzeAudio(blob);
    } catch (error) {
      setAudioError(error instanceof Error ? `${error.message} Some sites block browser access to their audio links; upload the file instead.` : 'Could not read that audio link.');
    }
  }

  async function tryAudioDemo() {
    await analyzeAudio(generateDemoAudioWavBlob('synthetic_robocall'));
  }

  const nav: Array<{ id: Tab; label: string; icon: typeof Shield }> = [
    { id: 'scan', label: 'Message check', icon: FileText },
    { id: 'link', label: 'Link check', icon: Link2 },
    { id: 'numbers', label: 'Phone numbers', icon: Phone },
    { id: 'shield', label: 'Protection demo', icon: ShieldCheck },
    { id: 'voice', label: 'Voice & audio', icon: Headphones },
    { id: 'report', label: 'Report a scam', icon: ShieldAlert },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="VERIDECT home"><span className="brand-mark"><ShieldCheck size={19} /></span><span><b>VERIDECT</b><small>VERIFY. DETECT. PROTECT.</small></span></a>
        <div className="topbar-right"><span className={`protection-pill ${protection ? 'on' : ''}`}><span className="status-dot" />{protection ? 'Protection demo on' : 'Protection demo off'}</span><button className="icon-button theme-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === 'dark' ? 'Light' : 'Dark'}</span></button></div>
      </header>

      <main id="top" className="page">
        <section className="hero">
          <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> PERSONAL SCAM SAFETY</div><h1>Spot the hook.<br /><em>Stop the loss.</em></h1><p>Check suspicious messages, transcripts, phone numbers, and audio before you act. Your text checks stay in this browser.</p><div className="hero-chips"><span><LockKeyhole size={14} /> Local text analysis</span><span><Shield size={14} /> India-first examples</span></div></div>
          <div className="hero-card"><div className="orbit"><ShieldCheck size={36} /></div><div className="hero-card-title">A moment to verify<br />can change everything.</div><div className="hero-card-caption">Scammers use urgency, fear, and trust. VERIDECT gives you time to check.</div><div className="hero-card-line"><span>VERIFY</span><ArrowRight size={14} /><span>DETECT</span><ArrowRight size={14} /><span>PROTECT</span></div></div>
        </section>

        <section className="shield-banner"><div className="shield-banner-icon"><ShieldCheck size={20} /></div><div className="shield-banner-copy"><strong>Protection mode is a demo simulation</strong><span>This browser page cannot intercept real SMS, WhatsApp messages, or cellular calls.</span></div><button className={`switch ${protection ? 'switch-on' : ''}`} onClick={() => setProtection(!protection)} role="switch" aria-checked={protection}><span /></button></section>

        <nav className="tabbar" aria-label="Safety tools">{nav.map(({ id, label, icon: Icon }) => <button key={id} className={`tab-button ${tab === id ? 'tab-active' : ''}`} onClick={() => setTab(id)}><Icon size={17} /><span>{label}</span>{id === 'shield' && events.length > 0 && <b className="tab-count">{events.length}</b>}</button>)}</nav>

        {tab === 'scan' && <section className="workspace two-col">
          <div className="panel scan-panel"><div className="panel-heading"><div><div className="eyebrow">MESSAGE & TRANSCRIPT</div><h2>Check before you respond</h2></div><span className="private-label"><LockKeyhole size={13} /> Private in this browser</span></div>
            <div className="samples"><span>TRY A SAMPLE</span>{SAMPLE_MESSAGE_PRESETS.map((preset) => <button key={preset.id} className="sample-chip" onClick={() => useSample(preset.text, preset.channel)}>{preset.label}</button>)}</div>
            <div className="field-row"><label htmlFor="channel">CONTENT TYPE</label><select id="channel" value={channel} onChange={(e) => setChannel(e.target.value as typeof channel)}><option>SMS</option><option>WhatsApp</option><option>Call transcript</option></select></div>
            <label htmlFor="message" className="field-label">PASTE MESSAGE OR CALL TRANSCRIPT</label><textarea id="message" className="message-box" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste the suspicious message or a short transcript. Remove names, OTPs, account numbers, and private details first." maxLength={6000} />
            <div className="button-row"><button className="primary-button" onClick={analyzeMessage} disabled={!message.trim()}><Search size={16} /> Analyze message</button><button className="secondary-button" onClick={() => simulateIntercept()} disabled={!message.trim()}><ShieldAlert size={16} /> Simulate protection</button><span className="character-count">{message.length}/6000</span></div>
            {analysis && <AnalysisCard result={analysis} numbers={detectedNumbers} onCheckNumber={(n) => { setPhone(n); setPhoneAudit(auditPhoneNumber(n)); setTab('numbers'); }} />}
          </div>
          <aside className="panel side-panel"><div className="eyebrow">WHAT TO WATCH FOR</div><h2>Scams work by creating pressure.</h2><div className="signal-list"><div><span className="signal-icon signal-red"><AlertTriangle size={16} /></span><span><b>Fear & authority</b><small>Police threats, “digital arrest”, or account suspension.</small></span></div><div><span className="signal-icon signal-amber"><Link2 size={16} /></span><span><b>Urgent requests</b><small>Links, OTPs, QR codes, UPI PINs, or screen sharing.</small></span></div><div><span className="signal-icon signal-green"><Phone size={16} /></span><span><b>Impersonation</b><small>A new number, a familiar voice, and a demand for secrecy.</small></span></div></div><div className="safety-note"><CircleHelp size={16} /><span>A result is a clue, not proof. Verify through an official app or a contact number you already trust.</span></div></aside>
        </section>}

        {tab === 'link' && <section className="workspace two-col">
          <div className="panel"><div className="panel-heading"><div><div className="eyebrow">LINK / URL CHECK</div><h2>Check a link before you tap it</h2></div><span className="private-label"><LockKeyhole size={13} /> Private in this browser</span></div>
            <p className="panel-intro">Paste a full or shortened link. VERIDECT inspects the domain, extension, subdomains, and phishing keywords — it never opens the link.</p>
            <label htmlFor="link-input" className="field-label">SUSPICIOUS LINK</label>
            <div className="input-action"><input id="link-input" value={linkInput} onChange={(e) => setLinkInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') checkLink(); }} placeholder="https://bit.ly/kyc-update or http://sbi-verify.top/update.apk" /><button className="primary-button" onClick={() => checkLink()} disabled={!linkInput.trim()}><Search size={16} /> Check link</button></div>
            <div className="samples"><span>TRY A SAMPLE</span><button className="sample-chip" onClick={() => checkLink('http://sbi-kyc-verify.top/update.apk')}>Fake SBI .apk link</button><button className="sample-chip" onClick={() => checkLink('https://bit.ly/flipkart-refund-claim')}>Shortened refund link</button><button className="sample-chip" onClick={() => checkLink('https://www.sbi.co.in')}>Official bank link</button></div>
            {linkAudit && <LinkResult audit={linkAudit} />}
          </div>
          <aside className="panel side-panel"><div className="eyebrow">WHAT WE CHECK</div><h2>A link is a mask for the real destination.</h2><div className="signal-list"><div><span className="signal-icon signal-red"><Link2 size={16} /></span><span><b>Lookalike domains</b><small>A brand name on an unofficial domain, or odd endings like .top, .xyz, or .click.</small></span></div><div><span className="signal-icon signal-amber"><AlertTriangle size={16} /></span><span><b>Shorteners & .apk files</b><small>Redirects hide the real site; .apk links install OTP-stealing malware.</small></span></div><div><span className="signal-icon signal-green"><ShieldCheck size={16} /></span><span><b>Official domains</b><small>Recognised Indian bank, payment, and .gov.in domains are labelled safe.</small></span></div></div><div className="safety-note"><CircleHelp size={16} /><span>Shortened links hide their true destination. Expand them, or type the official address yourself.</span></div></aside>
        </section>}

        {tab === 'numbers' && <section className="workspace two-col"><div className="panel"><div className="eyebrow">NUMBER CHECK</div><h2>Find numbers inside a message</h2><p className="panel-intro">Extract Indian mobile-number-shaped strings and check only against reports saved in this browser.</p>{message.trim() && <div className="extracted-list"><b>Numbers from your message</b>{detectedNumbers.length ? detectedNumbers.map((n) => <button key={n} className="number-chip" onClick={() => checkPhone(n)}><Smartphone size={15} /> +91 {n} <ChevronRight size={14} /></button>) : <span className="muted">No standard Indian mobile number found in the current message.</span>}</div>}<label htmlFor="phone" className="field-label">INDIAN MOBILE NUMBER</label><div className="input-action"><input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9XXXX XXXXX" inputMode="tel" /><button className="primary-button" onClick={() => checkPhone()}><Search size={16} /> Check</button></div>{phoneAudit && <PhoneResult audit={phoneAudit} onReport={reportPhone} reportType={reportType} setReportType={setReportType} />}</div><aside className="panel side-panel"><div className="eyebrow">PRIVACY FIRST</div><h2>No private owner lookup</h2><p className="panel-intro">VERIDECT does not reveal a subscriber’s name, address, or identity. The supplied lookup scripts scrape third-party pages and may expose or misidentify private people.</p><div className="safety-note"><Shield size={16} /><span>Caller ID can be spoofed. A number match cannot prove who is calling. Use your bank’s official app or report suspected fraud through official channels.</span></div></aside></section>}

        {tab === 'shield' && <section className="workspace shield-workspace"><div className="panel"><div className="panel-heading"><div><div className="eyebrow">PROTECTION SIMULATION</div><h2>Incoming message & call queue</h2></div><span className={`protection-pill ${protection ? 'on' : ''}`}><span className="status-dot" />{protection ? 'Demo shield active' : 'Demo shield paused'}</span></div><p className="panel-intro">Test incoming messages against the active local rules. Custom sender/domain/keyword rules and risk thresholds control the demo queue.</p><div className="toggle-grid"><label><input type="checkbox" checked={blockHighRisk} onChange={(e) => setBlockHighRisk(e.target.checked)} /> Block high-risk scam patterns</label><label><input type="checkbox" checked={quarantineMedium} onChange={(e) => setQuarantineMedium(e.target.checked)} /> Quarantine caution-level messages</label></div><div className="rule-builder"><select value={ruleKind} onChange={(e) => setRuleKind(e.target.value as RuleKind)}><option value="keyword">Keyword</option><option value="sender">Phone number</option><option value="domain">Domain</option></select><input value={ruleValue} onChange={(e) => setRuleValue(e.target.value)} placeholder={ruleKind === 'keyword' ? 'e.g. share OTP' : ruleKind === 'sender' ? 'e.g. 9876543210' : 'e.g. example.top'} onKeyDown={(e) => { if (e.key === 'Enter') addRule(); }} /><select value={ruleAction} onChange={(e) => setRuleAction(e.target.value as RuleAction)}><option value="block">Block</option><option value="quarantine">Quarantine</option></select><button className="primary-button" onClick={addRule} disabled={!ruleValue.trim()}>Add rule</button></div><div className="rule-toolbar"><b>Shield rules ({rules.length})</b><span><button className="secondary-button" onClick={exportRules}>Export rules</button> <label className="secondary-button upload-button">Import rules<input type="file" accept="application/json,.json" onChange={(e) => { importRules(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} /></label></span></div>{rules.length > 0 && <div className="rule-list">{rules.map((rule) => <div className="rule-item" key={rule.id}><label><input type="checkbox" checked={rule.enabled} onChange={() => updateRules(rules.map((r) => r.id === rule.id ? { ...r, enabled: !r.enabled } : r))} /><span><b>{rule.kind}: {rule.value}</b><small>{rule.action} when matched</small></span></label><button className="danger-button" onClick={() => updateRules(rules.filter((r) => r.id !== rule.id))}>Remove</button></div>)}</div>}<div className="quick-sim">{SAMPLE_MESSAGE_PRESETS.slice(0, 4).map((preset) => <button key={preset.id} className="sample-chip" onClick={() => simulateIntercept(sampleText(preset.text), preset.channel === 'Call Transcript' ? 'Call transcript' : preset.channel)}><Activity size={13} /> Simulate {preset.channel}</button>)}</div>{events.length ? <div className="event-list">{events.map((event) => <div className="event-item" key={event.id}><div className={`event-icon event-${event.risk.toLowerCase()}`}>{event.action.includes('BLOCKED') ? <Ban size={17} /> : event.action.includes('QUARANTINED') ? <AlertTriangle size={17} /> : <Check size={17} />}</div><div className="event-body"><div className="event-top"><b>{event.channel}</b><span>{event.time}</span></div><p>{event.text}</p><div className="event-bottom"><Badge risk={event.risk} /> <strong>{event.action}</strong></div></div></div>)}</div> : <div className="empty-state"><Shield size={28} /><b>No demo activity yet</b><span>Choose a sample above or analyze your own message.</span></div>}<div className="important-note"><AlertTriangle size={15} /><span>“Blocked” and “quarantined” describe this demo queue only. A browser cannot control carrier calls, SMS, WhatsApp, or OS dialers; real enforcement requires an approved device integration or extension.</span></div></div></section>}

        {tab === 'voice' && <section className="workspace two-col"><div className="panel"><div className="eyebrow">VOICE & CALL SIGNALS</div><h2>Check an audio sample</h2><p className="panel-intro">Record a short clip, upload an audio file, or analyze a direct HTTPS audio link. Processing stays in your browser.</p><div className="voice-actions"><button className={recording ? 'danger-button' : 'primary-button'} onClick={recording ? stopRecording : startRecording}>{recording ? <><span className="record-dot" /> Stop & analyze</> : <><Mic size={16} /> Record with microphone</>}</button><label className="secondary-button upload-button"><Upload size={16} /> Upload audio<input type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg" onChange={(e) => { const file = e.target.files?.[0]; if (file) void analyzeAudio(file); e.currentTarget.value = ''; }} /></label><button className="sample-chip" onClick={() => void tryAudioDemo()}><Activity size={14} /> Try synthetic demo tone</button></div><div className="link-check"><label htmlFor="audio-link" className="field-label">DIRECT AUDIO LINK</label><div className="input-action"><input id="audio-link" type="url" value={audioLink} onChange={(e) => setAudioLink(e.target.value)} placeholder="https://example.com/recording.mp3" /><button className="secondary-button" onClick={() => void analyzeAudioLink()} disabled={!audioLink.trim()}><Link2 size={15} /> Check link</button></div><small>Must be HTTPS, directly accessible audio, under 20 MB, and allow browser CORS.</small></div>{audioBusy && <div className="loading-line"><Activity size={16} /> Analyzing audio locally…</div>}{audioError && <div className="error-box"><AlertTriangle size={16} />{audioError}</div>}{audio && <AudioResult result={audio} />}</div><aside className="panel side-panel"><div className="eyebrow">LIMITS & PRIVACY</div><h2>Acoustic clues are experimental.</h2><div className="signal-list"><div><span className="signal-icon signal-amber"><FileAudio size={16} /></span><span><b>Not an AI detector</b><small>Compression, background noise, language, and microphones affect these signals.</small></span></div><div><span className="signal-icon signal-red"><Phone size={16} /></span><span><b>No live call access</b><small>A browser cannot record the other side of a cellular call directly.</small></span></div><div><span className="signal-icon signal-green"><LockKeyhole size={16} /></span><span><b>Local-only audio</b><small>Uploaded files and microphone clips are analyzed in this browser and not saved.</small></span></div></div><div className="safety-note"><Volume2 size={16} /><span>For urgent family requests, hang up and call their saved number directly, even if the voice sounds familiar.</span></div></aside></section>}

        {tab === 'report' && <ReportingGuideView />}

        <section className="learning-grid"><div className="panel learn-panel"><div className="eyebrow">HOW A SCAM WORKS</div><h2>Trust first. Pressure next. Then the ask.</h2><div className="scam-steps"><div><b>01 · Hook</b><span>Pretend to be a bank, official, employer, courier, or family member.</span></div><div><b>02 · Pressure</b><span>Create fear, urgency, secrecy, or excitement so you act before checking.</span></div><div><b>03 · Take</b><span>Push for an OTP, PIN, link, app install, screen share, or money transfer.</span></div></div></div><div className="panel learn-panel"><div className="eyebrow">HOW VERIDECT CHECKS</div><h2>See the evidence behind the warning.</h2><p className="panel-intro">The checker looks for scam phrases, risky links, UPI requests, and pressure tactics. It shows matched wording and safer next steps. Scores are rule-based hints, not probabilities or guarantees.</p><div className="how-detect"><span><Search size={15} /> Match text patterns</span><ChevronRight size={14} /><span><AlertTriangle size={15} /> Explain signals</span><ChevronRight size={14} /><span><ShieldCheck size={15} /> Suggest a safe action</span></div></div></section>

        <section className="report-panel panel"><div><div className="eyebrow">NEED TO REPORT IT?</div><h2>Act quickly if money or data is at risk.</h2><p>For financial cyber fraud, contact your bank/payment provider and call <b>1930</b> as soon as possible, then file the complaint on the National Cyber Crime Reporting Portal. For suspicious calls, SMS, or WhatsApp messages before a loss, report them through Chakshu on Sanchar Saathi.</p><div className="evidence-list"><b>Keep ready:</b><span>the number or sender ID · time and date · screenshots · transaction/reference IDs</span><small>Never include or share an OTP, PIN, or password when reporting.</small></div><div className="report-links"><a className="primary-button" href="https://cybercrime.gov.in/Webform/Index.aspx" target="_blank" rel="noreferrer">Cyber Crime Portal <ArrowRight size={14} /></a><a className="secondary-button" href="https://sancharsaathi.gov.in/sfc/" target="_blank" rel="noreferrer">Chakshu / Sanchar Saathi <ArrowRight size={14} /></a><a className="secondary-button" href="https://www.npci.org.in/fraud-awareness" target="_blank" rel="noreferrer">NPCI UPI safety <ArrowRight size={14} /></a></div></div><div className="report-art"><ShieldAlert size={32} /><span>Pause.<br />Save evidence.<br />Report quickly.</span></div></section>

        <footer className="footer"><span>VERIDECT · VERIFY. DETECT. PROTECT.</span><span>Educational prototype · not a guarantee or live call-blocking service</span><a href="https://cybercrime.gov.in/Webform/Index.aspx" target="_blank" rel="noreferrer">Cybercrime help ↗</a></footer>
      </main>

      {blocked && (
        <div className="block-overlay" role="alertdialog" aria-label="Scam blocked">
          <div className="block-card">
            <div className="block-icon"><Ban size={30} /></div>
            <h3>Scam stopped before it reached you</h3>
            <p>The demo shield flagged this <b>{blocked.channel}</b> as <b>{blocked.label}</b> and held it back. In a real deployment this is where the device/telecom shield would block message delivery or auto-reject the call.</p>
            <div className="block-actions">
              <button className="primary-button" onClick={() => setBlocked(null)}><Check size={16} /> Got it</button>
              <button className="secondary-button" onClick={() => { setBlocked(null); simulateIntercept(); }}><ShieldAlert size={16} /> See the report</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AnalysisCard({ result, numbers, onCheckNumber }: { result: ScamAnalysisResult; numbers: string[]; onCheckNumber: (number: string) => void }) {
  return <div className={`analysis-card analysis-${result.riskLevel.toLowerCase()}`}><div className="analysis-head"><div><div className="eyebrow">CHECK RESULT</div><h3>{result.headline}</h3></div><Badge risk={result.riskLevel}>{result.riskLevel === 'HIGH' ? 'SCAM / SPAM' : result.riskLevel === 'LOW' ? 'SAFE — NO COMMON SIGNS' : 'CAUTION'}</Badge></div><div className={`verdict-strip verdict-${result.riskLevel.toLowerCase()}`}>{result.riskLevel === 'HIGH' ? <Ban size={16} /> : result.riskLevel === 'LOW' ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}<span>{result.riskLevel === 'HIGH' ? 'SCAM / SPAM DETECTED — do not reply, click, or pay' : result.riskLevel === 'LOW' ? 'No common scam signs found — still verify independently' : 'Suspicious wording — pause and verify before acting'}</span></div><p>{result.calmSummary}</p><div className="score-track"><span style={{ width: `${result.riskScore}%` }} /></div><div className="score-caption"><span>Pattern match score · not a probability</span><b>{result.riskScore}/100</b></div>{result.signals.length > 0 && <div className="finding-list">{result.signals.map((signal) => <div className="finding" key={signal.id}><AlertTriangle size={15} /><span><b>{signal.label}</b><small>Matched: “{signal.matchedText}” · {signal.explanation}</small></span></div>)}</div>}{result.actionSteps.length > 0 && <div className="action-list"><b>What to do next</b>{result.actionSteps.map((step) => <div key={step}><Check size={14} />{step}</div>)}</div>}<div className="safe-reply"><span>SAFE RESPONSE</span><p>“{result.safeReplyScript}”</p></div>{numbers.length > 0 && <div className="extracted-list"><b>Phone numbers found in this text</b>{numbers.map((n) => <button className="number-chip" key={n} onClick={() => onCheckNumber(n)}><Smartphone size={15} /> +91 {n}<ChevronRight size={14} /></button>)}</div>}</div>;
}

function PhoneResult({ audit, onReport, reportType, setReportType }: { audit: PhoneAudit; onReport: () => void; reportType: string; setReportType: (value: string) => void }) {
  const reported = audit.reportCount > 0;
  return <div className={`phone-result-card phone-${reported ? 'high' : audit.risk.toLowerCase()}`}><div className="analysis-head"><div><div className="eyebrow">NUMBER CHECK</div><h3>+{audit.normalized || audit.display}</h3></div><Badge risk={reported ? 'HIGH' : audit.risk}>{reported ? `REPORTED HERE · ${audit.reportCount}` : audit.risk === 'LOW' ? 'NO LOCAL REPORT' : 'CHECK CAREFULLY'}</Badge></div><p>{reported ? `This browser has ${audit.reportCount} user-submitted report(s) for ${audit.reportedCategory || 'suspicious contact'}.` : 'No matching report was found in this browser. That does not mean the number is safe.'}</p><ul>{audit.flags.map((flag) => <li key={flag}>{flag}</li>)}</ul><div className="report-row"><select value={reportType} onChange={(e) => setReportType(e.target.value)}><option>OTP / bank scam</option><option>KYC threat</option><option>Digital arrest</option><option>Suspicious link / phishing</option><option>Impersonation / fake caller</option><option>Other suspicious contact</option></select><button className="secondary-button" onClick={onReport}>Save local report</button></div><small>Reports are private to this browser. They do not verify a caller’s identity.</small></div>;
}

function AudioResult({ result }: { result: AcousticAnalysisResult }) {
  return <div className={`audio-result audio-${result.verdict === 'NATURAL_SPEECH_LIKELY' ? 'low' : result.verdict === 'SUSPICIOUS_SYNTHETIC' ? 'high' : 'medium'}`}><div className="analysis-head"><div><div className="eyebrow">EXPERIMENTAL AUDIO SIGNALS</div><h3>{result.headline}</h3></div><Badge risk={result.verdict === 'NATURAL_SPEECH_LIKELY' ? 'LOW' : result.verdict === 'SUSPICIOUS_SYNTHETIC' ? 'HIGH' : 'MEDIUM'}>{result.verdict.replaceAll('_', ' ')}</Badge></div><div className={`verdict-strip verdict-${result.verdict === 'NATURAL_SPEECH_LIKELY' ? 'low' : result.verdict === 'SUSPICIOUS_SYNTHETIC' ? 'high' : 'medium'}`}>{result.verdict === 'NATURAL_SPEECH_LIKELY' ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}<span>{result.verdict === 'NATURAL_SPEECH_LIKELY' ? 'Voice profile looks closer to natural live speech — still confirm the caller directly' : result.verdict === 'SUSPICIOUS_SYNTHETIC' ? 'Synthetic / voice-altered indicators found — treat as high risk' : 'VoIP or scripted-audio traits — pause and verify the caller'}</span></div><p>Heuristic signal indicator: <b>{result.syntheticLikelihoodScore}/100</b> (not a calibrated probability or proof of AI generation).</p><div className="finding-list">{result.findings.map((finding) => <div className="finding" key={finding.label}><AlertTriangle size={15} /><span><b>{finding.label}</b><small>{finding.detail}</small></span></div>)}</div><div className="important-note"><AlertTriangle size={15} /><span>This experimental acoustic heuristic can be wrong. Verify the caller through a saved number or trusted contact.</span></div></div>;
}

function LinkResult({ audit }: { audit: UrlAudit }) {
  const level = audit.risk.toLowerCase();
  const verdict = audit.risk === 'HIGH'
    ? 'SCAM / SPAM LINK DETECTED — do not open or log in'
    : audit.risk === 'LOW'
      ? 'No common phishing signals found — still verify the sender'
      : 'Suspicious link — pause and verify before opening';
  return <div className={`analysis-card analysis-${level}`}>
    <div className="analysis-head"><div><div className="eyebrow">LINK CHECK RESULT</div><h3>{audit.hostname}</h3></div><Badge risk={audit.risk}>{audit.risk === 'HIGH' ? 'SCAM / SPAM' : audit.risk === 'LOW' ? 'SAFE — NO COMMON SIGNS' : 'CAUTION'}</Badge></div>
    <div className={`verdict-strip verdict-${level}`}>{audit.risk === 'HIGH' ? <Ban size={16} /> : audit.risk === 'LOW' ? <ShieldCheck size={16} /> : <AlertTriangle size={16} />}<span>{verdict}</span></div>
    <div className="finding-list">{audit.reasons.map((reason) => <div className="finding" key={reason}><AlertTriangle size={15} /><span><small>{reason}</small></span></div>)}</div>
    {audit.isApkDownload && <div className="important-note"><AlertTriangle size={15} /><span>This link downloads an Android .apk file. Installing it can silently steal your OTPs and banking passwords.</span></div>}
    <div className="action-list"><b>What to do next</b><div><Check size={14} />Open the official app or type the real website address yourself — never tap this link.</div><div><Check size={14} />If you already opened it and entered details, change your passwords and call 1930 immediately.</div></div>
  </div>;
}
