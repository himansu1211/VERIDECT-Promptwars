import React from 'react';
import type { RiskLevel } from '../engines/types';

export const RiskBadge: React.FC<{ level: RiskLevel; labelOverride?: string }> = ({
  level,
  labelOverride,
}) => {
  if (level === 'HIGH') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DC2626]/40 bg-[#DC2626]/10 text-[#DC2626] dark:border-[#F87171]/45 dark:bg-[#F87171]/15 dark:text-[#F87171] px-3 py-1 text-xs font-bold tracking-wide">
        <span className="h-2 w-2 rounded-full bg-[#DC2626] dark:bg-[#F87171] animate-pulse" />
        {labelOverride || 'SCAM / HIGH RISK'}
      </span>
    );
  }

  if (level === 'MEDIUM') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-600/40 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300 px-3 py-1 text-xs font-bold tracking-wide">
        <span className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-300" />
        {labelOverride || 'CAUTION · VERIFY FIRST'}
      </span>
    );
  }

  // Safe / Verified Low Risk — Mandatory Pista Green
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7BC459] bg-[#EBF7E3] text-[#285A14] dark:border-[#8ED46A]/60 dark:bg-[rgba(142,212,106,0.14)] dark:text-[#A9E58B] px-3 py-1 text-xs font-bold tracking-wide">
      <span className="h-2 w-2 rounded-full bg-[#5EA83C] dark:bg-[#8ED46A]" />
      {labelOverride || 'SAFE / LOW RISK'}
    </span>
  );
};

