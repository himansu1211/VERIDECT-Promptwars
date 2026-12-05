import { describe, expect, it } from 'vitest';
import {
  analyzeScamText,
  auditUrl,
  extractIndianPhoneNumbers,
  redactSensitiveData,
} from './scamEngine';
import {
  DEFAULT_SHIELD_CONFIG,
  evaluateIncomingWithShield,
  type ShieldConfig,
} from './shieldRules';

const withKeyword = (keyword: string): ShieldConfig => ({
  ...DEFAULT_SHIELD_CONFIG,
  customBlockedKeywords: [keyword],
});

const withDomain = (domain: string): ShieldConfig => ({
  ...DEFAULT_SHIELD_CONFIG,
  customBlockedDomains: [domain],
});

describe('VERIDECT category coverage', () => {
  it('detects an instant-loan / processing-fee trap', () => {
    const res = analyzeScamText(
      'Pre-approved personal loan sanctioned! No documents needed, CIBIL not required. Pay Rs 1,999 processing fee to release funds.'
    );
    expect(res.signals.some((s) => s.category === 'loan_app')).toBe(true);
    expect(res.riskLevel).not.toBe('LOW');
  });

  it('detects an electricity / utility disconnection threat', () => {
    const res = analyzeScamText(
      'Dear consumer, your electricity bill of Rs 1,860 is unpaid. Power will be disconnected tonight. Pay immediately.'
    );
    expect(res.signals.some((s) => s.category === 'utility_bill')).toBe(true);
  });

  it('detects a prize / lottery winner fee demand', () => {
    const res = analyzeScamText(
      'Congratulations! Your number has won in the KBC lucky draw. To claim your prize pay a small processing tax now.'
    );
    expect(res.signals.some((s) => s.category === 'prize_lottery')).toBe(true);
    expect(res.riskLevel).toBe('HIGH');
  });

  it('detects a guaranteed-return investment group', () => {
    const res = analyzeScamText(
      'Join our VIP trading group for guaranteed returns. Double your money with expert stock tips in 30 days.'
    );
    expect(res.signals.some((s) => s.category === 'investment_trap')).toBe(true);
    expect(res.riskLevel).toBe('HIGH');
  });
});

describe('VERIDECT extractIndianPhoneNumbers', () => {
  it('normalizes Indian mobiles and ignores offshore numbers', () => {
    const numbers = extractIndianPhoneNumbers(
      'Call +91 98765 43210 or 9123456780, also reached at +855 92 441 820.'
    );
    expect(numbers).toContain('9876543210');
    expect(numbers).toContain('9123456780');
    expect(numbers).not.toContain('85592441820');
  });
});

describe('VERIDECT redaction edge cases', () => {
  it('redacts spaced phone numbers and card-like sequences', () => {
    const masked = redactSensitiveData('Reach me on 98 7654 3210, card 1234 5678 9012.');
    expect(masked).not.toContain('98 7654 3210');
    expect(masked).toContain('[AADHAAR/CARD REDACTED]');
  });
});

describe('VERIDECT shield custom rules', () => {
  it('blocks content matching a custom keyword rule', () => {
    const entry = evaluateIncomingWithShield(
      { channel: 'WhatsApp', sender: '+91 90000 00000', content: 'Invest in bitcoin and earn 10x profit.' },
      withKeyword('bitcoin')
    );
    expect(entry.action).toBe('BLOCKED');
    expect(entry.matchedRule).toContain('bitcoin');
  });

  it('blocks links to a custom blocked domain', () => {
    const entry = evaluateIncomingWithShield(
      { channel: 'SMS', sender: '+91 90000 00000', content: 'Visit http://evil.example/claim now' },
      withDomain('evil.example')
    );
    expect(entry.action).toBe('BLOCKED');
    expect(entry.matchedRule.toLowerCase()).toContain('domain');
  });

  it('quarantines medium-risk pressure phrasing', () => {
    const entry = evaluateIncomingWithShield(
      { channel: 'SMS', sender: '+91 90000 00000', content: 'Act fast, today only offer.' },
      DEFAULT_SHIELD_CONFIG
    );
    expect(entry.action).toBe('QUARANTINED');
    expect(entry.riskLevel).toBe('MEDIUM');
  });
});

describe('VERIDECT auditUrl', () => {
  it('marks untrusted URL shorteners as MEDIUM risk', () => {
    const audit = auditUrl('https://bit.ly/abc123');
    expect(audit.isShortener).toBe(true);
    expect(audit.risk).toBe('MEDIUM');
  });

  it('handles malformed URLs safely without throwing', () => {
    const audit = auditUrl('http://');
    expect(['LOW', 'MEDIUM', 'HIGH']).toContain(audit.risk);
  });
});
