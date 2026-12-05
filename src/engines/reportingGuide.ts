// India-first reporting guide data. Plain data only — the view renders it.
// Sources: National Cyber Crime Reporting Portal (cybercrime.gov.in), helpline 1930,
// and Sanchar Saathi / Chakshu (sancharsaathi.gov.in).

export interface ReportingStep {
  title: string;
  detail: string;
}

export interface ReportingSection {
  id: string;
  urgency: 'critical' | 'normal';
  title: string;
  tagline: string;
  steps: ReportingStep[];
  link?: { label: string; href: string };
}

export const REPORTING_SECTIONS: ReportingSection[] = [
  {
    id: 'money-lost',
    urgency: 'critical',
    title: 'Money already lost or sent',
    tagline: 'Act within the first minutes — the “golden hour” is when funds can still be frozen.',
    steps: [
      { title: 'Call 1930 now', detail: 'India’s National Cyber Crime Helpline. Report the fraud so the receiving bank/UPI account can be flagged and frozen as fast as possible.' },
      { title: 'File on cybercrime.gov.in', detail: 'Raise a complaint under “Report Financial Fraud” on the National Cyber Crime Reporting Portal with the transaction details.' },
      { title: 'Alert your bank / UPI app', detail: 'Call the helpline number printed on your card or inside the app. Ask them to freeze netbanking, cards, and UPI and to dispute the txn.' },
      { title: 'Keep the acknowledgement', detail: 'Note the complaint/acknowledgement number. Follow up until your bank confirms the dispute is registered.' },
    ],
    link: { label: 'Cyber Crime Portal', href: 'https://cybercrime.gov.in/Webform/Index.aspx' },
  },
  {
    id: 'suspicious-contact',
    urgency: 'normal',
    title: 'Suspicious call, SMS, or WhatsApp',
    tagline: 'Report before any loss so the number/message can be investigated and taken down.',
    steps: [
      { title: 'Report on Chakshu', detail: 'Sanchar Saathi’s Chakshu lets you report suspected fraud calls, SMS, and WhatsApp messages using the sender/number and a screenshot.' },
      { title: 'Forward the SMS to 1909', detail: 'Report spam SMS/calls to your telecom operator by forwarding the message to 1909.' },
      { title: 'Block the sender', detail: 'Block the number on your phone and inside WhatsApp, then report and block the contact.' },
      { title: 'Do not engage', detail: 'Do not reply, do not call back, and never share an OTP, PIN, or link with them.' },
    ],
    link: { label: 'Chakshu / Sanchar Saathi', href: 'https://sancharsaathi.gov.in/sfc/' },
  },
  {
    id: 'sim-imei',
    urgency: 'normal',
    title: 'Check your SIM & device',
    tagline: 'Sanchar Saathi also helps you verify connections issued in your name and a phone’s status.',
    steps: [
      { title: 'Know your mobile connections', detail: 'Use the “Know your mobile connections” tool to see how many SIMs are active against your Aadhaar and report ones you never took.' },
      { title: 'Check IMEI / device', detail: 'Use the Sanchar Saathi IMEI tool to verify a phone’s genuineness and see if it is flagged as lost or counterfeit.' },
      { title: 'Report a lost/stolen phone', detail: 'Block and track a lost handset through the CEIR module to prevent misuse of the SIM in it.' },
    ],
    link: { label: 'Sanchar Saathi tools', href: 'https://sancharsaathi.gov.in/' },
  },
  {
    id: 'bank-upi',
    urgency: 'critical',
    title: 'Freeze your bank / UPI exposure',
    tagline: 'If you shared an OTP, PIN, or screen access, contain the damage immediately.',
    steps: [
      { title: 'Freeze cards & netbanking', detail: 'From your bank app, block debit/credit cards and disable netbanking/international txns, then set fresh credentials.' },
      { title: 'Check UPI mandates', detail: 'Open your UPI app and review/cancel any collect requests or autopay mandates you did not create.' },
      { title: 'Uninstall risky apps', detail: 'If you installed AnyDesk, TeamViewer, or an .apk sent by the caller, turn off data/Wi-Fi and uninstall it at once.' },
      { title: 'Change passwords', detail: 'Update your banking and email passwords from a device you trust, and enable 2-factor authentication.' },
    ],
    link: { label: 'NPCI UPI safety', href: 'https://www.npci.org.in/fraud-awareness' },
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
