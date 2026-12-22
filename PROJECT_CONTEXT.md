Plan Lah! — The Impossible Hangout
Start here in VS Code
The existing local Windows Plan Lah! checkout is the source of truth. This document captures the design intent and the features verified in the Cloud conversation. The Cloud copy was outside Git, and the conversation could not access or verify the contents of the Windows checkout. The owner reported that Version 1 was pushed to GitHub. The Phase 1 and Phase 2 implementation status below describes the Cloud build, so check each feature in the local checkout before assuming it is present there.
- Open the existing project folder in VS Code. Use pwd and git rev-parse --show-toplevel to confirm the workspace and repo root before editing. Check the branch, working tree, and configured remote without printing credentials.
- Edit the local project directly. Preserve teammate changes, Git history and remotes, local environment settings, Netlify configuration, dependency lockfile conventions, and working features. Do not recover or merge previous Cloud versions, start a replacement repo, or generate ZIPs.
- Install dependencies from the local project manifest and lockfile. For the Cloud stack, the commands were npm ci, npm run dev, and npm run build with Node 22.12 or newer. Use the local project's requirements if they differ.
- Run the production build and relevant browser checks after edits. Let the owner preview and test locally before committing or pushing. Push to GitHub only on explicit request. Never force-push.
- An earlier request proposed the commit message Version 2 - Updated Plan Lah gameplay and a push to origin/main after approval. The Cloud session did not make that commit or push. The later local-only workflow governs further work.
Hackathon brief and judging
The user requested a six-hour MVP, using only free tools and services. The supplied guide specified this initial deliverable.
Area	Original six-hour scope
Setting	One explorable city map with six locations
Group	Four AI-generated friends with schedules, budgets, and hidden priorities
Planning	Calendar and budget information, three itinerary slots, and one planning phase
Outing	A simplified live outing with moving friend icons
Complications	Cancellation and transport delay
Tools	Six planning abilities
Modes	Friday Night Run and Birthday Mission
Session length	Approximately eight minutes for the MVP. The wider concept mentioned three to five minutes across both phases
AI calls	Generate friends at round start, then make one call after itinerary submission to target the plan’s weakest point
Cost	Free options only. Mock JSON for development, an in-app generator as fallback, and Gemini Flash as the primary provider
The supplied guide and conversation did not include an official judging rubric, category weights, submission format, or a measured target for demo performance. Verify those with the organizer. For demo preparation, the brief supports highlighting the social puzzle, how AI complications change available choices, a complete short replayable loop, and reliable play when the API is unavailable. Those are demo priorities, not official criteria.
Game concept and objectives
A group of friends has been saying “we should meet soon” for six months. The player tries to make one Kuala Lumpur outing happen despite dates, budgets, dietary restrictions, travel, habits from earlier outings, and last-minute changes. The broader pitch mentions five friends. The playable MVP uses four.

The player balances attendance and satisfaction. A popular route can fail if an individual cannot afford it, find compatible food, arrive on time, or make the selected day. A simple route can score well by fitting everyone. New pools, group profiles, surprises, and unlocks encourage another attempt. Birthday Mission frames the outing as a surprise and withholds the destination from the birthday guest’s invite during the optional simulation.

