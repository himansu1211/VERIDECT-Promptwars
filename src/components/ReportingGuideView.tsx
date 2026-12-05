import React, { useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  PhoneCall,
  ShieldAlert,
  Square,
} from 'lucide-react';
import {
  EVIDENCE_CHECKLIST,
  INDIA_REPORTING_CHANNELS,
} from '../engines/reportingGuide';

export const ReportingGuideView: React.FC = () => {
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const toggle = (idx: number) =>
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#DC2626]/35 bg-red-50/70 dark:border-[#F87171]/35 dark:bg-[#1a1116] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#DC2626] dark:text-[#F87171] flex items-center gap-1.5">
              <PhoneCall className="w-4 h-4" /> India Cyber Fraud Action Guide
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
              Where &amp; How to Complain Immediately
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 max-w-2xl">
              If money has already moved, every minute matters. Call <b>1930</b> immediately to freeze the fraudster’s account, or use <b>Sanchar Saathi — Chakshu</b> to report scam calls/SMS/WhatsApp before anyone else loses money.
            </p>
          </div>
          <a
            href="tel:1930"
            className="rounded-xl bg-[#DC2626] text-white dark:bg-[#F87171] dark:text-slate-950 px-5 py-3 text-sm font-bold hover:opacity-90 transition"
          >
            Call 1930 Helpline
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {INDIA_REPORTING_CHANNELS.map((ch) => (
          <div
            key={ch.id}
            className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 flex flex-col justify-between space-y-4 shadow-sm"
          >
            <div className="space-y-3">
              <span className="inline-block rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-700 dark:text-slate-300">
                {ch.badge}
              </span>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {ch.name}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {ch.whenToUse}
              </p>
              <ol className="space-y-2 text-xs text-slate-800 dark:text-slate-200 list-decimal pl-4">
                {ch.steps.map((st, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {st}
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {ch.contactLabel}
              </span>
              {ch.url && (
                <a
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Evidence Checklist */}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111927] p-5 sm:p-6 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          <ShieldAlert className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
          Evidence Checklist Before Filing Your Complaint
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {EVIDENCE_CHECKLIST.map((item, idx) => {
            const done = !!checked[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggle(idx)}
                className={`text-left rounded-xl border p-3 text-xs sm:text-sm flex items-start gap-2.5 transition cursor-pointer ${
                  done
                    ? 'border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/60 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B]'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b111b] text-slate-800 dark:text-slate-200'
                }`}
              >
                {done ? (
                  <CheckSquare className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
                )}
                <span>{item}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
