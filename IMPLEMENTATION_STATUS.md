# Local implementation status

Reviewed 2026-12-22 after Phase 3. See [requirements](PROJECT_CONTEXT.md) and [working instructions](AGENTS.md). Paths are relative to plan-lah/. This replaces the pre-Phase 3 MVP gap list.

## Current behavior

- src/game.ts defines 20 venues and their 20 signature activities. Six venues are sampled together with their six activities. Only the final venue hosts activities. The date, all dietary checks, effective per-person limits and total session length determine attendance. Scores start at 82 and S requires four people and at least 90%.
- Generation reserves a free browsing or gallery stop and an inclusive meal or drink with its activity costing at most RM15 combined. Every friend can make the shared date. Everyone likes one of the two stops. The session fits 150 minutes. The solver enumerates ordered distinct pairs, host activities and days with the grading function, requiring a 100% solution and preferring lower cost among these shortest routes.
- src/chat.ts handles scoped questions about budgets, diets and days. src/main.tsx shows real names, saves discoveries, allows a single retry below S and separates outing results from grades. The first three completions unlock three more powers. Poll and Pin use the solved route. Backup saves it. Booking extends the final session by 20 minutes. Budget Check saves a draft snapshot. Shield adds RM8 per person.
- The browser uses plan-lah-v3. It reads the old completion count for unlocks and leaves the old save intact. Incompatible MVP drafts cannot resume in Phase 3.
- netlify/functions/chaos.ts validates profiles and uses the shared generator. Optional outing incidents are cancellation or shared expense. Gemini can select an eligible affected friend. Local play works without credentials.

## Verification and remaining scope

Run node phase3.test.mjs and npm run build from plan-lah/. The suite checks 1,500 generated rounds, host compatibility, diets, spending, pacing, hints, chat and mocked provider responses. Chrome checks covered both modes, Enter and Send, scoped reveals, rejection, retry reload, first-try S, keyboard sorting, 360px layout, powers and backup play. Live hosting and Gemini remain unverified. Vite reports a chunk over 500 kB.

Current scope uses a signature activity per host and a shared session limit. History-based affinity bonuses, richer profiles, a guided ideal-route walkthrough, extra modes and leaderboards remain outside this pass. No organizer rubric or measured play time has been verified.

## Workspace and intent matching · 2026-12-22

The desktop layout uses 28/44/28 columns and collapses at smaller widths. The overview legend shares numeric rules with evaluate. Chat now supports multiple named friends and topics including favourite place and priority. Priority summarizes a diet or budget concern and adds no score. History is not modeled. Only message text and character names go to the chat classifier. The server validates structured targets and attributes. Local templates render replies from the saved round. Regular Vite uses the fallback matcher. Netlify Dev with VITE_LIVE_AI=true or deployment enables the function route and GEMINI_API_KEY stays server-side.

Activities are limited to selected stops. Switching hosts moves the chosen stop to the end and replaces previous activities. Results show details on demand and animate a numbered ideal path only below S. Simulation uses its own route.

Production build and node phase3.test.mjs passed with mocked Gemini intent responses and fallback checks. Chrome verified Send, Enter, two-person reveals, invalid messages, hover help, center swap, switching hosts, saved retry, simulation and all six results grades using controlled saves. No console errors were observed. Live provider access and deployment remain unverified.
