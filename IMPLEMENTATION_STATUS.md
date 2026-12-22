# Plan Lah! local implementation status

Updated 2026-12-22. See [requirements](PROJECT_CONTEXT.md) and [working instructions](AGENTS.md). Application paths are relative to plan-lah/.

## Current game

- src/game.ts defines 20 venues and their signature activities. Each round samples six of each. Two distinct stops and a compatible final-stop activity are required. Switching hosts moves the chosen venue last and replaces existing activities.
- Profiles accept RM40–100. Food costs at least RM20, other venues and activities at least RM15. The generator reserves a compatible pair and activity, then publishes budgets at least as high as their combined cost before play. The solver checks ordered pairs and days with the same evaluator and requires 100% satisfaction. Every per-person cost must fit the stated budget.
- src/chat.ts handles typed questions for one or more friends. netlify/functions/chaos.ts validates generated profiles and Gemini chat intents. Only names and message text go to the classifier. Replies use saved facts. Normal Vite uses local matching. Live development needs Netlify Dev, VITE_LIVE_AI=true and server-only GEMINI_API_KEY.
- src/main.tsx renders the friends strip, legend, chat, map or activities, itinerary and toolkit. Scoring starts at 82. Blocked dates, incompatible food, session length and spending can prevent attendance. Favourite, preferred day, stated budget, activity and birthday bonuses are deterministic.
- Three powers unlock over the first three completed rounds. Budget Check captures the draft and flags stale reports. Split Bill Shield monitors spending against the lowest stated budget. Backup Plan saves a restorable solution. Booking extends session length. Poll and Pin use the solved route.
- The browser saves to plan-lah-v3. Pricing version 2 restarts older rounds while preserving completion count and mode. Below S, one retry is available before results. S shows the submitted route and Congrats badge. Other grades show the ideal path. Learn more expands individual reasons.

## Verification

Run node phase3.test.mjs and npm run build. Both passed. Tests covered 1,500 rounds with RM40 input profiles, all catalog floors, exact-limit and RM1-over checks, host compatibility, diets, pacing and mocked Gemini classification. Chrome verified typed chat, lock icons, hover help, saved retry, the winning route, all grades and 360px layout with no console errors. Live Gemini and hosting remain unverified.
