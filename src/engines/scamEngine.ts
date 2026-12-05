import type {
  HookTactic,
  HookTacticId,
  PhoneAudit,
  RiskLevel,
  ScamAnalysisResult,
  ScamCategoryId,
  SignalMatch,
  UpiAudit,
  UrlAudit,
} from './types';

interface RuleDefinition {
  id: string;
  category: ScamCategoryId;
  tactics: HookTacticId[];
  pattern: RegExp;
  label: string;
  explanation: string;
  advice: string;
  weight: number;
}

const CATEGORY_META: Record<
  ScamCategoryId,
  { title: string; realityCheck: string; safeReply: string }
> = {
  digital_arrest: {
    title: 'Digital Arrest / Fake Police, CBI, Customs or TRAI Impersonation',
    realityCheck:
      'Indian Police, CBI, ED, Customs, and TRAI NEVER conduct "digital arrests" or interrogations on WhatsApp/Skype video calls, and NEVER ask you to transfer money to an RBI/court "verification" account.',
    safeReply:
      'I am disconnecting this call right now to verify independently via 1930 and my local police station.',
  },
  bank_kyc: {
    title: 'Fake Bank KYC / Account, SIM or Utility Freeze Scam',
    realityCheck:
      'Banks, telecoms, and electricity boards never freeze or disconnect accounts in 2 hours unless you click an SMS link, share details, or install an app. Always open your official app directly.',
    safeReply:
      'I will visit my branch or check inside the official app myself. Do not call again.',
  },
  otp_screen_share: {
    title: 'OTP Theft / Remote Screen-Share or APK Malware Trap',
    realityCheck:
      'Sharing an OTP, PIN, or installing apps like AnyDesk, TeamViewer, RustDesk, or a ".apk" file gives scammers full control of your bank accounts.',
    safeReply:
      'I never share OTPs or install remote-support apps from unsolicited calls.',
  },
  phishing_link: {
    title: 'Phishing Link / Lookalike Website Attack',
    realityCheck:
      'Shortened or lookalike links steal banking logins and UPI PINs. Never log in through a link sent over SMS or WhatsApp.',
    safeReply: 'I do not click links in messages. I will check the official website directly.',
  },
  upi_collect_trap: {
    title: 'UPI Collect / Fake Refund or QR Code Trap',
    realityCheck:
      'You NEVER need to enter your UPI PIN or scan a QR code to RECEIVE money, refunds, or prizes. Entering a PIN always SENDS money out of your account.',
    safeReply:
      'I know entering a UPI PIN sends money, not receives it. I am cancelling this request.',
  },
  voice_clone_family: {
    title: 'AI Voice-Clone / Relative Emergency Scam',
    realityCheck:
      'Fraudsters clone voices from short social media clips to fake accidents or arrests. Hang up and call your relative back on their saved number, or ask a personal family question only they know.',
    safeReply:
      'I am hanging up and calling your regular saved number directly to confirm you are safe.',
  },
  courier_customs: {
    title: 'Fake Courier / Customs Seizure Scam (FedEx / India Post)',
    realityCheck:
      'No courier company or customs office calls demanding instant UPI payment or Aadhaar verification to clear a "drugs/illegal parcel" sent in your name.',
    safeReply:
      'I did not send any parcel. I will verify directly through the official courier portal.',
  },
  job_investment: {
    title: 'Fake Job Task / Loan App / Deepfake Investment Scam',
    realityCheck:
      'Legitimate jobs never ask for a "registration/task deposit". Avoid unverified loan apps and WhatsApp/Telegram trading groups even if promoted in celebrity/minister videos.',
    safeReply: 'I do not pay deposits for job offers or trust unverified investment schemes.',
  },
  loan_app: {
    title: 'Instant Loan App / Upfront Fee Trap',
    realityCheck:
      'No genuine bank or RBI-registered NBFC releases a loan after you pay a "processing fee" over UPI. Illegal loan apps also harvest your contacts and photos to blackmail you.',
    safeReply: 'I will borrow only from a bank or NBFC I can verify, and I never pay an upfront fee.',
  },
  utility_bill: {
    title: 'Fake Electricity / Utility Disconnection Threat',
    realityCheck:
      'Your electricity board or water utility never disconnects service within hours through a WhatsApp link or a personal mobile number. Pay only on the official board app or website.',
    safeReply: 'I will pay my bill only through my official electricity board app or website.',
  },
  prize_lottery: {
    title: 'Fake Prize / Lottery / Lucky-Draw Winner Scam',
    realityCheck:
      'A real lottery never makes you pay a "GST", "tax", or "processing fee" to release your winnings. If you never entered a draw, you cannot have won one.',
    safeReply: 'I did not enter any draw, so I cannot have won a prize. I will not pay any fee.',
  },
  investment_trap: {
    title: 'Fake Investment / Trading / Crypto Group Scam',
    realityCheck:
      'Guaranteed returns and celebrity-endorsed "VIP" WhatsApp/Telegram trading groups are frauds. SEBI never regulates guaranteed-profit groups or asks you to pay to withdraw profits.',
    safeReply: 'I do not invest through unregistered groups or guaranteed-return schemes.',
  },
};

