import type { PanicScenario } from './types';

export const PANIC_SCENARIOS: PanicScenario[] = [
  {
    id: 'digital-arrest',
    shortTitle: 'Police / CBI / TRAI',
    callerClaim: 'Threatening "Digital Arrest", Aadhaar misuse, or illegal parcel',
    iconName: 'shield-alert',
    category: 'digital_arrest',
    verdictHeadline: 'HANG UP NOW — "Digital Arrest" is 100% a scam',
    realityCheck:
      'No police officer, CBI, ED, Customs, or court in India ever conducts arrests or interrogations on WhatsApp/Skype video calls, nor asks you to move money to a "safe/RBI verification account".',
    whatTheyWant:
      'They use uniforms, fake ID badges, and fear of jail to isolate you on video so you transfer your savings before talking to family.',
    doNow: [
      'Disconnect the call or video immediately—even if they shout or threaten arrest.',
      'Block the number on WhatsApp and phone.',
      'Call a trusted family member right now to calm down and double-check.',
      'If you shared bank details or paid anything, call 1930 immediately.',
    ],
    neverDo: [
      'Never stay on a forced video call or keep your camera on.',
      'Never transfer money for "verification", "bail", or "RBI escrow audit".',
      'Never show your Aadhaar, PAN, or bank passbook on video.',
    ],
    hangUpScript:
      'I am disconnecting this call now. If there is a real notice, send a physical summons to my address. I am calling 1930 to verify.',
    familyAlertTemplate:
      'ALERT: Someone just called me pretending to be Police/CBI threatening "Digital Arrest". I used SaferCall and hung up without paying. Please call me back when you see this.',
    readAloudScript:
      'Stop and take a deep breath. This is a confirmed Digital Arrest scam. Indian police and CBI never arrest or question people over WhatsApp video calls. Hang up the call right now, do not send any money, and call your family.',
  },
  {
    id: 'bank-kyc',
    shortTitle: 'Bank / KYC / OTP',
    callerClaim: 'Account or SIM will be blocked today; asking for OTP, link, or AnyDesk',
    iconName: 'landmark',
    category: 'bank_kyc',
    verdictHeadline: 'STOP — Real banks NEVER ask for OTPs or screen-sharing',
    realityCheck:
      'Your bank will never freeze your account in 2 hours unless you click an SMS link, share an OTP, or install an app like AnyDesk / TeamViewer / APK file.',
    whatTheyWant:
      'Once you share an OTP, enter your UPI PIN, or allow screen-sharing, they drain your account in under 3 minutes.',
    doNow: [
      'Hang up or close the chat immediately.',
      'Open your official bank app yourself (never via a link) to verify account status.',
      'If you installed AnyDesk/TeamViewer or an APK file, turn OFF mobile data/Wi-Fi immediately and uninstall it.',
      'Call your bank’s official helpline printed on the back of your debit card.',
    ],
    neverDo: [
      'Never read out an OTP, CVV, or UPI PIN—not even to "cancel" a transaction.',
      'Never tap links in urgent KYC SMS or WhatsApp messages.',
      'Never enter your UPI PIN to "receive" a refund or cashback.',
    ],
    hangUpScript:
      'I will update my KYC directly at my bank branch or inside the official bank app. Goodbye.',
    familyAlertTemplate:
      'Heads up: I just got a suspicious Bank KYC / OTP call or SMS. I paused and did not share my OTP or click the link.',
    readAloudScript:
      'Stop immediately. Your bank will never ask you for an OTP, PIN, or to install a screen sharing app like AnyDesk. Hang up now and check your official banking app directly.',
  },
  {
    id: 'voice-clone',
    shortTitle: 'Relative in Trouble',
    callerClaim: 'Sounds like your son/daughter/friend in an emergency needing urgent UPI',
    iconName: 'users',
    category: 'voice_clone_family',
    verdictHeadline: 'PAUSE — Verify on their saved number before sending ₹1',
    realityCheck:
      'Scammers clone voices from 5-second Instagram/WhatsApp clips using AI and call from "a new/friend’s number" claiming an accident or police detention.',
    whatTheyWant:
      'Panic stops you from calling your relative’s real number, tricking you into instant UPI transfers.',
    doNow: [
      'Say "Hold on, my battery is low" and hang up.',
      'Call your relative directly on their ORIGINAL saved phone number.',
      'If the caller insists it’s really them, ask a secret family question (pet name, childhood memory, what you ate yesterday).',
    ],
    neverDo: [
      'Never send UPI money to an unknown person’s account on the basis of voice alone.',
      'Never obey "don’t tell Mom/Dad" secrecy requests.',
    ],
    hangUpScript:
      'I am hanging up and calling your regular saved number directly right now.',
    familyAlertTemplate:
      'URGENT CHECK: Someone just called claiming a family emergency and asking for urgent money. Please confirm you are safe!',
    readAloudScript:
      'Pause before sending any money. Scammers now use AI to clone family voices. Hang up and call your loved one back on their regular saved phone number, or ask a personal family question only they know.',
  },
  {
    id: 'courier-job',
    shortTitle: 'Parcel / Job / Prize',
    callerClaim: 'FedEx/India Post parcel seized, or high-paying part-time task / refund',
    iconName: 'package',
    category: 'courier_customs',
    verdictHeadline: 'IGNORE & BLOCK — Classic courier & task-scam bait',
    realityCheck:
      'Fake FedEx/customs calls claim drugs or passports were found in a parcel to scare you into paying clearance fees or connecting you to "fake police". Fake job scams pay ₹150 once, then trap you in huge prepaid deposits.',
    whatTheyWant:
      'Either scare you into a "Digital Arrest" call or hook you with small initial payouts before stealing lakhs in prepaid tasks.',
    doNow: [
      'Hang up or block the WhatsApp/Telegram sender.',
      'Check real parcel tracking only on the official India Post / courier app using your own order ID.',
      'Report the number on Chakshu (sancharsaathi.gov.in) or 1930.',
    ],
    neverDo: [
      'Never pay "customs clearance", "registration fee", or "security deposit" via UPI.',
      'Never press 1 or 9 on automated IVR courier threats.',
    ],
    hangUpScript:
      'I have not sent any parcel and will not make any payment. Do not contact me again.',
    familyAlertTemplate:
      'FYI: I received a fake courier/customs or job-offer scam message and blocked it without paying.',
    readAloudScript:
      'This is a known courier or fake task scam. Do not press any keys, do not pay any clearance or registration fee, and block the sender.',
  },
];

