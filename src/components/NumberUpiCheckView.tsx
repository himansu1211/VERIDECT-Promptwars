import React, { useState } from 'react';
import { AlertTriangle, BadgeIndianRupee, Phone, ShieldAlert } from 'lucide-react';
import {
  auditPhoneNumber,
  auditUpiId,
  saveLocalPhoneReport,
} from '../engines/scamEngine';
import type { PhoneAudit, UpiAudit } from '../engines/types';
import { RiskBadge } from './RiskBadge';

interface Props {
  onToast: (msg: string) => void;
}

const REPORT_CATEGORIES = [
  'Digital Arrest (Fake Police / CBI / TRAI)',
  'Bank KYC / Account Freeze Threat',
  'OTP / AnyDesk / Screen-Share Scam',
  'UPI Collect / Fake Refund Trap',
  'Courier / Customs Seizure Scam',
  'Fake Job / Loan App / Investment Scam',
];

export const NumberUpiCheckView: React.FC<Props> = ({ onToast }) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneResult, setPhoneResult] = useState<PhoneAudit | null>(null);
  const [reportCat, setReportCat] = useState(REPORT_CATEGORIES[0]);

  const [upiInput, setUpiInput] = useState('');
  const [upiResult, setUpiResult] = useState<UpiAudit | null>(null);

  const handlePhoneLookup = (raw?: string) => {
    const val = (raw ?? phoneInput).trim();
    if (val.replace(/\D/g, '').length < 7) {
      onToast('Enter a valid phone number (e.g. +91 98765 43210 or +855 92441820).');
      return;
    }
    setPhoneResult(auditPhoneNumber(val));
  };

  const handleSaveReport = () => {
    const digits = phoneInput.replace(/\D/g, '');
    if (digits.length < 10) {
      onToast('Enter a 10-digit phone number above before saving a report.');
      return;
    }
    const updated = saveLocalPhoneReport(phoneInput, reportCat);
    if (updated) {
      setPhoneResult(updated);
      onToast('Scam pattern report saved locally in this browser.');
    }
  };

  const handleUpiLookup = (raw?: string) => {
    const val = (raw ?? upiInput).trim();
    if (!val.includes('@')) {
      onToast('Enter a valid UPI ID (e.g. name@okicici or cybercell.verify@ybl).');
      return;
    }
    setUpiResult(auditUpiId(val));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Phone Number Inspector */}
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-5 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5" /> Caller &amp; Prefix Spoof Inspector
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-1">
            Check Phone Number &amp; Origin Risk
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Flags offshore VoIP scam origins (+855 Cambodia, +95 Myanmar, +856 Laos), TRAI 140/160 service prefixes, and reported numbers.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPhoneInput('+91 91234 56780');
              handlePhoneLookup('+91 91234 56780');
            }}
            className="rounded-lg border border-[#DC2626]/40 bg-red-50 text-[#DC2626] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#F87171] px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            Test Reported Digital Arrest #
          </button>
          <button
            type="button"
            onClick={() => {
              setPhoneInput('+855 92 441 820');
              handlePhoneLookup('+855 92 441 820');
            }}
            className="rounded-lg border border-amber-500/40 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300 px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            Test Offshore +855 VoIP
          </button>
          <button
            type="button"
            onClick={() => {
              setPhoneInput('1600123456');
              handlePhoneLookup('1600123456');
            }}
            className="rounded-lg border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-2.5 py-1 text-xs font-bold cursor-pointer"
          >
            Test TRAI 160-Series Bank
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="tel"
            value={phoneInput}
            onChange={(e) => setPhoneInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handlePhoneLookup()}
            placeholder="e.g. +91 98765 43210 or +855 92441820"
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handlePhoneLookup()}
            className="rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-5 py-3 text-sm font-bold cursor-pointer shrink-0"
          >
            Check Number →
          </button>
        </div>

        {phoneResult && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Detected Origin / Prefix</div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{phoneResult.countryCode}</div>
              </div>
              <RiskBadge
                level={phoneResult.risk}
                labelOverride={
                  phoneResult.reportCount > 0
                    ? `${phoneResult.reportCount} SCAM REPORT${phoneResult.reportCount === 1 ? '' : 'S'}`
                    : phoneResult.risk === 'HIGH'
                      ? 'HIGH RISK ORIGIN'
                      : phoneResult.risk === 'MEDIUM'
                        ? 'CAUTION · VERIFY'
                        : 'OFFICIAL SERIES FORMAT'
                }
              />
            </div>

            {phoneResult.reportedCategory && (
              <div className="text-xs font-bold text-[#DC2626] dark:text-[#F87171]">
                Category: {phoneResult.reportedCategory}
              </div>
            )}
            {phoneResult.notes && (
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{phoneResult.notes}</p>
            )}
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 pt-1">
              {phoneResult.flags.map((f, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            Log a Suspicious Number (Saved Locally)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={reportCat}
              onChange={(e) => setReportCat(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-3 py-2.5 text-xs text-slate-900 dark:text-white"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSaveReport}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-900 dark:text-white hover:opacity-90 cursor-pointer"
            >
              Save Local Scam Report
            </button>
          </div>
        </div>
      </div>

      {/* UPI ID Inspector */}
      <div className="lg:col-span-6 space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-4 shadow-sm">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BadgeIndianRupee className="w-3.5 h-3.5" /> UPI ID / Handle Verifier
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-1">
              Verify a UPI Handle Before Paying
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Checks if a handle impersonates Police, RBI, KYC, or refund desks, or uses an unfamiliar PSP suffix.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setUpiInput('cybercell.verify@okicici');
                handleUpiLookup('cybercell.verify@okicici');
              }}
              className="rounded-lg border border-[#DC2626]/40 bg-red-50 text-[#DC2626] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#F87171] px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Test Fake CyberCell UPI
            </button>
            <button
              type="button"
              onClick={() => {
                setUpiInput('ramesh.kirana@ybl');
                handleUpiLookup('ramesh.kirana@ybl');
              }}
              className="rounded-lg border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/50 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-2.5 py-1 text-xs font-bold cursor-pointer"
            >
              Test Standard UPI Handle
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={upiInput}
              onChange={(e) => setUpiInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUpiLookup()}
              placeholder="e.g. rbi.refund.help@okaxis"
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b111b] px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleUpiLookup()}
              className="rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 px-5 py-3 text-sm font-bold cursor-pointer shrink-0"
            >
              Verify UPI →
            </button>
          </div>

          {upiResult && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">{upiResult.handle}</span>
                <RiskBadge level={upiResult.risk} />
              </div>
              {upiResult.reasons.map((r, i) => (
                <p key={i} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  • {r}
                </p>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 space-y-2 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-300" /> Important Caller-ID Note
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <li>• Caller IDs can be spoofed—a number without prior reports is not proof of legitimacy.</li>
            <li>• Official Indian banks are migrating service calls to <b>160-series</b> prefixes; real banks and police never call from personal +91 mobile numbers demanding OTPs or transfers.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