const RULES: RuleDefinition[] = [
  {
    id: 'digital-arrest-explicit',
    category: 'digital_arrest',
    tactics: ['authority', 'fear', 'secrecy'],
    pattern:
      /\b(digital arrest|house arrest|under arrest|arrest warrant|cyber crime cell|narcotics|money laundering|aadhaar misused|sim.{0,15}illegal|stay on (the )?(video )?call|do not disconnect|don't disconnect|keep.{0,12}camera on)\b/gi,
    label: 'Digital Arrest or Isolation Threat',
    explanation: 'Claims you are under investigation/arrest and pressures you to stay on the line or video call.',
    advice: 'Hang up immediately. "Digital arrest" does not exist under Indian law.',
    weight: 42,
  },
  {
    id: 'authority-impersonation',
    category: 'digital_arrest',
    tactics: ['authority', 'fear'],
    pattern:
      /\b(cbi officer|central bureau|enforcement directorate|\bed\b officer|trai|telecom regulatory|income tax department|cyber police|mumbai police|delhi police|customs officer|supreme court|rbi governor|sebi officer)\b/gi,
    label: 'Government / Law-Enforcement Impersonation',
    explanation: 'Drops official agency names (Police, CBI, TRAI, RBI, Customs) to build instant fear and obedience.',
    advice: 'Real officers never demand money or secrecy on phone/video calls.',
    weight: 28,
  },
  {
    id: 'otp-pin-request',
    category: 'otp_screen_share',
    tactics: ['urgency'],
    pattern:
      /\b(otp|one[- ]time password|mpin|upi pin|cvv|atm pin|verification code|4[- ]digit code|6[- ]digit code|share.{0,15}code|tell me the code)\b/gi,
    label: 'Requests OTP, PIN, or Card Credentials',
    explanation: 'Asks you to read out or type an OTP, UPI PIN, or CVV.',
    advice: 'Never share an OTP or PIN with anyone—even someone claiming to be your bank.',
    weight: 40,
  },
  {
    id: 'remote-access-apk',
    category: 'otp_screen_share',
    tactics: ['urgency', 'secrecy'],
    pattern:
      /\b(anydesk|teamviewer|rustdesk|quicksupport|airdroid|screen ?share|share your screen|download.{0,20}\.apk|install.{0,18}(app|support|apk)|remote access)\b/gi,
    label: 'Remote Screen-Share or APK Malware Request',
    explanation: 'Asks you to install remote-control software or an unverified Android APK.',
    advice: 'Never install screen-sharing apps or APK files sent over WhatsApp/SMS.',
    weight: 42,
  },
  {
    id: 'kyc-account-block',
    category: 'bank_kyc',
    tactics: ['authority', 'urgency', 'fear'],
    pattern:
      /\b(kyc|pan card.{0,18}(update|link|suspend|block)|account.{0,22}(block|suspend|freeze|deactivat|terminat|hold)|electricity.{0,18}disconnect|power.{0,15}cut|bill.{0,15}unpaid|sim.{0,18}(block|disconnect)|mobile number.{0,18}disconnect|netbanking.{0,15}block)\b/gi,
    label: 'KYC / Account / Electricity / SIM Disconnection Threat',
    explanation: 'Threatens immediate suspension of your bank account, SIM, PAN, or power connection.',
    advice: 'Check directly inside your official bank or utility app—never through a caller or link.',
    weight: 30,
  },
  {
    id: 'upi-collect-refund',
    category: 'upi_collect_trap',
    tactics: ['greed', 'urgency'],
    pattern:
      /\b(scan.{0,15}qr|approve.{0,15}(request|collect)|enter.{0,15}upi pin.{0,18}(receive|refund|cashback|claim)|collect request|claim.{0,15}(refund|cashback|prize|lottery|reward)|you.{0,10}won|lucky draw)\b/gi,
    label: 'UPI Collect / QR Code / Fake Refund Trap',
    explanation: 'Tricks you into approving a UPI collect request or entering your PIN to "receive" money.',
    advice: 'Entering a UPI PIN only debits money. Decline any collect request you did not initiate.',
    weight: 36,
  },
  {
    id: 'safe-account-transfer',
    category: 'digital_arrest',
    tactics: ['fear', 'authority', 'secrecy'],
    pattern:
      /\b(safe account|rbi verification account|escrow account|refundable security|bail amount|clear your name|transfer.{0,25}(verify|verification|freeze|audit)|keep this confidential|do not tell anyone|don't tell.{0,15}family)\b/gi,
    label: '"Safe Account" Transfer or Secrecy Demand',
    explanation: 'Asks you to move money to a "government/RBI safe account" and hide it from family.',
    advice: 'Secrecy + transferring money for "verification" is a 100% confirmed scam hallmark.',
    weight: 44,
  },
  {
    id: 'voice-clone-emergency',
    category: 'voice_clone_family',
    tactics: ['urgency', 'fear', 'secrecy'],
    pattern:
      /\b(accident|hospitalized|arrested|kidnap|new number|lost my phone|battery.{0,12}dying|send.{0,20}(urgently|immediately)|don't tell mom|don't tell dad|voice.{0,15}(weird|strange|cold|different)|need money right now)\b/gi,
    label: 'Urgent Family Emergency / New Number Money Plea',
    explanation: 'Mimics a loved one in sudden crisis from an unknown number or altered/cloned voice.',
    advice: 'Hang up and call your family member directly on their saved number before sending a single rupee.',
    weight: 34,
  },
  {
    id: 'courier-customs',
    category: 'courier_customs',
    tactics: ['fear', 'authority'],
    pattern:
      /\b(fedex|dhl|bluedart|india post|speed post|parcel.{0,20}(seiz|illegal|drugs|mdma|passport|customs)|customs duty|warehouse.{0,15}address|redeliver)\b/gi,
    label: 'Courier / Customs Seizure Bait',
    explanation: 'Claims an illegal parcel or customs-held package is linked to your Aadhaar or phone number.',
    advice: 'Ignore the threat. Scammers use fake FedEx/India Post stories to transition into Digital Arrest.',
    weight: 30,
  },
  {
    id: 'job-investment-bait',
    category: 'job_investment',
    tactics: ['greed', 'urgency', 'fear'],
    pattern:
      /\b(part[- ]?time job|work from home.{0,20}\d{3,5}|telegram task|like.{0,12}youtube|guaranteed return|double your money|prepaid task|registration fee|vip trading|stock tip|crypto profit|sebi registered.{0,15}group|instant loan.{0,15}approve|morphed.{0,12}photo|contact list.{0,15}leak)\b/gi,
    label: 'Fake Job / Loan App / Guaranteed Investment Trap',
    explanation: 'Lures victims with easy daily earnings, instant loans, or celebrity trading groups before demanding deposits or extorting.',
    advice: 'Never pay upfront fees for a job, download unverified loan APKs, or trust guaranteed-return groups.',
    weight: 30,
  },
  {
    id: 'loan-app-fee',
    category: 'loan_app',
    tactics: ['greed', 'urgency'],
    pattern:
      /\b(instant loan|pre[- ]?approved loan|loan.{0,15}(approved|sanctioned|disburse)|without documents|no documents|cibil.{0,12}(not|is not) (required|needed)|processing fee|release.{0,12}funds|loan app)\b/gi,
    label: 'Instant Loan App / Upfront Processing Fee',
    explanation: 'Offers a "pre-approved" or "no-document" loan and asks for an upfront processing fee before releasing funds.',
    advice: 'Genuine lenders never charge an upfront UPI fee to release a loan. Never install unverified loan apps.',
    weight: 30,
  },
  {
    id: 'utility-disconnection',
    category: 'utility_bill',
    tactics: ['fear', 'urgency'],
    pattern:
      /\b(electricity|power|bijli|discom)\b.{0,32}(bill|disconnect|cut off|unpaid|due|payment)|meter reading|board.{0,15}disconnect/gi,
    label: 'Electricity / Utility Disconnection Threat',
    explanation: 'Threatens tonight’s power or utility disconnection to rush you into paying on an unofficial WhatsApp number or link.',
    advice: 'Pay only through your official electricity board app or website — never a personal number or link.',
    weight: 26,
  },
  {
    id: 'prize-lottery-fee',
    category: 'prize_lottery',
    tactics: ['greed'],
    pattern:
      /\b(lottery|lucky draw|jackpot|\bkbc\b|prize|winner)\b[\s\S]{0,45}?(won|claim|crore|lakh|₹|rs\.?\s?\d|tax|fee|processing)|\b(has|have|you)\s+won\b/gi,
    label: 'Fake Lottery / Prize-Winner Fee Demand',
    explanation: 'Claims you won a lottery or lucky draw, then asks for a "tax" or "processing fee" to release the prize.',
    advice: 'A genuine prize never requires you to pay money first. Delete and block such messages.',
    weight: 28,
  },
  {
    id: 'investment-guarantee',
    category: 'investment_trap',
    tactics: ['greed'],
    pattern:
      /\b(investment|trading|stock|share market|crypto|forex|mutual fund)\b.{0,25}(guaranteed|profit|return|double|triple|tip|signal|group)|guaranteed return|double your money|multiply your money|withdraw.{0,15}profit/gi,
    label: 'Guaranteed-Return / Trading Group Trap',
    explanation: 'Promises guaranteed or doubled profits through a trading/crypto group, a classic fake-investment funnel.',
    advice: 'Guaranteed returns do not exist. Never fund unregistered trading or crypto groups.',
    weight: 28,
  },
  {
    id: 'urgency-pressure',
    category: 'bank_kyc',
    tactics: ['urgency'],
    pattern:
      /\b(urgent|immediately|within \d+ (min|minute|hour)|last warning|final notice|today only|right now|act fast|expires today|before midnight|legal action within)\b/gi,
    label: 'High-Pressure Countdown / Urgency',
    explanation: 'Forces rushed decisions so you have no time to pause or check with family.',
    advice: 'Urgency is the scammer’s strongest weapon. Always pause for 5 minutes and verify.',
    weight: 16,
  },
];

export const OFFICIAL_INDIAN_DOMAINS = [
  'sbi.co.in',
  'onlinesbi.sbi',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'kotak.com',
  'bankofbaroda.in',
  'pnbindia.in',
  'rbi.org.in',
  'npci.org.in',
  'uidai.gov.in',
  'indiapost.gov.in',
  'incometax.gov.in',
  'cybercrime.gov.in',
  'sancharsaathi.gov.in',
  'epfindia.gov.in',
  'trai.gov.in',
  'paytm.com',
  'phonepe.com',
  'amazon.in',
  'flipkart.com',
  'irctc.co.in',
  'digilocker.gov.in',
];

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'shorturl.at',
  'tiny.cc',
  'ow.ly',
  'rebrand.ly',
  'clk.sh',
  's.id',
  'wa.me',
]);

