# VERIDECT — verify. detect. protect.

**A smart, India-first scam-detection assistant that helps people pause, check, and stop communication scams before money or data is lost.**

VERIDECT analyses suspicious SMS, WhatsApp messages, call transcripts, voice recordings, phishing links, phone numbers, and UPI IDs — and explains *why* something is a scam, *which* psychological hook is being used, and *what to do right now*. Everything runs **100% client-side in the browser**: no server, no uploads, no accounts.

---

## 1. Chosen Vertical

**Cyber-safety & fraud prevention assistant for India (messaging, voice and payment scams).**

India loses thousands of crores every year to fake calls, SMS/WhatsApp fraud, OTP theft, phishing/.apk links, AI voice-clone calls, "Digital Arrest" threats, and KYC/bank scams. VERIDECT is designed around the real decisions a person faces in the first 60 seconds of a scam attempt — and turns them into a clear, calm, actionable verdict.

## 2. Problem Statement Alignment

| Real-world problem | How VERIDECT addresses it |
| --- | --- |
| Victims realise too late | Instant risk verdict with "why" + "what to do now" |
| Scams sound official/urgent | Detects authority/urgency/secrecy/fear/greed hook tactics |
| Dangerous links & `.apk` malware | URL forensics for lookalike domains, shorteners, risky TLDs, raw IPs |
| Offshore / spoofed calls | Phone-origin checker (offshore VoIP prefixes, TRAI 140/160 series) |
| OTP / UPI PIN theft | Flags OTP/PIN requests and UPI collect/QR traps |
| People don't know who to call | Built-in India reporting guide (1930, cybercrime.gov.in, Chakshu) |

## 3. Approach & Logic

VERIDECT is a **transparent, explainable rule engine** — deliberately *not* a black box, so users (and reviewers) can see exactly why a verdict was reached.

1. **Rule matching** — A curated library of categorised regex rules (Digital Arrest, Bank/KYC, OTP & screen-share, phishing links, UPI traps, AI voice-clone, courier/customs, jobs/loans, utility bills, prizes, investments) scans the input and records every matched span.
2. **Weighted scoring** — Each matched rule contributes a weight. A **category score** is computed per scam type and a **risk score (0–100)** is derived from unique signals + URL/UPI boosts + a multi-tactic bonus.
3. **Hard overrides** — Certain signals (explicit Digital Arrest, OTP requests, remote-access/APK, "safe account" transfers, or any HIGH-risk URL) force a **HIGH** verdict regardless of total score.
4. **Hook-tactic analysis** — Matches are mapped to five manipulation tactics (Fake Authority, Artificial Urgency, Secrecy, Panic/Threat, Fake Reward) with an intensity score and the exact evidence text.
5. **Risk banding** — Score → `HIGH` (scam) / `MEDIUM` (caution) / `LOW` (no common pattern), each with a headline, calm summary, safe-reply script, and step-by-step actions.
6. **Shield engine** — The same engine powers an auto-block/quarantine simulator with user-defined sender, domain and keyword rules.

Voice/audio mode uses the **Web Audio API** to compute real acoustic features (RMS level, spectral flatness, high-frequency ratio, silence ratio, cadence uniformity, zero-crossing-rate variance) via a Cooley–Tukey FFT, producing a synthetic/scripted-speech likelihood score.

## 4. How It Works (User Flow)

1. **Spot & Stop Analyzer** — Paste a message / call script (or upload `.txt`/`.eml`), record live mic audio, or upload a voice clip. Get a colour-coded verdict banner, highlighted trigger words, "Why this is a scam", and "What to do right now".
2. **Protection Shield & Log** — Toggle protection rules, add custom blocked senders/domains/keywords, run the simulator on any incoming event, and review the quarantine/block log. Rules can be exported as JSON.
3. **Number & UPI Check** — Paste a phone number to check its origin/prefix risk, or a UPI ID to check for impersonation before you pay.
4. **Where & How to Complain** — Step-by-step India reporting guide (1930, cybercrime.gov.in, Chakshu/Sanchar Saathi, bank/UPI freeze) with an interactive evidence checklist.

## 5. Assumptions

