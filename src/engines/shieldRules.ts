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