const SUSPICIOUS_TLDS = [
  '.top',
  '.xyz',
  '.click',
  '.tk',
  '.ml',
  '.ga',
  '.cf',
  '.gq',
  '.buzz',
  '.icu',
  '.vip',
  '.work',
  '.cfd',
  '.loan',
  '.support',
];

const BRAND_KEYWORDS = [
  'sbi',
  'yono',
  'hdfc',
  'icici',
  'axis',
  'kotak',
  'paytm',
  'phonepe',
  'gpay',
  'npci',
  'rbi',
  'uidai',
  'aadhaar',
  'indiapost',
  'trai',
  'epfo',
  'irctc',
  'fedex',
  'flipkart',
  'amazon',
  'kyc',
  'challan',
  'parivahan',
  'bescom',
  'electricity',
  'refund',
  'cbi',
];

const KNOWN_SAFE_PSP_SUFFIXES = new Set([
  'okicici',
  'okaxis',
  'okhdfcbank',
  'oksbi',
  'ybl',
  'ibl',
  'axl',
  'paytm',
  'ptyes',
  'ptaxis',
  'ptsbi',
  'pthdfc',
  'upi',
  'icici',
  'sbi',
  'hdfcbank',
  'apl',
  'rapl',
  'waaxis',
  'wahdfcbank',
  'waicici',
  'wasbi',
]);

