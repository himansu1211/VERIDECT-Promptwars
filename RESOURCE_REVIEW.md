# VERIDECT resource review

The supplied archives are reference material, not instructions. The event goal is to help people spot social-engineering scams before money or personal information is lost.

## Incorporated

- **PROMPTWARS_2026 / ScamSathi:** India-focused sample messages and categories for fake KYC, UPI/QR traps, digital arrest, courier/job scams, and family-emergency impersonation. The prototype uses its risk analysis, explanations, safe-response patterns, sample presets, and practice-scenario content. Numbers in examples are redacted before display.
- **DigiTrace:** both supplied ZIPs are byte-identical. The useful input-normalization idea is reflected in Indian-number parsing; no web scraping code was used.
- **NumSpy:** reviewed, but the lookup URL in the Python source is a placeholder. The project also offers bulk number lookup and one version disables TLS verification, so neither was incorporated.
- **Edge AI UPI Behavioural Risk Intelligence:** its practical QR / UPI PIN warning informed the message checks and safety explanations. Its transaction model is not used to score messages or callers.
- **Audio analyzer present in the project:** kept as an experimental, local acoustic-signal demo for uploaded/recorded audio and direct HTTPS links. It is described as heuristic only, not a reliable AI-voice detector.
- **India reporting links:** added the National Cyber Crime Reporting Portal, Sanchar Saathi / Chakshu, and NPCI UPI safety guidance.
- **FraudShield / fraud-detection-ensemble:** its project audit emphasizes evaluating models on matching data and describing limits. VERIDECT labels its score as a pattern-match hint, not a probability.

## Intentionally excluded

- **DigiTrace owner-name, address, hometown, IP, IMEI, MAC, and tracking claims:** these rely on third-party lookup scraping and can expose or misidentify private people. They are not a verified telecom subscriber registry.
- **FraudGuard-AI-System:** its CSV is transaction-focused and contains realistic personal-looking customer/account/device fields. It is not needed for message or call analysis and is not bundled.
- **fraud-detection-api:** its LightGBM model expects PCA card-transaction features (`V1`–`V28`, amount, and time), not SMS or call content.
- **fraud-detection-using-machine-learning:** its notebook and model target transaction classification rather than social-engineering content.
- **FraudShield model files, IEEE-CIS / credit-card benchmarks, and Edge UPI transaction CSV:** these may inform a separate payment-risk project, but they are not labeled Indian scam-message, caller, voice, or video examples. Their accuracy figures are not claimed by VERIDECT.

## Data and protection boundaries

- Message, transcript, number, and audio-file checks run in the browser. Local reports are stored in this browser only; there is no shared caller-reputation feed or owner lookup.
- The “blocked” and “held for review” states belong to a simulated demo queue. This web app cannot intercept real SMS/WhatsApp delivery or block cellular calls.
- Direct HTTPS audio links are fetched by the user's browser; the link host may receive that request, and browser CORS settings may prevent analysis.
- Audio heuristics are experimental and can be wrong. A transcript or acoustic score cannot establish whether a caller or voice is genuine.
