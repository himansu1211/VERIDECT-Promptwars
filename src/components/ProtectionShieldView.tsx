import React, { useState } from 'react';
import {
  Ban,
  Download,
  Info,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  evaluateIncomingWithShield,
  loadQuarantineLog,
  loadShieldConfig,
  saveQuarantineLog,
  saveShieldConfig,
  type QuarantineLogEntry,
  type ShieldConfig,
} from '../engines/shieldRules';
import { RiskBadge } from './RiskBadge';

interface Props {
  onToast: (msg: string) => void;
}

export const ProtectionShieldView: React.FC<Props> = ({ onToast }) => {
  const [config, setConfig] = useState<ShieldConfig>(() => loadShieldConfig());
  const [log, setLog] = useState<QuarantineLogEntry[]>(() => loadQuarantineLog());

  const [newSender, setNewSender] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [newKeyword, setNewKeyword] = useState('');

  // Simulator inputs
  const [simChannel, setSimChannel] = useState<QuarantineLogEntry['channel']>('WhatsApp');
  const [simSender, setSimSender] = useState('+855 92 441 820');
  const [simContent, setSimContent] = useState(
    'This is CBI Cyber Crime Cell. You are under digital arrest. Transfer Rs 50,000 to verify your account.'
  );

  const updateConfig = (next: ShieldConfig) => {
    setConfig(next);
    saveShieldConfig(next);
  };

  const addCustomItem = (
    key: 'customBlockedSenders' | 'customBlockedDomains' | 'customBlockedKeywords',
    value: string,
    clearFn: (v: string) => void
  ) => {
    const clean = value.trim();
    if (!clean) return;
    if (config[key].includes(clean)) {
      onToast('Rule already exists.');
      return;
    }
    updateConfig({ ...config, [key]: [clean, ...config[key]] });
    clearFn('');
    onToast('Custom protection rule added.');
  };

  const removeCustomItem = (
    key: 'customBlockedSenders' | 'customBlockedDomains' | 'customBlockedKeywords',
    value: string
  ) => {
    updateConfig({ ...config, [key]: config[key].filter((x) => x !== value) });
  };

  const runSimulation = () => {
    if (!simContent.trim()) {
      onToast('Enter incoming message, call script, or link to test.');
      return;
    }
    const entry = evaluateIncomingWithShield(
      { channel: simChannel, sender: simSender, content: simContent },
      config
    );
    const nextLog = [entry, ...log];
    setLog(nextLog);
    saveQuarantineLog(nextLog);
    onToast(`Shield evaluation: ${entry.action}`);
  };

  const exportRules = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'veridect-shield-rules.json';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Exported shield rules JSON.');
  };

  return (
    <div className="space-y-6">
      {/* Transparent Browser vs OS Scope Notice */}
      <div className="rounded-2xl border border-slate-300 bg-slate-100/80 dark:border-slate-700 dark:bg-[#111927] p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-slate-700 dark:text-slate-300 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <b>Transparency Note:</b> Browser web apps cannot directly intercept or force-block native carrier calls, SMS inboxes, or WhatsApp messages without OS-level Dialer/SMS permissions (Android/iOS) or a browser extension. Below is VERIDECT’s working <b>Shield Rule Engine &amp; Quarantine Simulator</b> so you can configure, test, and export rules locally.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Rule Engine Controls */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#5EA83C] dark:text-[#8ED46A]" />
                Active Protection Rules
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Toggle automatic blocking &amp; quarantine behavior.
              </p>
            </div>
            <button
              type="button"
              onClick={exportRules}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Rules JSON
            </button>
          </div>

          <div className="space-y-2.5">
            {[
              {
                key: 'blockKnownScamNumbers' as const,
                title: 'Auto-Block Known Scam & Offshore VoIP Numbers',
                desc: 'Flags/blocks reported numbers and high-risk +855/+95/+856 origins.',
              },
              {
                key: 'blockHighRiskScamTriggers' as const,
                title: 'Block High-Risk OTP / KYC / Digital Arrest Triggers',
                desc: 'Immediately blocks messages demanding OTPs, AnyDesk, or safe-account transfers.',
              },
              {
                key: 'blockDangerousLinks' as const,
                title: 'Block High-Risk Phishing & .APK Links',
                desc: 'Blocks lookalike banking domains, IP URLs, and Android .apk payloads.',
              },
              {
                key: 'quarantineMediumRisk' as const,
                title: 'Quarantine Medium-Risk / Shortened Links',
                desc: 'Holds unverified shortened links or pressure phrasing for manual review.',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-3.5 cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {item.desc}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config[item.key]}
                  onChange={(e) =>
                    updateConfig({ ...config, [item.key]: e.target.checked })
                  }
                  className="h-5 w-5 accent-slate-900 dark:accent-[#8ED46A] mt-0.5 cursor-pointer"
                />
              </label>
            ))}
          </div>

          {/* Custom Blocklists */}
          <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Custom Blocked Senders / Numbers
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSender}
                  onChange={(e) => setNewSender(e.target.value)}
                  placeholder="e.g. +919876543210 or VM-FAKEKYC"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => addCustomItem('customBlockedSenders', newSender, setNewSender)}
                  className="rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-3 py-2 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {config.customBlockedSenders.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/35 bg-red-50 text-[#DC2626] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#F87171] px-2.5 py-0.5 text-xs font-semibold"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => removeCustomItem('customBlockedSenders', s)}
                      aria-label={`Remove blocked sender ${s}`}
                      className="hover:opacity-75 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Custom Blocked Domains &amp; Keywords
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="Domain (e.g. fake-kyc.xyz)"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => addCustomItem('customBlockedDomains', newDomain, setNewDomain)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="Keyword (e.g. teamviewer)"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => addCustomItem('customBlockedKeywords', newKeyword, setNewKeyword)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {config.customBlockedDomains.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs"
                  >
                    {d}
                    <button
                      type="button"
                      onClick={() => removeCustomItem('customBlockedDomains', d)}
                      aria-label={`Remove blocked domain ${d}`}
                      className="cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
                {config.customBlockedKeywords.map((k) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-50 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200 px-2.5 py-0.5 text-xs"
                  >
                    “{k}”
                    <button
                      type="button"
                      onClick={() => removeCustomItem('customBlockedKeywords', k)}
                      aria-label={`Remove blocked keyword ${k}`}
                      className="cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Shield Simulator & Quarantine Log */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-3.5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Shield Simulator (Test Incoming Event)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={simChannel}
                onChange={(e) => setSimChannel(e.target.value as QuarantineLogEntry['channel'])}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="SMS">SMS</option>
                <option value="Call">Call</option>
                <option value="Link">Link</option>
              </select>
              <input
                type="text"
                value={simSender}
                onChange={(e) => setSimSender(e.target.value)}
                placeholder="Sender / Number"
                className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <textarea
              value={simContent}
              onChange={(e) => setSimContent(e.target.value)}
              placeholder="Simulated incoming SMS, call transcript, or link..."
              className="w-full h-24 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] p-3 text-xs sm:text-sm text-slate-900 dark:text-white"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={runSimulation}
                className="rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Evaluate Against Shield Rules →
              </button>
              <button
                type="button"
                onClick={() => {
                  setSimChannel('SMS');
                  setSimSender('AD-HDFCBK');
                  setSimContent(
                    'Alert: INR 1,200 debited via UPI. If not done by you, visit https://www.hdfcbank.com'
                  );
                }}
                className="rounded-xl border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-3 py-2 text-xs font-bold cursor-pointer"
              >
                Load Safe SMS
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Ban className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
                Quarantine &amp; Block Log ({log.length})
              </h3>
            </div>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {log.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-3 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      [{entry.channel}] {entry.senderOrSource}
                    </span>
                    <RiskBadge
                      level={
                        entry.action === 'BLOCKED'
                          ? 'HIGH'
                          : entry.action === 'QUARANTINED'
                            ? 'MEDIUM'
                            : 'LOW'
                      }
                      labelOverride={entry.action}
                    />
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{entry.contentPreview}</p>
                  <div className="flex flex-wrap justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Rule: {entry.matchedRule}</span>
                    <span>{entry.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