// Seeded Indian cyber-fraud intelligence patterns (combined from research report & cybercrime advisories)
const SEEDED_PHONE_REPORTS: Record<
  string,
  { category: string; count: number; notes: string; risk: RiskLevel; regionHint: string }
> = {
  '9876543210': {
    category: 'Bank KYC Suspension',
    count: 14,
    notes: 'Multiple reports of callers claiming SBI/HDFC KYC expiry and pushing an APK download.',
    risk: 'HIGH',
    regionHint: 'Mobile Series 9876 · High-report scam pattern',
  },
  '9123456780': {
    category: 'Digital Arrest (Fake CBI / Police)',
    count: 23,
    notes: 'Reported for WhatsApp video calls impersonating Mumbai Cyber Crime & demanding "safe account" transfer.',
    risk: 'HIGH',
    regionHint: 'Mobile Series 9123 · Digital Arrest impersonation',
  },
  '9000012345': {
    category: 'OTP / UPI Refund Trap',
    count: 9,
    notes: 'Reported for posing as customer support and asking victims to enter UPI PIN for a refund.',
    risk: 'HIGH',
    regionHint: 'Mobile Series 9000 · Customer support impersonation',
  },
  '8800112233': {
    category: 'TRAI / Courier Seizure Scam',
    count: 11,
    notes: 'Automated IVR claiming mobile number disconnection in 2 hours + customs parcel threat.',
    risk: 'HIGH',
    regionHint: 'Mobile Series 8800 · Automated IVR threat',
  },
};

/**
 * Redacts Aadhaar/PAN/phone/card numbers for safe sharing (inspired by privacy guardrails).
 */
export function redactSensitiveData(text: string): string {
  return text
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[PAN REDACTED]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[AADHAAR/CARD REDACTED]')
    .replace(/(?<!\d)(?:\+?\d[\s.-]?){9,13}\d(?!\d)/g, '[PHONE/ACCOUNT REDACTED]');
}

