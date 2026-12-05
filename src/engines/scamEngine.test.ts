import { describe, expect, it } from 'vitest';
import { analyzeAudioSamples } from './audioAnalyzer';
import { checkSingleLink } from './linkChecker';
import { analyzeScamText, auditPhoneNumber, auditUpiId, redactSensitiveData } from './scamEngine';
import { DEFAULT_SHIELD_CONFIG, evaluateIncomingWithShield } from './shieldRules';

describe('VERIDECT scamEngine', () => {
  it('flags Digital Arrest scams as HIGH risk', () => {
    const res = analyzeScamText(
      'This is CBI Cyber Crime Cell. You are under digital arrest. Do not disconnect the video call and transfer Rs 80,000 to RBI verification safe account.'
    );
    expect(res.riskLevel).toBe('HIGH');
    expect(res.primaryCategory?.id).toBe('digital_arrest');
    expect(res.signals.length).toBeGreaterThanOrEqual(2);
  });

  it('flags Bank KYC + .apk phishing SMS as HIGH risk', () => {
    const res = analyzeScamText(
      'URGENT: Your SBI KYC expires today, account will be blocked in 2 hours. Update at http://sbi-kyc-verify.top/update.apk and share OTP.'
    );
    expect(res.riskLevel).toBe('HIGH');
    expect(res.urlAudits.some((u) => u.isApkDownload && u.risk === 'HIGH')).toBe(true);
  });

  it('returns LOW risk for legitimate bank debit alert', () => {
    const res = analyzeScamText(
      'Alert: INR 450.00 debited from A/c XX4821 at Coffee House via UPI. Visit https://www.sbi.co.in if unauthorized.'
    );
    expect(res.riskLevel).toBe('LOW');
    expect(res.urlAudits[0]?.risk).toBe('LOW');
  });

  it('redacts sensitive Aadhaar, PAN, and phone numbers', () => {
    const masked = redactSensitiveData('PAN ABCDE1234F Aadhaar 1234 5678 9012 phone +91 9876543210');
    expect(masked).toContain('[PAN REDACTED]');
    expect(masked).toContain('[AADHAAR/CARD REDACTED]');
    expect(masked).toContain('[PHONE/ACCOUNT REDACTED]');
  });
});

describe('VERIDECT linkChecker, phone & UPI checks', () => {
  it('detects lookalike brand + .apk URL as HIGH risk', () => {
    const rep = checkSingleLink('http://hdfc-kyc-update.xyz/app.apk');
    expect(rep.audit.risk).toBe('HIGH');
    expect(rep.audit.isApkDownload).toBe(true);
  });

  it('marks official .gov.in and bank domains as LOW risk', () => {
    const rep = checkSingleLink('https://cybercrime.gov.in');
    expect(rep.audit.risk).toBe('LOW');
  });

  it('flags offshore +855 VoIP caller origin as HIGH risk', () => {
    const res = auditPhoneNumber('+855 92 441 820');
    expect(res.risk).toBe('HIGH');
    expect(res.countryCode).toContain('Cambodia');
  });

  it('flags impersonated RBI/CyberCell UPI handles as HIGH risk', () => {
    const res = auditUpiId('cybercell.verify@okicici');
    expect(res.risk).toBe('HIGH');
  });
});

describe('VERIDECT audioAnalyzer & shieldRules', () => {
  it('analyzes PCM audio buffer and returns waveform & metrics', () => {
    const sr = 16000;
    const buf = new Float32Array(sr * 1.5);
    for (let i = 0; i < buf.length; i++) {
      buf[i] = Math.sin((2 * Math.PI * 180 * i) / sr) * 0.4;
    }
    const res = analyzeAudioSamples(buf, sr);
    expect(res.durationSec).toBeCloseTo(1.5, 1);
    expect(res.waveformPeaks.length).toBe(48);
  });

  it('blocks incoming Digital Arrest message under default Shield rules', () => {
    const entry = evaluateIncomingWithShield(
      {
        channel: 'WhatsApp',
        sender: '+855 92 441 820',
        content: 'You are under digital arrest. Stay on video call.',
      },
      DEFAULT_SHIELD_CONFIG
    );
    expect(entry.action).toBe('BLOCKED');
    expect(entry.riskLevel).toBe('HIGH');
  });

  it('allows normal verified bank SMS under default Shield rules', () => {
    const entry = evaluateIncomingWithShield(
      {
        channel: 'SMS',
        sender: 'AD-HDFCBK',
        content: 'INR 250 debited via UPI. Visit https://www.hdfcbank.com if unauthorized.',
      },
      DEFAULT_SHIELD_CONFIG
    );
    expect(entry.action).toBe('ALLOWED');
    expect(entry.riskLevel).toBe('LOW');
  });
});