export interface SampleMessagePreset {
  id: string;
  label: string;
  channel: 'Call Transcript' | 'SMS' | 'WhatsApp';
  text: string;
}

export const SAMPLE_MESSAGE_PRESETS: SampleMessagePreset[] = [
  {
    id: 'preset-digital-arrest',
    label: 'Digital Arrest Video Call',
    channel: 'Call Transcript',
    text: 'This is Inspector Vikram from Mumbai Cyber Crime Cell and CBI. A FedEx parcel with MDMA drugs and 4 passports was seized under your Aadhaar. You are now under digital arrest. Do not disconnect this video call and do not tell anyone in your family. To clear your name, transfer Rs 95,000 to this RBI verification safe account within 30 minutes via cybercell.verify@okicici.',
  },
  {
    id: 'preset-kyc-apk',
    label: 'Bank KYC + APK Phishing SMS',
    channel: 'SMS',
    text: 'URGENT: Dear SBI customer, your YONO KYC expires today and your account will be blocked within 2 hours. Update immediately at http://sbi-kyc-verify.top/update.apk or call +91 98765 43210 and share the 6-digit OTP to avoid account suspension.',
  },
  {
    id: 'preset-upi-refund',
    label: 'WhatsApp UPI Refund / QR Trap',
    channel: 'WhatsApp',
    text: 'Congratulations! Your Flipkart order refund of Rs 4,999 is approved. Scan this QR code or approve the UPI collect request and enter your UPI PIN to receive the instant refund within 5 minutes: https://bit.ly/flipkart-refund-claim',
  },
  {
    id: 'preset-voice-clone',
    label: 'Cloned Relative Emergency',
    channel: 'Call Transcript',
    text: 'Papa please help me, I met with a small accident and the police are holding my phone. I am calling from a stranger new number because my battery is dying. Send money right now urgently to 9123456780@ybl, please don’t tell Mom or she will panic!',
  },
  {
    id: 'preset-loan-app',
    label: 'Instant Loan / Loan-App Trap',
    channel: 'SMS',
    text: 'Pre-approved personal loan of Rs 2,00,000 sanctioned! No documents needed, CIBIL not required. Pay only Rs 1,999 processing fee to release funds instantly. Download our loan app at http://quickcash-loan.xyz/app.apk or pay to loanhelp@ybl within 30 minutes.',
  },
  {
    id: 'preset-electricity',
    label: 'Electricity Disconnection Threat',
    channel: 'WhatsApp',
    text: 'Dear consumer, your electricity bill of Rs 1,860 is unpaid. Power will be disconnected tonight at 9:30 PM. Pay immediately on this WhatsApp number 9123456789 or call our officer to update your meter reading. Ignore if already paid.',
  },
  {
    id: 'preset-prize',
    label: 'KBC / Lottery Prize Winner',
    channel: 'WhatsApp',
    text: 'Congratulations! Your number has won Rs 25,00,000 in the KBC lucky draw 2026! To claim your prize, pay a small GST/processing tax of Rs 5,500 to kbcprize@okaxis and share your Aadhaar and bank details within 24 hours or the prize will be forfeited.',
  },
  {
    id: 'preset-hinglish-kyc',
    label: 'Hinglish KYC Block Message',
    channel: 'SMS',
    text: 'Priya customer, aapka KYC pending hai. Aaj update nahi kiya to account block ho jayega within 2 hours. Turant is link par click karo aur OTP share karo: http://bank-kyc-help.top. Jaldi karo warna netbanking band ho jayega.',
  },
  {
    id: 'preset-safe-msg',
    label: 'Legitimate Bank Alert (Safe)',
    channel: 'SMS',
    text: 'Alert: INR 450.00 debited from A/c XX4821 on 05-Dec-26 at Coffee House via UPI. If not done by you, call your bank helpline printed on your card or visit https://www.sbi.co.in',
  },
];