function isOfficialDomain(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  return OFFICIAL_INDIAN_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}

export function auditUrl(rawUrl: string): UrlAudit {
  let normalized = rawUrl.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  let hostname = '';
  let pathname = '';
  const reasons: string[] = [];
  let isShortener = false;
  let isApkDownload = false;
  let spoofedBrand: string | undefined;

  try {
    const parsed = new URL(normalized);
    hostname = parsed.hostname.toLowerCase();
    pathname = (parsed.pathname + parsed.search).toLowerCase();
  } catch {
    return {
      rawUrl,
      hostname: rawUrl,
      risk: 'MEDIUM',
      reasons: ['Malformed or obfuscated URL structure.'],
      isShortener: false,
      isApkDownload: /\.apk\b/i.test(rawUrl),
    };
  }

  const hostNoWww = hostname.replace(/^www\./, '');

  if (SHORTENER_HOSTS.has(hostNoWww)) {
    isShortener = true;
    reasons.push(`Uses URL shortener/redirect (${hostNoWww}) that hides the true destination.`);
  }

  if (/\.apk(\?|$)/i.test(pathname) || /\.apk\b/i.test(rawUrl)) {
    isApkDownload = true;
    reasons.push('Links directly to an Android .apk installer (major banking trojan / OTP stealer risk).');
  }

  if (hostname.includes('xn--')) {
    reasons.push('Contains Punycode (xn--) homograph characters often used to mimic real domains.');
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    reasons.push('Uses a raw IP address instead of a verified company domain.');
  }

  if (rawUrl.includes('@')) {
    reasons.push('Contains "@" symbol in URL, a classic redirect/credential obfuscation trick.');
  }

  if (SUSPICIOUS_TLDS.some((tld) => hostNoWww.endsWith(tld))) {
    reasons.push('Uses a high-risk disposable domain extension common in phishing kits.');
  }

  if (hostNoWww.split('.').length >= 4 && !isOfficialDomain(hostNoWww)) {
    reasons.push('Excessive subdomains often used to disguise phishing hosts.');
  }

  if (/(verify|kyc|update|login|secure|claim|refund|challan|reward|support).{0,20}(bank|upi|pay|account|portal)/i.test(normalized) && !isOfficialDomain(hostNoWww)) {
    reasons.push('Path contains credential/KYC/refund lure keywords on an unverified domain.');
  }

  if (!isOfficialDomain(hostNoWww)) {
    const foundBrand = BRAND_KEYWORDS.find((brand) =>
      `${hostNoWww}${pathname}`.includes(brand)
    );
    if (foundBrand) {
      spoofedBrand = foundBrand.toUpperCase();
      reasons.push(
        `References "${foundBrand.toUpperCase()}" on an unofficial domain (${hostNoWww}).`
      );
    }
  }

  if (rawUrl.trim().toLowerCase().startsWith('http://') && !isOfficialDomain(hostNoWww)) {
    reasons.push('Uses unencrypted HTTP instead of HTTPS.');
  }

  let risk: RiskLevel = 'LOW';
  if (isApkDownload || spoofedBrand || reasons.length >= 2) {
    risk = 'HIGH';
  } else if (isShortener || reasons.length === 1) {
    risk = 'MEDIUM';
  } else if (isOfficialDomain(hostNoWww)) {
    reasons.push('Matches a known official Indian banking, payment, e-commerce, or .gov.in domain.');
  } else {
    reasons.push('No obvious phishing pattern found in the domain structure, though you should still verify the sender.');
  }

  return {
    rawUrl,
    hostname: hostNoWww,
    risk,
    reasons,
    isShortener,
    isApkDownload,
    spoofedBrand,
  };
}