The original city concept included Mamak Corner, Mall District, Karaoke Tower, Board-Game Café, Night Market, Cinema Complex, Escape Room Alley, LRT Interchange, Park District, and Friend’s House. These were ideas for the full design. Use the actual local catalog to determine which variants exist.
Gameplay status
Original MVP · verified in Cloud
- A clickable city map, scouting, costs and slot details, and drag-and-drop stops with keyboard reordering.
- Four friends with individual schedules, likes, budgets, diets, travel origins, and hidden priorities. Mock data, generated fallback scenarios, and a Gemini scenario endpoint.
- Friday Night Run and Birthday Mission. A simplified outing animates friend markers and offers responses to delays or possible cancellations, such as waiting, taking a ride for RM8 per person, switching to a saved backup, or continuing without someone.
- Six tools and local save/resume. Three tools start unlocked and the first three completed rounds unlock the others. An unlock supplies a tool for future rounds. Its use is consumed for the current round.
- Early MVP checkpoints showed Netlify-ready configuration. Public Netlify deployment and live Gemini were not verified.
Phase 1 · verified in Cloud
- Every location displays dietary choices or the absence of food service. The engine checks every food stop against each friend’s requirements.
- Prewritten group messages and deterministic free-text questions, with an eight-message limit per run and a guarded response model.
- Friday, Saturday, and Sunday choices corresponding to dates for the run. Participants have preferred days and conflicts. Scheduling checks first-stop travel, inter-stop transfers, opening and closing constraints, final cutoff, and budget.
- Lifted the old three-stop cap. Add, repeat, reorder, and remove locations.
- Dedicated toolkit sidebar with hover and keyboard-focus tooltips, current uses, and one-use costs. Scouting and ordinary edits do not spend toolkit uses.
- First-submit S goes straight to results. Below S shows a targeted hint and allows one retry. Submission after the retry always reaches results. Hint and retry state survive reload.
- Results show attendance, percentage satisfaction, individual reasons, hidden priorities, and history. The old live outing is optional from results and does not rewrite the submitted grade.
Phase 2 · verified in Cloud
1. Discover the group. The Friends Overview sits directly above the city map. Name, budget, available hours, diet, and preferred day start as ??? in each card. A valid chat request reveals the corresponding field for the addressed friend, or for the group when no friend is addressed. A day reply can mention a blocked day. Opening dialogue identifies speakers by name even while overview names are concealed. Unsupported or mixed prompts fall back to “No valid answer” without disclosing hidden priorities, history.
2. Choose locations and a date. Each round persists six sampled locations from a 20-location catalog and six sampled activities from a 20-activity catalog. Inspect and scout map pins, then choose a date, meeting time, and ordered location itinerary. Repeat visits are allowed. Pins and itinerary items omit travel-minute distance labels. On-site durations and meeting times are still displayed, and travel time still affects scheduling.
3. Lock locations and select activities. The second step requires at least one activity and schedules selected activities sequentially at the final location. Activities can be added, repeated, reordered, and removed. The player can return to edit the location step before submission. Costs, durations, opening/day windows, food options, and affinities apply across both steps.
4. Use Budget Check on the draft. A single current toolkit use compares the full per-person cost against each stated budget. The report identifies overages and affected people or confirms that the plan fits everyone. It is a snapshot and is marked stale after relevant draft changes. It does not fill the Friends Overview.
5. Submit and learn. The two-chance rules still apply. Final results explain scoring contributions per person, including positive dietary, preference, location, activity and history matches alongside blocking conflicts and other penalties. The ideal-route panel shows the date, estimated score, cost, and ordered location and activity timings with step controls and map focus.
6. Review results or start a new round. The optional simulation includes both location and activity steps. It describes delays/cancellations and supports the existing responses. The saved final plan is restored afterward. Restart samples a new pool and refills tool uses while retaining unlock progression.
Rules that keep the systems aligned
- A plan combines the outing mode, date and start time, ordered locations and activities, friend constraints, and active powers. The route adds travel between venues and schedules activities at the final venue. It checks the host’s closing time through the end of those activities.
- Food compatibility is checked per food stop or tasting. A non-food option does not require a dietary match. A compatible option can earn points. An incompatible one blocks that participant.
- Budget Check and grade evaluation share the same budget calculation. The chat reveals the stated budget only. Each stated budget is a hard limit.
- Attendance is blocked by date, effective-budget, first-leg travel, timing, or dietary conflicts. The scoring engine starts each friend at 82, records applicable bonuses and penalties, clamps to 0–100, and assigns zero to people who cannot attend or withdraw. Mean group satisfaction includes those zeros. Activity affinities map to inclusive plans, simpler routes, thrift, and early finishes. The matching history bonus represents the same concern experienced on a previous outing. The results do not depend on Gemini’s opinion.
- Every new pool preserves at least one affordable, compatible location/activity pairing that can reach 100% under the supported scenario constraints. The reference solver checks one-location/one-activity plans across the sampled pool, dates, and meeting times using the same grading engine. Under the current sampler and scoring ceiling, 100% with the minimum two items is optimal. Revisit the guarantee and the search if either changes.
- The hint selects a prevalent category of conflict, or prompts for activity/trait fit when hard conflicts are absent. It keeps the exact route for final results.
- The current deterministic grade scale supersedes the early draft’s labels.
Grade	Label	Cloud Phase 2 rule
S	It Actually Happened	All four attend and group satisfaction is at least 90%
A	Solid Plan	All four attend with satisfaction below 90%
B	Close Enough	Three attend
C	Needs Work	Two attend
D	Barely Made It	One attends
F	Next Time Lah	Nobody attends
Current toolkit
Power	Effect
Poll Bomb	Lists sampled group-favourite locations without filling individual overview fields
Budget Check	Reviews the current draft against the group’s real spending limits
Early Booking	Adds 20 minutes of closing grace to the selected booked venue
Backup Plan	Saves a route for restoration during planning
Location Pin	Improves first-leg travel estimates and reduces the impact of delays
Split Bill Shield	Monitors the lowest stated budget while editing
AI design and implementation
Intended full design. The “Chaos Coordinator” generates coherent social puzzles, including independent personalities, schedules, budgets, diets, preferences, previous encounters, travel origins, reliability, compromise tolerance, and hidden deal-breakers. It can react to over-planning, poor contingency planning, uneven compromises, and repetition across runs. Its complications should change who can come, when the group arrives, or how the route unfolds. The broader guide proposed structured fields for weakness, trigger time, affected friends, new arrival times, and available responses. After failure, the game should explain the actual chain of events.

