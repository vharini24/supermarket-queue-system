# Checkout

From the repository root, install the Python requirements in your environment. In backend/.env set STAFF_PASSWORD and ADMIN_PASSWORD to separate local secrets. Run one process from backend with `python -m uvicorn app.main:app --env-file .env`. In frontend use Node 24, run `npm ci`, then `npm run dev`. Use http://localhost:5174/login and a separate kiosk browser at http://localhost:5174/display. The root opens the protected board. Vite proxies /api/v1 to http://127.0.0.1:8000 during development. Fonts ship locally.

For a disconnected demo set VITE_MOCK=true in frontend/.env.local and restart Vite. See .env.example for the API override. Any nonempty password works in mock mode. The mock display is a fixed assignment. Fixture queues and status respond to actions in memory until reload. Wait values stay fixed and completions return a sample duration. No real error switches to mock data.

## Scope

The camera owns arrivals. The board shows server seconds and leaves existing visits actionable after closing a lane. Closing stops new allocations. Display changes only when the server publishes a new state, including after restart. TanStack Query polls every second on display and every two seconds on the board and analytics. Failures double the interval up to 16 seconds. No socket service is assumed.

Tab session storage holds the bearer and that tab's completed bills until logout or a 401. Server tokens expire after eight hours or restart. Sign out clears the local session only. Historical metrics need persisted, timestamped visits, model inputs and outcome data. A kiosk reset needs an explicit backend policy.

## Interaction choices

Reviewed the React Bits previews and [MIT plus Commons Clause](public/react-bits-license.md). Installed [Count Up](https://reactbits.dev/text-animations/count-up) with `npx shadcn@latest add @react-bits/CountUp-TS-TW`. Motion drives a short single-step transition on the session count, with static text for reduced motion. Never interpolate a till or estimate. Rejected [Animated Content](https://reactbits.dev/animations/animated-content) and [Fade Content](https://reactbits.dev/animations/fade-content) because their GSAP scroll effects add weight for one version transition. [Dot Grid](https://reactbits.dev/backgrounds/dot-grid) listed no extra package but its pointer response distracted from sign-in. A static receipt edge identifies the checkout instead.

## Verification

Run `npm run build` (strict tsc and Vite), `npm run lint`, and `npm test`. With Chrome installed, Python dependencies available, Vite running in real mode and port 8000 free, run `npm run e2e`. The runner launches a fresh temporary server twice using random process-only passwords and a blank temporary .env. It uses the arrivals endpoint only from the test process. Swagger UI requires internet access for its assets. Intentional 401, 409 and offline checks can produce browser network diagnostics.

See [screenshots](screenshots) for both themes at 390, 768, 1440 and 1920 px. Run `node review.mjs` to regenerate light.png and dark.png overview sheets.
