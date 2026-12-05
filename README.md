# VERIDECT

**Verify. Detect. Protect.** An India-first scam safety prototype for checking suspicious messages, call transcripts, Indian mobile numbers, and audio.

## Run locally

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Run `npm run dev` and open the local address printed by Vite.

## What the demo does

- Scans pasted SMS, WhatsApp messages, and call transcripts for common scam patterns, risky links, UPI requests, and social-engineering tactics.
- Shows the matched text, reasons, risk band, safe reply, and next steps.
- Checks a pasted link without opening it: domain, extension, subdomains, shorteners, `.apk` downloads, and lookalike brands.
- Extracts Indian mobile-number-shaped strings and checks only local user-submitted reports in this browser.
- Runs a Shield Rule Engine: add custom keyword / sender-number / domain rules, set block vs quarantine, export and import rules as JSON, and test messages in a Shield Simulator that returns Blocked / Quarantined / Allowed with reasons.
- Analyzes an uploaded audio file, a microphone recording, or a direct HTTPS audio link for experimental acoustic signals.
- Includes a dedicated "Where & How to Complain" India reporting guide (1930, cybercrime.gov.in, Chakshu / Sanchar Saathi, SIM/IMEI checks, bank/UPI freeze steps, evidence checklist).
- Includes a dark/light theme toggle persisted in `localStorage` and following the system preference on first load.

## Important limits

The protection queue is simulated. This browser app cannot intercept real SMS or WhatsApp delivery, access cellular call audio, or block calls on the device. That requires native operating-system and telecom integration.

Phone reports are local to one browser and do not reveal subscriber identity. VERIDECT does not use the supplied reverse-lookup scrapers. Audio results are experimental acoustic heuristics, not an AI-authenticity verdict. All message, URL, phone, and audio results can be wrong; verify independently before acting.

The number and message checks run locally. A direct audio URL is fetched by your browser from that URL; some hosts block access, and the link host may see a request. Upload an audio file or record locally if that happens.

See [RESOURCE_REVIEW.md](RESOURCE_REVIEW.md) for how the supplied sample projects were handled.
