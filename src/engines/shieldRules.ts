import { analyzeScamText, auditPhoneNumber, extractIndianPhoneNumbers, extractUrls } from './scamEngine';
import type { RiskLevel } from './types';

export type RuleKind = 'keyword' | 'sender' | 'domain';
export type RuleAction = 'block' | 'quarantine';
export interface ShieldRule { id: string; kind: RuleKind; value: string; action: RuleAction; enabled: boolean }
export interface ShieldDecision { risk: RiskLevel; action: 'BLOCKED' | 'QUARANTINED' | 'ALLOWED'; reasons: string[] }
const STORAGE_KEY = 'veridect-shield-rules-v1';
const TYPES = new Set<RuleKind>(['keyword', 'sender', 'domain']);
const ACTIONS = new Set<RuleAction>(['block', 'quarantine']);

export function getShieldRules(): ShieldRule[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.filter((item): item is ShieldRule => item && typeof item.id === 'string' && TYPES.has(item.kind) && typeof item.value === 'string' && ACTIONS.has(item.action) && typeof item.enabled === 'boolean') : [];
  } catch { return []; }
}
export function saveShieldRules(rules: ShieldRule[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rules)); } catch { /* storage may be disabled */ }
}
export function makeShieldRule(kind: RuleKind, value: string, action: RuleAction): ShieldRule | null {
  const clean = value.trim().slice(0, 120);
  if (!clean || !TYPES.has(kind) || !ACTIONS.has(action)) return null;
  if (kind === 'sender' && !auditPhoneNumber(clean).isValidIndianMobile) return null;
  if (kind === 'domain' && !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(clean)) return null;
  return { id: crypto.randomUUID(), kind, value: clean, action, enabled: true };
}
export function decideShieldAction(text: string, rules: ShieldRule[], protectionEnabled: boolean, blockHighRisk: boolean, quarantineMedium: boolean): ShieldDecision {
  const analysis = analyzeScamText(text);
  if (!protectionEnabled) return { risk: analysis.riskLevel, action: 'ALLOWED', reasons: [] };
  const numbers = extractIndianPhoneNumbers(text);
  const urls = extractUrls(text).map((url) => { try { return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase(); } catch { return ''; } });
  const matches = rules.filter((rule) => rule.enabled && (rule.kind === 'keyword' ? text.toLowerCase().includes(rule.value.toLowerCase()) : rule.kind === 'sender' ? numbers.includes(auditPhoneNumber(rule.value).normalized) : urls.some((host) => host === rule.value.toLowerCase() || host.endsWith(`.${rule.value.toLowerCase()}`))));
  const reasons = matches.map((rule) => `${rule.kind} rule: ${rule.value} (${rule.action})`);
  if (blockHighRisk && analysis.riskLevel === 'HIGH') reasons.push('High-risk scam pattern');
  if (quarantineMedium && analysis.riskLevel === 'MEDIUM') reasons.push('Caution-level pattern');
  const action = matches.some((rule) => rule.action === 'block') || (blockHighRisk && analysis.riskLevel === 'HIGH') ? 'BLOCKED' : matches.some((rule) => rule.action === 'quarantine') || (quarantineMedium && analysis.riskLevel === 'MEDIUM') ? 'QUARANTINED' : 'ALLOWED';
  return { risk: analysis.riskLevel, action, reasons };
}

/* ------------------------------------------------------------------ *
 * Shield config + quarantine log (used by the Protection Shield view)
 * ------------------------------------------------------------------ */

export type ShieldChannel = 'WhatsApp' | 'SMS' | 'Call' | 'Link';

export interface ShieldConfig {
  blockKnownScamNumbers: boolean;
  blockHighRiskScamTriggers: boolean;
  blockDangerousLinks: boolean;
  quarantineMediumRisk: boolean;
  customBlockedSenders: string[];
  customBlockedDomains: string[];
  customBlockedKeywords: string[];
}

export interface QuarantineLogEntry {
  id: string;
  channel: ShieldChannel;
  senderOrSource: string;
  contentPreview: string;
  action: 'BLOCKED' | 'QUARANTINED' | 'ALLOWED';
  riskLevel: RiskLevel;
  matchedRule: string;
  timestamp: string;
}

export interface ShieldIncomingEvent {
  channel: ShieldChannel;
  sender: string;
  content: string;
}

const CONFIG_KEY = 'veridect-shield-config-v1';
const LOG_KEY = 'veridect-quarantine-log-v1';

const DEFAULT_SHIELD_CONFIG: ShieldConfig = {
  blockKnownScamNumbers: true,
  blockHighRiskScamTriggers: true,
  blockDangerousLinks: true,
  quarantineMediumRisk: true,
  customBlockedSenders: [],
  customBlockedDomains: [],
  customBlockedKeywords: [],
};
export { DEFAULT_SHIELD_CONFIG };

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