- **Browser limits:** A web app cannot natively intercept or force-block carrier calls, SMS inboxes, or WhatsApp messages without OS-level Dialer/SMS permissions (Android/iOS) or a browser extension. VERIDECT therefore performs real client-side analysis and models blocking/quarantine via its Shield Rule Engine & Simulator, and documents this boundary openly in the UI.
- Detection is **heuristic** and optimised for **India-specific** scam patterns; it cannot guarantee catching every new or low-signal scam, and a clean result is *not* proof of legitimacy.
- Reports and rules are stored **only in the browser's `localStorage`** (per-device, no backend, no data leaves the device).
- Audio transcription uses the browser's speech recognition where available and is treated as best-effort.
- Safe/official domains are matched against a maintained allow-list; users are always told to verify independently.

## 6. Security & Privacy

- **No backend, no network calls for analysis** — all analysis is local; nothing is uploaded.
- **No `innerHTML` / `dangerouslySetInnerHTML` / `eval`** — all rendering is escaped React.
- **PII redactor** — Aadhaar/PAN/card/phone numbers can be redacted before sharing text.
- **Defensive parsing** — URL/number parsing is wrapped in try/catch; malformed input returns a safe verdict instead of throwing.
- Links to official portals use `rel="noopener noreferrer"`.

## 7. Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `footer`) and a keyboard **Skip to main content** link.
- Visible `:focus-visible` outlines, `aria-current` on the active tab, `aria-pressed` on toggles, `aria-label`s on icon-only controls, and `role="status"` / `aria-live` toasts.
- **Large Text ("senior") mode** for older/low-vision users, full **Light/Dark** theme (persisted, respects system preference), and **Read-Aloud** voice guidance via `SpeechSynthesis`.
- Honours `prefers-reduced-motion`.

## 8. Testing

Unit tests (Vitest) validate the engines without a browser or network:

```bash
npm test
```

Coverage includes: Digital Arrest, KYC + `.apk`, loan/utility/prize/investment categories, legitimate-alert false-positive control, PII redaction, lookalike-URL & shortener detection, offshore phone origins, UPI impersonation, audio FFT analysis, and Shield block/quarantine/allowed decisions.

## 9. Tech Stack & Architecture

**React 19 · TypeScript (strict) · Vite 7 · Tailwind CSS v4 · Vitest · lucide-react**

```
src/
  App.tsx                     # App shell, tabs, theme toggle, header/footer
  theme.ts                    # Light/Dark persistence + system preference
  hooks/useSpeech.ts          # Read-aloud (SpeechSynthesis) hook
  engines/
    scamEngine.ts             # Category rule engine, scoring, URL/phone/UPI checks, PII redactor
    linkChecker.ts            # Single-link phishing/APK report
    audioAnalyzer.ts          # Web Audio FFT + cadence analysis, WAV demo generator
    shieldRules.ts            # Shield config, rule evaluation, quarantine log store
    reportingGuide.ts         # India reporting channels & evidence checklist
    scenarios.ts              # Sample messages, panic scenarios, practice drills
    types.ts                  # Shared domain types
    *.test.ts                 # Vitest unit tests
  components/
    SpotStopAnalyzer.tsx      # Message / link / voice analysis UI
    ProtectionShieldView.tsx  # Shield rules + simulator + log
    NumberUpiCheckView.tsx    # Phone & UPI inspectors
    ReportingGuideView.tsx    # India reporting guide
    RiskBadge.tsx             # Risk-level badge
```

### Local Setup

```bash
npm install
npm run dev      # start local dev server
npm test         # run unit tests
npm run build    # type-check (tsc) + production build into dist/
npm run preview  # preview the production build
```

## 10. Colour & Verdict Convention

- **Scam / Spam / High Risk** → **Red** (`#DC2626` light, `#F87171` dark).
- **Safe / Low Risk** → **Pista green** (`#5C9B34` light, `#8ED46A` dark).

## 11. Official Reporting (India)

- **Helpline 1930** and the National Cyber Crime Reporting Portal — [cybercrime.gov.in](https://cybercrime.gov.in/Webform/Index.aspx)
- **Sanchar Saathi — Chakshu** (report scam calls/SMS/WhatsApp, check SIMs/IMEI) — [sancharsaathi.gov.in](https://sancharsaathi.gov.in/sfc/)
- Your **bank / UPI app** for immediate card & account freeze.

> VERIDECT is a safety aid, not a substitute for official verification. If money has moved, call **1930** immediately.
