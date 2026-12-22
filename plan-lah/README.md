# Plan Lah! — The Impossible Hangout

Ask four friends about their budgets, diets and days. Scout six Kuala Lumpur venues, choose two or more distinct stops and add a signature activity at the last stop. Aim for four attending and at least 90% satisfaction. Both modes support one retry below S and an optional outing after results.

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

A live run requests a scenario at startup and a grounded incident when the optional outing starts. Both responses are validated with Zod. Missing credentials, unavailable quota, malformed responses, or failed requests fall back to local generation. No external database is required.