export function loadShieldConfig(): ShieldConfig {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}') as Partial<ShieldConfig>;
    return {
      ...DEFAULT_SHIELD_CONFIG,
      ...raw,
      customBlockedSenders: asStringArray(raw.customBlockedSenders),
      customBlockedDomains: asStringArray(raw.customBlockedDomains),
      customBlockedKeywords: asStringArray(raw.customBlockedKeywords),
    };
  } catch {
    return { ...DEFAULT_SHIELD_CONFIG };
  }
}

export function saveShieldConfig(config: ShieldConfig): void {
  try { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); } catch { /* storage may be disabled */ }
}

export function loadQuarantineLog(): QuarantineLogEntry[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
    return Array.isArray(value)
      ? value.filter((entry): entry is QuarantineLogEntry =>
          !!entry && typeof entry === 'object' &&
          typeof (entry as QuarantineLogEntry).id === 'string' &&
          typeof (entry as QuarantineLogEntry).contentPreview === 'string')
      : [];
  } catch { return []; }
}

export function saveQuarantineLog(log: QuarantineLogEntry[]): void {
  try { localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(0, 50))); } catch { /* storage may be disabled */ }
}

const SCAM_PREFIXES = ['+855', '+95', '+856', '+92', '+234', '+373'];
const RISKY_TLDS = ['.top', '.xyz', '.click', '.zip', '.live', '.tk', '.cf', '.gq'];
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at'];

function hasScamPrefix(value: string): boolean {
  const compact = value.replace(/[\s().-]/g, '');
  return SCAM_PREFIXES.some((prefix) => compact.startsWith(prefix));
}

function hostnamesIn(text: string): string[] {
  return extractUrls(text)
    .map((url) => {
      try { return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase(); }
      catch { return ''; }
    })
    .filter(Boolean);
}

function hasDangerousLink(text: string): boolean {
  if (/\.apk\b/i.test(text)) return true;
  return hostnamesIn(text).some((host) =>
    RISKY_TLDS.some((tld) => host.endsWith(tld)) ||
    SHORTENERS.includes(host) ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host));
}

export function evaluateIncomingWithShield(event: ShieldIncomingEvent, config: ShieldConfig): QuarantineLogEntry {
  const content = event.content;
  const lower = content.toLowerCase();
  const senderDigits = auditPhoneNumber(event.sender).normalized;
  const numbers = extractIndianPhoneNumbers(content);
  const hosts = hostnamesIn(content);
  const analysis = analyzeScamText(content);

  const senderRule = config.customBlockedSenders.find((value) => {
    const normalized = auditPhoneNumber(value).normalized;
    return (!!normalized && (normalized === senderDigits || numbers.includes(normalized))) ||
      event.sender.toLowerCase().includes(value.toLowerCase());
  });
  const domainRule = config.customBlockedDomains.find((domain) =>
    hosts.some((host) => host === domain.toLowerCase() || host.endsWith(`.${domain.toLowerCase()}`)));
  const keywordRule = config.customBlockedKeywords.find((keyword) => lower.includes(keyword.toLowerCase()));

  let action: QuarantineLogEntry['action'] = 'ALLOWED';
  let matchedRule = 'No rule matched';

  if (senderRule) {
    action = 'BLOCKED';
    matchedRule = `Blocked sender: ${senderRule}`;
  } else if (domainRule) {
    action = 'BLOCKED';
    matchedRule = `Blocked domain: ${domainRule}`;
  } else if (keywordRule) {
    action = 'BLOCKED';
    matchedRule = `Blocked keyword: “${keywordRule}”`;
  } else if (config.blockKnownScamNumbers && (hasScamPrefix(event.sender) || hasScamPrefix(content))) {
    action = 'BLOCKED';
    matchedRule = 'Known scam / offshore VoIP number';
  } else if (config.blockHighRiskScamTriggers && analysis.riskLevel === 'HIGH') {
    action = 'BLOCKED';
    matchedRule = analysis.primaryCategory?.title || 'High-risk scam trigger';
  } else if (config.blockDangerousLinks && hasDangerousLink(content)) {
    action = 'BLOCKED';
    matchedRule = 'High-risk phishing / .apk link';
  } else if (config.quarantineMediumRisk && analysis.riskLevel === 'MEDIUM') {
    action = 'QUARANTINED';
    matchedRule = 'Medium-risk pattern — held for review';
  }

  return {
    id: crypto.randomUUID(),
    channel: event.channel,
    senderOrSource: event.sender || 'Unknown',
    contentPreview: content.length > 180 ? `${content.slice(0, 180)}…` : content,
    action,
    riskLevel: analysis.riskLevel,
    matchedRule,
    timestamp: new Date().toLocaleString(),
  };
}
