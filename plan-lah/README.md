# Plan Lah! — The Impossible Hangout

Scout six Kuala Lumpur locations, build a three-stop itinerary for four fictional friends, and deal with a transport delay or cancellation. Friday Night Run and Birthday Mission share the city board. Results show attendance and individual satisfaction, and the first three completed outings unlock one tool each. The browser saves the current run and unlocks locally.

## Run locally

Use Node 22.12 or newer.

```sh
npm ci
npm run dev
npm run build
```

Vite development starts with the checked-in mock JSON. Additional runs use the built-in generator, and deterministic rules produce complications. The production build uses the generator if Gemini is unavailable. To try Gemini locally, set `VITE_LIVE_AI=true` and run the app through Netlify Dev with `GEMINI_API_KEY` in the function environment.

## Netlify Free

Import the project into a Netlify Free site. The included configuration builds to `dist` and bundles the `chaos` function. Set a server-side `GEMINI_API_KEY` for a Gemini API project eligible for the free tier. The default model is `gemini-2.5-flash`. Set `GEMINI_MODEL` to select another free Flash model available to your project.

A live run requests a scenario at startup and one complication on itinerary submission. Both responses are validated with Zod. Missing credentials, unavailable quota, malformed responses, or failed requests fall back to local generation. No external database is required.
