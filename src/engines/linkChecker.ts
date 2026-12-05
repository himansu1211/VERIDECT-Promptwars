import { auditUrl, extractUrls } from './scamEngine';
import type { UrlAudit } from './types';

export interface LinkCheckReport {
  url: string;
  audit: UrlAudit;
  protocol: string;
  verdictTitle: string;
  whatToDo: string[];
}

export function checkSingleLink(rawLink: string): LinkCheckReport {
  const cleaned = rawLink.trim();
  const audit = auditUrl(cleaned);
  const protocol = /^http:\/\//i.test(cleaned)
    ? 'HTTP (Unencrypted)'
    : /^https:\/\//i.test(cleaned)
      ? 'HTTPS (Encrypted transport — note: phishing sites can also have HTTPS)'
      : 'Assumed HTTPS (no scheme entered)';

  let verdictTitle = 'SAFE / LOW RISK — Matches official or clean domain structure';
  let whatToDo = [
    'Verify that the exact domain name matches the official organization.',
    'Never enter OTPs or UPI PINs if the page was opened from an unexpected SMS.',
  ];

  if (audit.risk === 'HIGH') {
    verdictTitle = 'SCAM / DANGEROUS LINK — Do not open or install';
    whatToDo = [
      'Do NOT tap this link or download any file (especially .apk installers).',
      'Delete the message and block the sender.',
      'If you already opened it and entered credentials, immediately call your bank and 1930.',
    ];
  } else if (audit.risk === 'MEDIUM') {
    verdictTitle = 'CAUTION — Unverified or shortened link';
    whatToDo = [
      'Avoid opening shortened links from unknown numbers.',
      'Open your bank, courier, or shopping app directly instead of tapping this URL.',
    ];
  }

  return {
    url: cleaned,
    audit,
    protocol,
    verdictTitle,
    whatToDo,
  };
}

export { extractUrls };