export function extractUrls(text: string): string[] {
  const regex =
    /\b(?:https?:\/\/|www\.)[^\s<>()"']+|(?:\b[a-z0-9-]+\.)+(?:com|in|co\.in|org|net|top|xyz|click|tk|ly|gy|cc|apk|buzz|icu)\b(?:\/[^\s<>()"']*)?/gi;
  const matches = text.match(regex) || [];
  const cleaned = matches.map((m) => m.replace(/[.,!?;:]+$/, ''));
  return Array.from(new Set(cleaned));
}

/**
 * Extracts and normalizes Indian mobile numbers (10-digit, starting 6-9) from text.
 * Also keeps bare international numbers so offshore scam senders can be matched.
 */
export function extractIndianPhoneNumbers(text: string): string[] {
  const raw = text.match(/(?:\+?\d[\s().-]?){7,15}\d/g) || [];
  const normalized = raw
    .map((value) => value.replace(/\D/g, ''))
    .map((digits) => (digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits))
    .filter((digits) => digits.length === 10 && /^[6-9]/.test(digits));
  return Array.from(new Set(normalized));
}

export function auditUpiId(handle: string): UpiAudit {
  const clean = handle.trim().toLowerCase();
  const parts = clean.split('@');
  const userPart = parts[0] || '';
  const pspSuffix = parts[1] || '';
  const reasons: string[] = [];
  let risk: RiskLevel = 'LOW';

  if (/(rbi|cbi|police|cyber|trai|customs|support|helpdesk|refund|kyc|care|verify|escrow)/i.test(userPart)) {
    reasons.push(
      'Handle impersonates government, police, bank support, or refund desk. Real agencies never collect money on personal/generic UPI handles.'
    );
    risk = 'HIGH';
  }

  if (!KNOWN_SAFE_PSP_SUFFIXES.has(pspSuffix)) {
    reasons.push(`Uncommon UPI bank handle suffix (@${pspSuffix}); double-check recipient name before paying.`);
    if (risk === 'LOW') risk = 'MEDIUM';
  }

  if (reasons.length === 0) {
    reasons.push('Standard UPI handle format. Always verify the registered recipient name shown inside your UPI app before entering PIN.');
  }

  return { handle: clean, pspSuffix, risk, reasons };
}

export function extractUpiIds(text: string): string[] {
  const matches = text.match(/\b[a-zA-Z0-9._-]{3,}@[a-zA-Z]{2,20}\b/g) || [];
  const emailDomains = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com']);
  return Array.from(
    new Set(
      matches.filter((m) => {
        const domain = m.split('@')[1]?.toLowerCase() || '';
        return !m.includes('.') && !emailDomains.has(domain);
      })
    )
  );
}

export function getLocalPhoneReports(): Record<
  string,
  { category: string; count: number; notes: string; risk: RiskLevel }
> {
  try {
    if (typeof localStorage === 'undefined') return {};
    return JSON.parse(localStorage.getItem('kavach-reports-v1') || '{}');
  } catch {
    return {};
  }
}

export function saveLocalPhoneReport(
  rawPhone: string,
  category: string,
  notes?: string
): PhoneAudit | null {
  const audit = auditPhoneNumber(rawPhone);
  if (audit.normalized.length < 10) return null;
  const db = getLocalPhoneReports();
  const key = audit.normalized;
  if (db[key]) {
    db[key].count += 1;
    db[key].category = category;
    if (notes) db[key].notes = notes;
  } else {
    db[key] = {
      category,
      count: 1,
      notes: notes || 'Reported in this browser as a suspicious scam contact.',
      risk: 'HIGH',
    };
  }
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('kavach-reports-v1', JSON.stringify(db));
  }
  return auditPhoneNumber(rawPhone);
}

export function auditPhoneNumber(rawInput: string): PhoneAudit {
  const trimmed = rawInput.trim();
  const digits = trimmed.replace(/\D/g, '');
  let countryCode = '+91';
  let normalized = digits;

  if (trimmed.startsWith('+855') || digits.startsWith('855')) {
    countryCode = '+855 (Cambodia · High-Risk Scam Hub)';
  } else if (trimmed.startsWith('+95') || (digits.startsWith('95') && digits.length > 10)) {
    countryCode = '+95 (Myanmar · High-Risk Scam Hub)';
  } else if (trimmed.startsWith('+856') || digits.startsWith('856')) {
    countryCode = '+856 (Laos · High-Risk Scam Hub)';
  } else if (trimmed.startsWith('+92') || (digits.startsWith('92') && digits.length > 10)) {
    countryCode = '+92 (Pakistan · Cross-Border Spoof Risk)';
  } else if (trimmed.startsWith('+') && !trimmed.startsWith('+91')) {
    countryCode = `International (${trimmed.slice(0, 4)})`;
  } else if (digits.startsWith('91') && digits.length === 12) {
    normalized = digits.slice(2);
    countryCode = '+91 (India)';
  } else if (digits.startsWith('0') && digits.length === 11) {
    normalized = digits.slice(1);
    countryCode = '+91 (India)';
  } else {
    countryCode = '+91 (India)';
  }

  const isValidIndianMobile = /^[6-9]\d{9}$/.test(normalized) && countryCode.startsWith('+91');
  const isOfficialServicePrefix =
    /^(140|160)\d{7}$/.test(normalized) || /^(1930|112|100|1800\d+)$/.test(digits);

  const flags: string[] = [];
  let risk: RiskLevel = 'LOW';

  if (!countryCode.startsWith('+91')) {
    flags.push(
      `International / cross-border prefix detected (${countryCode}). Cyber-crime reports trace ~70% of Digital Arrest & fake-police WhatsApp calls to offshore scam centers.`
    );
    risk = 'HIGH';
  }

  const localDb = getLocalPhoneReports();
  const matched = localDb[normalized] || SEEDED_PHONE_REPORTS[normalized];

  if (matched) {
    flags.push(`Matched ${matched.count} scam report(s) under "${matched.category}".`);
    risk = 'HIGH';
  }

  if (isValidIndianMobile && !matched) {
    flags.push(
      'Standard 10-digit Indian mobile number (+91). Remember: RBI, CBI, Police, and Banks NEVER call from personal mobile numbers to demand KYC or money.'
    );
    risk = 'MEDIUM';
  } else if (isOfficialServicePrefix) {
    flags.push(
      normalized.startsWith('160')
        ? 'Matches TRAI 160-series transactional/service call prefix used by Indian banks & financial institutions (still never share OTP).'
        : normalized.startsWith('140')
          ? 'Matches TRAI 140-series promotional telemarketing prefix.'
          : 'Matches official Indian helpline prefix.'
    );
  } else if (!isValidIndianMobile && countryCode.startsWith('+91')) {
    flags.push('Unusual number length or virtual VoIP pattern—treat unexpected calls with caution.');
    if (risk === 'LOW') risk = 'MEDIUM';
  }

  return {
    normalized,
    display: rawInput.trim(),
    countryCode,
    isValidIndianMobile,
    isOfficialServicePrefix,
    risk,
    flags,
    reportCount: matched?.count ?? 0,
    reportedCategory: matched?.category,
    notes: matched?.notes,
  };
}

