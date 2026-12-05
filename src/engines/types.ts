export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export type ScamCategoryId =
  | 'digital_arrest'
  | 'bank_kyc'
  | 'otp_screen_share'
  | 'phishing_link'
  | 'upi_collect_trap'
  | 'voice_clone_family'
  | 'courier_customs'
  | 'job_investment'
  | 'loan_app'
  | 'utility_bill'
  | 'prize_lottery'
  | 'investment_trap';

export type HookTacticId =
  | 'authority'
  | 'urgency'
  | 'secrecy'
  | 'fear'
  | 'greed';

export interface SignalMatch {
  id: string;
  category: ScamCategoryId;
  label: string;
  explanation: string;
  advice: string;
  weight: number;
  matchedText: string;
  startIndex: number;
  endIndex: number;
}

export interface HookTactic {
  id: HookTacticId;
  name: string;
  description: string;
  evidence: string[];
  intensity: number; // 0-100
}

export interface UrlAudit {
  rawUrl: string;
  hostname: string;
  risk: RiskLevel;
  reasons: string[];
  isShortener: boolean;
  isApkDownload: boolean;
  spoofedBrand?: string;
}

export interface PhoneAudit {
  normalized: string;
  display: string;
  countryCode: string;
  isValidIndianMobile: boolean;
  isOfficialServicePrefix: boolean;
  risk: RiskLevel;
  flags: string[];
  reportCount: number;
  reportedCategory?: string;
  notes?: string;
}

export interface UpiAudit {
  handle: string;
  pspSuffix: string;
  risk: RiskLevel;
  reasons: string[];
}

export interface ScamAnalysisResult {
  riskScore: number; // 0-100
  riskLevel: RiskLevel;
  headline: string;
  calmSummary: string;
  readAloudText: string;
  primaryCategory: {
    id: ScamCategoryId;
    title: string;
    realityCheck: string;
  } | null;
  signals: SignalMatch[];
  hookTactics: HookTactic[];
  urlAudits: UrlAudit[];
  upiHandles: UpiAudit[];
  safeReplyScript: string;
  actionSteps: string[];
  highlightSpans: Array<{ start: number; end: number; label: string; severity: RiskLevel }>;
}

export interface AcousticAnalysisResult {
  durationSec: number;
  sampleRate: number;
  rmsLevel: number;
  spectralFlatness: number; // 0-1
  highFreqRatio: number; // 0-1
  silenceRatio: number; // 0-1
  cadenceUniformity: number; // 0-100
  zcrVariance: number;
  syntheticLikelihoodScore: number; // 0-100
  verdict: 'SUSPICIOUS_SYNTHETIC' | 'VOIP_OR_SCRIPTED' | 'NATURAL_SPEECH_LIKELY';
  headline: string;
  findings: Array<{ label: string; detail: string; severity: RiskLevel }>;
  waveformPeaks: number[];
}

export interface PanicScenario {
  id: string;
  shortTitle: string;
  callerClaim: string;
  iconName: 'shield-alert' | 'landmark' | 'users' | 'package';
  category: ScamCategoryId;
  verdictHeadline: string;
  realityCheck: string;
  whatTheyWant: string;
  doNow: string[];
  neverDo: string[];
  hangUpScript: string;
  familyAlertTemplate: string;
  readAloudScript: string;
}