Implemented Cloud design. Netlify Functions mediates Gemini Flash. The default configured model was gemini-2.5-flash. Startup or restart can request a scenario with four distinct fictional friends. The original MVP requested a complication on submission. Phase 1 and Phase 2 moved that call to the optional outing so the one-retry flow and grade stay deterministic. The backend passes a combined route and returns a validated incident type, friend index, short description, and delay minutes. It does not run independent agents or use the larger planned event schema. Local rules choose a cancellation when someone cannot attend and a transport delay otherwise. Chat, budgets, grading, tool state, and ideal playback are local deterministic logic.

Development defaults to mock JSON and can use procedural fallback scenarios. Timeouts, missing credentials, failed requests, and invalid response shapes fall back to local play. File-based offline play skips requests. Public hosting and live provider behavior must be verified separately.
UI and UX
- Dark city-board layout with high-contrast mint actions, colored map markers, and animated navigation/friend markers. Map locations and activities use separate selection views.
- Friends Overview above the map makes discovered information visible while planning. Group chat is the discovery surface, with bounded input, a visible feed, and topic-specific replies.
- Itinerary and toolkit are separate panels. Scouting reveals item details, and dietary tags distinguish food service from non-food venues. Stacked layout supports mobile widths.
- dnd-kit provides pointer and keyboard reordering. Tool tips are available on focus and hover. Important state and feedback use semantic headings and live regions. Framer Motion honors reduced-motion preferences.
- The results distinguish the submitted route, its numerical breakdown, the ideal-route walkthrough, and the optional playable simulation.
- A Cloud preview link previously showed an access error for the owner even though the service responded inside Cloud. Standalone HTML builds were tested with network assets/API blocked. The agreed ongoing preview workflow is local Vite in VS Code.
Technical architecture
Component	Role
React + TypeScript, Vite, Tailwind CSS	App, typed components, dev server, production build, and styling
Framer Motion, dnd-kit, Lucide React	Animations, accessible sorting, and icons
Zustand persist, localStorage	Round state, pools, chat reveals, attempts, toolkit use, and unlocks. Cloud Phase 2 used plan-lah-v1 with schema version 2
Zod	Scenario, itinerary, and event validation at the API boundary
Netlify + Netlify Functions	Static build and server-side AI integration
Gemini Flash	Primary provider using the free tier. Groq was an optional second provider and was not integrated
Supabase	Optional leaderboard service. No leaderboard or backend database was implemented
Cloud file map for orientation. Check the local project before relying on these paths.
- src/catalog.ts defines the 20 locations, 20 activities, tags, affinities, and solvable sampler.
- src/game.ts defines schemas, date choices, schedules, budget checks, grading, hints, ideal-route selection, and fallback incidents.
- src/chat.ts holds the scoped intent matcher and reply templates. src/mock.json holds the initial four-person fixture.
- src/main.tsx holds orchestration and persisted state. src/RoundPanels.tsx renders the friend overview, activity picker, and ideal itinerary playback. src/style.css handles layout and feedback styling.
- netlify/functions/chaos.ts handles provider calls and response validation. netlify.toml builds with npm run build, publishes dist, and points to the functions directory.
- Server-only configuration names include GEMINI_API_KEY and the optional GEMINI_MODEL. VITE_LIVE_AI=true opts into live requests in development when the function route is available, such as with Netlify Dev. The Vite setting is a public flag. Keep all credential values on the server and out of commits. This document includes no credentials.
Planned, partial, or unverified
Status	Feature or limitation
Partial	Birthday Mission has surprise framing and a score bonus. A full suspicion meter, changing cover story, and richer reaction logic were not built.
Partial	The original concept charged planning time for scouting and amplified momentum changes. The later toolkit design instead ties spend to one-use powers. Scouting is free and momentum is a limited mechanic in the verified build.
Partial	Date choices cover a single Friday-to-Sunday window and the Cloud implementation uses fixed friend-slot vote profiles. Richer movable schedules, transport networks, and venue-specific booking systems remain design ideas.
Partial	Guarded chat recognizes supported patterns and avoids leakage. It is deliberately phrase-sensitive and does not support arbitrary conversation. Group dialogue can identify speakers before names are revealed in the overview.
Partial	The current optimizer relies on guaranteed ideal pairs and does not search all possible longer itineraries. Activities are hosted at the last location rather than attached independently to arbitrary stops.
Planned	Student Budget Mode, Everyone Lives Far Away, Monsoon Mode, Eight-Person Nightmare, Daily Plan, and Endless “Can Change Ah?”
Planned	Leaderboards, daily rankings, unlockable city locations, escalating rounds, persistent AI player-habit memory, independent relationship and compromise systems, and additional weather/transport complications.
Planned	Extra tools from the original pitch, including Grab XL, Mum Said No, Majority Vote, Flexible Reservation, and Friendship Teleport.
Unverified	Live Gemini API in production, Netlify deployment on the project’s actual site, teammate changes, and all code already present in the local Git checkout.
Known warning	Vite’s production build succeeded but reported a JavaScript chunk over 500 kB. Cloud browser tests reported zero runtime or console errors in the tested flows.
Verification history and suggested local acceptance tests
The Cloud builds passed TypeScript and Vite production builds. Chromium checks covered both modes at the MVP stage, keyboard location/activity sorting, mobile width, save and resume, scoped reveals and unsupported questions, depleted and replenished toolkit uses, Budget Check and stale feedback, both submit paths, retry persistence, grade breakdown, ideal playback, and optional outing. A seeded test checked 100 distinct Phase 2 pools and found a 100% route in each under minimum budget and maximum travel constraints. A mocked provider test verified that Netlify accepted multi-stop location/activity plans and validated the response. Standalone HTML reached submission with network requests blocked.

