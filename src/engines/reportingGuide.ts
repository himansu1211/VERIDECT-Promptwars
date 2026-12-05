// India-first reporting guide data. Plain data only — the view renders it.
// Sources: National Cyber Crime Reporting Portal (cybercrime.gov.in), helpline 1930,
// and Sanchar Saathi / Chakshu (sancharsaathi.gov.in).

export interface ReportingChannel {
  id: string;
  badge: string;
  name: string;
  whenToUse: string;
  steps: string[];
  contactLabel: string;
  url?: string;
}

export const INDIA_REPORTING_CHANNELS: ReportingChannel[] = [
  {
    id: 'helpline-1930',
    badge: 'EMERGENCY · MONEY ALREADY LOST',
    name: '1930 Helpline & Cyber Crime Portal',
    whenToUse:
      'Use this the moment money, UPI funds, or card balances have left your account. Reporting within the first hour gives your bank the best chance to freeze the receiving account.',
    steps: [
      'Call 1930 immediately and read out the transaction details.',
      'File a complaint under “Report Financial Fraud” on cybercrime.gov.in.',
      'Note the acknowledgement number and follow up with your bank until the dispute is registered.',
      'Keep the fraudster’s UPI ID / account number and the payment reference (UTR) handy.',
    ],
    contactLabel: 'Dial 1930 · free, 24×7',
    url: 'https://cybercrime.gov.in/Webform/Index.aspx',
  },
  {
    id: 'chakshu',
    badge: 'REPORT SUSPECTED FRAUD',
    name: 'Sanchar Saathi — Chakshu',
    whenToUse:
      'Use this for suspicious fraud calls, SMS, and WhatsApp messages before any money is lost. Sanchar Saathi also verifies the SIMs and IMEI linked to your identity.',
    steps: [
      'Open Chakshu and report the suspected call / SMS / WhatsApp message with the sender and a screenshot.',
      'Forward spam SMS to 1909 to alert your telecom operator.',
      'Use “Know your mobile connections” to check SIMs issued in your name and report ones you never took.',
      'Check a phone’s IMEI and report it via the CEIR module if it is lost or misused.',
    ],
    contactLabel: 'sancharsaathi.gov.in',
    url: 'https://sancharsaathi.gov.in/sfc/',
  },
  {
    id: 'bank-upi',
    badge: 'CONTAIN THE DAMAGE',
    name: 'Your Bank / UPI App',
    whenToUse:
      'If you shared an OTP, PIN, or CVV, or installed a remote-access app, act at once to stop further loss — then report it officially.',
    steps: [
      'Freeze your cards and netbanking from the bank app, then set fresh credentials.',
      'Review and cancel any UPI collect requests or autopay mandates you did not create.',
      'Uninstall AnyDesk, TeamViewer, or any .apk the caller sent, and change your passwords.',
      'Enable 2-factor authentication on your banking and email accounts.',
    ],
    contactLabel: 'Bank helpline on your card',
    url: 'https://www.npci.org.in/fraud-awareness',
  },
];

export const EVIDENCE_CHECKLIST: string[] = [
  'Screenshot of the message, caller ID, or WhatsApp chat',
  'The caller’s number / sender ID / WhatsApp header',
  'Date and time of the call or message',
  'Transaction / UTR / reference ID and amount (if paid)',
  'The scammer’s UPI ID, account number, or QR code',
  'Any links or .apk files they sent',
];

export const REPORT_SAFETY_TIP =
  'Never share an OTP, PIN, CVV, or password with anyone — including someone claiming to help you report the fraud.';
