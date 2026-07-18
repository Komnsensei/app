# builderBRO — Product Requirements & Build Log

## Original Problem Statement
Build a landing page promoting "builderBRO Assistant" — a terminal-first local AI agent CLI + optional web UI (v3.1 by PassionCraft). Review uploaded source files (README, bromance.mjs, cli.mjs, bro-build.mjs, loader.mjs) to reflect real capabilities.

### User Choices (verbatim)
- Goals: waitlist signups + GitHub installs + capability showcase + awareness for other repos.
- Visual: bold playful "bro" energy; construction-yellow / white / black neobrutalist; Johnny Bravo knock-off mascot; tagline "BROs don't let BROs skip launch days".
- Structure: multi-section landing with nav + a working chat window to test capabilities.
- CTA: github.com/komnsensei/builderbro.
- Chat: should work like Grok/Gemini/Claude/GPT with functions/abilities menu, storage, quips, thinking dropdown, timers. Follow-up: make chat a SEPARATE PAGE = Grok clone in builderBRO style, PIXELATED visuals.

## Architecture
- **Frontend**: React (CRA) + Tailwind + framer-motion + Lenis (smooth scroll) + react-fast-marquee. Routes: `/` (Landing), `/chat` (Grok-style console).
- **Backend**: FastAPI + MongoDB (motor). LLM via emergentintegrations `LlmChat` streaming (openai gpt-5.4) with EMERGENT_LLM_KEY.
- **Design**: Neobrutalist construction theme. Fonts: Anton (display), JetBrains Mono (body), Press Start 2P (pixel accents on chat page).

## Implemented (2026-07-18)
- Landing: sticky Navbar, kinetic Hero (masked line reveal, floating mascot), tagline marquee, 6-card Features manifesto, Grok-console teaser, Bromance connector registry (filterable), Waitlist signup + GitHub install code block, Footer.
- Chat console (/chat): Grok clone — sidebar with conversation history (create/open/delete), New Build, model selector dropdown, empty state with pixel mascot + suggestion chips, live SSE streaming with thinking indicator + timer + rotating quips, "Spot me" launch-day mode, attach/mic (stubbed with toasts), Enter-to-send.
- Backend APIs: `/api/waitlist` (create+dedupe), `/api/waitlist/count`, `/api/chat/stream` (SSE, chat & spot modes), `/api/conversations` (list/delete), `/api/chat/history/{id}`.
- Bro persona system prompt + SPOT launch-day-copilot persona.
- Verified: testing agent 100% backend + 100% frontend (iteration_1).

## Backlog / Next
- P1: Persist chat sessions per visitor (localStorage session id) so history survives reloads across the same browser.
- P1: Markdown rendering + code-block syntax highlighting in chat messages.
- P2: Real file upload (object storage) and voice input (Whisper) — currently stubbed.
- P2: Waitlist admin view / export; email confirmation (Resend).
- P2: "Other repos" awareness strip linking PassionCraft projects.
- P2: Add more real model options to the selector once available.