Before modifying the local baseline, confirm what it already supports. After each change, test a successful first submission, a failed first submission followed by one retry, and persistence through reload. Add a combined location/activity budget test that exercises the exact spending limit, a dietary mismatch, and a closing-time conflict. Recheck sorting and layout with keyboard and mobile viewport. Check that production UI assets, progress saves, and the scene starting without a live key still work.
Remaining development priorities
1. Confirm the local baseline and organizer rubric. Establish a clean build and play one full local run before implementing new features.
2. Test the highest-risk cases on the local app. Prioritize saved-round migrations, exact chat fields, toolkit consumption, timing with repeat visits, and the sampler’s ideal-route guarantee.
3. Verify the free Netlify/Gemini configuration if a hosted demo is required. Test valid AI output, missing/invalid responses, exhausted quota, and no-key fallback. Keep the offline/local demo path available.
4. Polish the shortest demo path. Make good question examples easy to discover, help the player understand the two planning steps, and ensure results show a clearly actionable explanation. Measure the actual round length.
5. Keep larger mode, leaderboard, and simulation upgrades behind the core loop’s reliability. If scoring or catalogs change materially, update the optimality proof and avoid presenting a merely feasible path as optimal.

## Phase 3 requirements · 2026-12-22

These owner instructions supersede conflicting Cloud details above. Show real character names throughout. Send and Enter must handle scoped deterministic chat, reject unsupported questions with “No valid answer” and reveal only requested fields. Remove arrival windows, transit and distance-based timing throughout. Keep day/date availability and overall session pacing.

Limit the 20 locations to Entertainment, Food, Beverage and Shopping. Sample six locations and six activities per round. Guarantee a compatible ideal outing with at least two distinct locations and one activity for all four friends within date, food and effective budget constraints. Ground all toolkit feedback, retry hints and final grading in the same scenario and solver. See [local status](IMPLEMENTATION_STATUS.md) for implementation choices and verification.
## Workspace and chat update · 2026-12-22

Keep the four friend cards and scoring legend below a compact header. The written desktop order is group chat, map or filtered activities, then itinerary above compact powers with tooltips. Use server-side Gemini only to match chat targets and attributes. Resolve responses and reveals deterministically. Keep grades and solver deterministic. Show score details on demand and draw the ideal path only on the results map for grades below S.

## Pricing and results revision · 2026-12-22

This revision supersedes earlier pricing, powers and simulation descriptions. Typed chat only. Use lock icons and retain toolkit unlock progression. Profiles start at RM40. Food costs at least RM20, other venues and all activities at least RM15. Publish budgets sufficient for a compatible two-stop route with an activity. No power increases spending limits. Remove the optional simulation and the S threshold explanation from the interface. Highlight the submitted route and display Congrats for S. Highlight the ideal path for lower grades.