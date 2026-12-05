# VERIDECT

**Verify. Detect. Protect.** VERIDECT is an India-first scam-safety web app for checking suspicious messages, URLs, Indian mobile numbers, and audio before acting.

## Run it

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open the local address printed by Vite. Create a production bundle with `npm run build`; preview it with `npm run preview`.

## Features

- **Message and call transcript checks:** local, explainable pattern matching for OTP/KYC pressure, impersonation, digital arrest, risky links, payment asks, and other common hooks. Results show evidence, risk band, and safer next steps.
- **Link checks:** inspect URL structure and suspicious patterns without opening the link.
- **Voice/audio checks:** record with microphone, upload audio, or provide a direct HTTPS audio URL. Browser-based acoustic indicators are experimental; speech transcription and definitive deepfake verification are not included.
- **Phone numbers:** extract Indian mobile-number-shaped strings and check user-submitted reports stored only in this browser. No private subscriber identity lookup or global reputation feed is claimed.
- **Shield simulator:** editable keyword, sender-number, and domain rules; block/quarantine actions; high-risk and caution toggles; local queue; JSON import/export.
- **India reporting guide:** links to the National Cyber Crime Reporting Portal, Chakshu/Sanchar Saathi, and NPCI safety guidance, with a short evidence checklist.
- **Light/dark themes:** follows system preference on first visit and remembers the selected theme in this browser.

## Limits

The Shield is a working **simulation**. A browser page cannot intercept carrier calls or SMS, control WhatsApp delivery, or force the phone OS to block a caller. Those actions require an approved native app/OS integration or browser extension with suitable permissions. Audio heuristics are clues, not proof that a voice is synthetic. A “low risk” result does not guarantee safety. Verify requests through known official channels.

Message, link, audio, theme, and number reports are processed or stored locally. If you analyze a direct audio URL, your browser requests it from that host; the host may see the request and some hosts block cross-origin access.

For financial cyber fraud in India, contact your bank/payment provider and call **1930** promptly, then report through [cybercrime.gov.in](https://cybercrime.gov.in/). For suspected fraudulent calls, SMS, or WhatsApp messages before financial loss, report through [Sanchar Saathi Chakshu](https://sancharsaathi.gov.in/sfc/). Keep timestamps, sender details, screenshots, and transaction references; never share an OTP or PIN.

See [RESOURCE_REVIEW.md](RESOURCE_REVIEW.md) for how supplied reference projects were assessed and used.