export interface PracticeDrill {
  id: string;
  channel: string;
  sender: string;
  prompt: string;
  question: string;
  options: Array<{ text: string; isCorrect: boolean; feedback: string }>;
  hookLesson: string;
}

export const PRACTICE_DRILLS: PracticeDrill[] = [
  {
    id: 'drill-1',
    channel: 'WhatsApp Video Call',
    sender: '+855 92 441 820 (Unknown International)',
    prompt:
      'A man in a police uniform says your Aadhaar was used in money laundering. He says: "You are under Digital Arrest. Keep your camera ON and do not tell your children."',
    question: 'What is the safest action right now?',
    options: [
      {
        text: 'Stay on video so he believes I am innocent',
        isCorrect: false,
        feedback: 'Danger! Staying on the call lets him build panic and pressure you into transferring money.',
      },
      {
        text: 'Hang up immediately, block the number, and call a family member',
        isCorrect: true,
        feedback: 'Spot on! "Digital Arrest" does not exist in Indian law. Disconnecting breaks the hook instantly.',
      },
      {
        text: 'Show my Aadhaar card on camera to clear my name',
        isCorrect: false,
        feedback: 'Never show ID documents on an unverified video call—scammers use them for further fraud.',
      },
    ],
    hookLesson: 'Hook used: Fake Authority + Secrecy ("do not tell your children") + Panic.',
  },
  {
    id: 'drill-2',
    channel: 'SMS Message',
    sender: 'VM-SBIKYC',
    prompt:
      '"Dear Customer, your bank account will be frozen in 2 hours. Download SBI_KYC_Update.apk from sbi-verify.xyz to stay active."',
    question: 'Why is this an immediate red flag?',
    options: [
      {
        text: 'Banks never send .apk files or unofficial .xyz links with 2-hour freeze threats',
        isCorrect: true,
        feedback: 'Correct! Installing an .apk lets scammers steal SMS OTPs silently in the background.',
      },
      {
        text: 'It is safe because the message mentions SBI',
        isCorrect: false,
        feedback: 'Anyone can type a bank’s name in a text or link. Always check the real domain and open your official app manually.',
      },
    ],
    hookLesson: 'Hook used: Artificial Urgency (2-hour deadline) + Malware (.apk download).',
  },
  {
    id: 'drill-3',
    channel: 'Phone Call (Voice Sounds Like Your Son)',
    sender: '+91 70112 99812',
    prompt:
      'A panicked voice sounding just like your son says he had an accident and needs ₹25,000 sent immediately to a friend’s UPI ID.',
    question: 'How do you defeat an AI voice-clone scam in 10 seconds?',
    options: [
      {
        text: 'Transfer ₹5,000 first since it sounds exactly like his voice',
        isCorrect: false,
        feedback: 'AI voice cloning needs just 3–5 seconds of public audio. Voice alone is no longer proof.',
      },
      {
        text: 'Hang up and call your son’s saved number directly, or ask a secret family question',
        isCorrect: true,
        feedback: 'Yes! Calling his original saved number or asking a private family question breaks the AI clone immediately.',
      },
    ],
    hookLesson: 'Hook used: Cloned Emotional Distress + New Number + Urgency.',
  },
];