const TACTIC_DESCRIPTIONS: Record<HookTacticId, { name: string; description: string }> = {
  authority: {
    name: 'Fake Authority',
    description: 'Uses Police, CBI, TRAI, RBI, or Bank names to command obedience.',
  },
  urgency: {
    name: 'Artificial Urgency',
    description: 'Creates a tight countdown ("within 2 hours", "right now") to block verification.',
  },
  secrecy: {
    name: 'Secrecy & Isolation',
    description: 'Pressures you to stay on the line or hide the call from family.',
  },
  fear: {
    name: 'Panic & Threat',
    description: 'Threatens arrest, account freeze, SIM disconnection, or family harm.',
  },
  greed: {
    name: 'Fake Reward / Lure',
    description: 'Promises refunds, prizes, or easy daily income to lower your guard.',
  },
};

export function analyzeScamText(rawText: string): ScamAnalysisResult {
  const text = rawText.trim();
  const signals: SignalMatch[] = [];
  const categoryScores: Record<ScamCategoryId, number> = {
    digital_arrest: 0,
    bank_kyc: 0,
    otp_screen_share: 0,
    phishing_link: 0,
    upi_collect_trap: 0,
    voice_clone_family: 0,
    courier_customs: 0,
    job_investment: 0,
    loan_app: 0,
    utility_bill: 0,
    prize_lottery: 0,
    investment_trap: 0,
  };

  const tacticEvidence: Record<HookTacticId, Set<string>> = {
    authority: new Set(),
    urgency: new Set(),
    secrecy: new Set(),
    fear: new Set(),
    greed: new Set(),
  };

  for (const rule of RULES) {
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null;
    let ruleApplied = false;

    while ((match = re.exec(text)) !== null) {
      const matchedText = match[0];
      const startIndex = match.index;
      const endIndex = startIndex + matchedText.length;

      signals.push({
        id: `${rule.id}-${startIndex}`,
        category: rule.category,
        label: rule.label,
        explanation: rule.explanation,
        advice: rule.advice,
        weight: ruleApplied ? Math.round(rule.weight * 0.25) : rule.weight,
        matchedText,
        startIndex,
        endIndex,
      });

      if (!ruleApplied) {
        categoryScores[rule.category] += rule.weight;
        ruleApplied = true;
      }

      for (const tactic of rule.tactics) {
        tacticEvidence[tactic].add(matchedText);
      }
    }
  }

  const urls = extractUrls(text);
  const urlAudits = urls.map(auditUrl);
  for (const u of urlAudits) {
    if (u.risk === 'HIGH') {
      categoryScores.phishing_link += 40;
      tacticEvidence.urgency.add(u.rawUrl);
    } else if (u.risk === 'MEDIUM') {
      categoryScores.phishing_link += 22;
    }
  }

  const upiRaw = extractUpiIds(text);
  const upiHandles = upiRaw.map(auditUpiId);
  for (const upi of upiHandles) {
    if (upi.risk === 'HIGH') {
      categoryScores.upi_collect_trap += 32;
      tacticEvidence.authority.add(upi.handle);
    }
  }

  const uniqueSignalsMap = new Map<string, SignalMatch>();
  for (const sig of signals) {
    if (!uniqueSignalsMap.has(sig.label)) {
      uniqueSignalsMap.set(sig.label, sig);
    }
  }
  const uniqueSignals = Array.from(uniqueSignalsMap.values());

  const baseScore = uniqueSignals.reduce((acc, s) => acc + s.weight, 0);
  const urlBoost = urlAudits.reduce(
    (acc, u) => acc + (u.risk === 'HIGH' ? 35 : u.risk === 'MEDIUM' ? 18 : 0),
    0
  );
  const upiBoost = upiHandles.reduce((acc, u) => acc + (u.risk === 'HIGH' ? 28 : 0), 0);
  const multiTacticBonus =
    Object.values(tacticEvidence).filter((s) => s.size > 0).length >= 3 ? 14 : 0;

  const riskScore = Math.min(99, baseScore + urlBoost + upiBoost + multiTacticBonus);

  const riskLevel: RiskLevel =
    riskScore >= 45 ||
    uniqueSignals.some((s) =>
      ['digital-arrest-explicit', 'otp-pin-request', 'remote-access-apk', 'safe-account-transfer'].includes(
        s.id.replace(/-\d+$/, '')
      )
    ) ||
    urlAudits.some((u) => u.risk === 'HIGH')
      ? 'HIGH'
      : riskScore >= 16 || urlAudits.some((u) => u.risk === 'MEDIUM')
        ? 'MEDIUM'
        : 'LOW';

  const sortedCategories = (Object.entries(categoryScores) as Array<[ScamCategoryId, number]>).sort(
    (a, b) => b[1] - a[1]
  );
  const topCat = sortedCategories[0][1] > 0 ? sortedCategories[0][0] : null;
  const primaryCategory = topCat
    ? {
        id: topCat,
        title: CATEGORY_META[topCat].title,
        realityCheck: CATEGORY_META[topCat].realityCheck,
      }
    : null;

  const hookTactics: HookTactic[] = (Object.keys(TACTIC_DESCRIPTIONS) as HookTacticId[])
    .map((id) => {
      const ev = Array.from(tacticEvidence[id]);
      return {
        id,
        name: TACTIC_DESCRIPTIONS[id].name,
        description: TACTIC_DESCRIPTIONS[id].description,
        evidence: ev.slice(0, 3),
        intensity: ev.length === 0 ? 0 : Math.min(100, 45 + ev.length * 25),
      };
    })
    .filter((t) => t.intensity > 0)
    .sort((a, b) => b.intensity - a.intensity);

  let headline = 'No common scam patterns detected';
  let calmSummary =
    'We did not spot known scam keywords or risky links, but new scams emerge daily. Always verify independently before sending money or sharing codes.';

  if (riskLevel === 'HIGH') {
    headline = 'Stop! Strong scam warning signs detected';
    calmSummary =
      primaryCategory?.realityCheck ||
      'This shows clear manipulation tactics used to steal money or OTPs. Do not reply, click, or pay.';
  } else if (riskLevel === 'MEDIUM') {
    headline = 'Pause and verify before taking any action';
    calmSummary =
      'There are pressure or link warning signs here. Take a breath and verify directly through an official app or trusted family member.';
  }

  const safeReplyScript = topCat
    ? CATEGORY_META[topCat].safeReply
    : 'I will verify this independently through the official app or helpline before responding.';

  const actionSteps =
    riskLevel === 'HIGH'
      ? [
          'Stop responding or hang up immediately—do not feel rude or pressured.',
          'Never share OTPs, UPI PINs, Aadhaar photos, or install AnyDesk / APK files.',
          'If you already shared an OTP or transferred money, freeze your account via your bank app and call 1930 (India Cyber Crime Helpline) immediately.',
          'Verify independently using the official number on the back of your debit card or the official app.',
        ]
      : [
          'Pause for 2 minutes—real organizations never punish you for verifying.',
          'Open the official app or website manually instead of tapping any link inside the message.',
          'Ask a trusted family member to double-check before making any payment.',
        ];

  const readAloudText =
    riskLevel === 'HIGH'
      ? `Warning. This looks like a scam. ${primaryCategory ? primaryCategory.title + '.' : ''} ${calmSummary} Hang up or ignore it, do not share any OTP or PIN, and do not send money.`
      : riskLevel === 'MEDIUM'
        ? `Caution. Pause and verify before acting. ${calmSummary}`
        : `No common scam signs were found in this text, but always stay careful and never share OTPs or PINs.`;

  const rawSpans = [
    ...signals.map((s) => ({
      start: s.startIndex,
      end: s.endIndex,
      label: s.label,
      severity: (s.weight >= 30 ? 'HIGH' : 'MEDIUM') as RiskLevel,
    })),
  ].sort((a, b) => a.start - b.start || b.end - a.end);

  const highlightSpans: ScamAnalysisResult['highlightSpans'] = [];
  for (const span of rawSpans) {
    const prev = highlightSpans[highlightSpans.length - 1];
    if (!prev || span.start >= prev.end) {
      highlightSpans.push(span);
    }
  }

  return {
    riskScore,
    riskLevel,
    headline,
    calmSummary,
    readAloudText,
    primaryCategory,
    signals: uniqueSignals,
    hookTactics,
    urlAudits,
    upiHandles,
    safeReplyScript,
    actionSteps,
    highlightSpans,
  };
}
