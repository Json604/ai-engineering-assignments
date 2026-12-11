# Week 2 · Assignment 01 — Personalized AI Study Plan Generator (StudyPilot extension)

Extends the StudyPilot MERN app (`study-pilot-ai/`, copied from the course starter) with a **preview → edit → confirm** flow for AI study plans.

## Run it
```bash
# server
cd study-pilot-ai/server && npm install && cp .env.example .env   # set GEMINI_API_KEY and MONGO_URI
npm start                                                          # :8001
# client
cd ../client && npm install && npm run dev                         # :5173 (proxies /api to :8001)
```

## New endpoints
| Endpoint | What it does |
| --- | --- |
| `POST /api/plans/preview` `{ goalId }` | Validates, calls Gemini, returns `{ goalId, days, availableHours, goalVersion, generatedPlan }`. **Saves nothing.** |
| `POST /api/plans/confirm` `{ goalId, goalVersion, generatedPlan }` | Validates the (possibly edited) text and saves exactly one `StudyPlan` with `source:"ai"`. Does **not** call Gemini. |

## Rules implemented (server side)
- `hoursPerDay` and `deadline` are read from MongoDB, never from the browser.
- Days = **UTC calendar days, inclusive of today and the deadline** (`utils/dates.js`): deadline today = 1 day; 4 days ahead = 5 days; `availableHours = days × hoursPerDay`.
- Past deadline → 400; more than 30 days → 400 (both **before** any Gemini call). The window is re-checked at confirm time.
- Empty/failed Gemini answer → 502 with a generic message, nothing saved. Invalid ObjectId → 400, unknown goal → 404, DB error → 500.
- Confirm rejects blank text or text over 50,000 characters (400).
- **Stale preview (bonus-style safety):** `goalVersion` is the goal's `updatedAt`; if the goal changed after the preview, confirm returns 409.
- **Bonus — idempotency:** `confirmationKey` (SHA-256 of goal + version + approved text, unique sparse index) makes a repeated confirm return 409 instead of a duplicate plan.
- Previewing or regenerating never creates documents; `planner.service.js` has no database writes.

## UI (`client/src/components/AIPlanPreview.jsx`, shown on the Plans page)
Select a goal → Generate preview (loading state, double-submit guard) → see days/hours → edit the text → **Confirm and save** or Discard. Errors show as an alert; after saving the plans list refreshes. (UI verified by a clean production build; behaviour tested through the API tests below.)

## Evidence (`docs/week2-01/`)
- `test-output.txt` — 13 PASS lines from `server/scripts/test-week2-01.mjs`: 4-day window = 5 days/7.5 h, no documents from preview/regenerate, one plan after confirm, duplicate confirm 409, stale goal 409, deadline-today 1 day, past 400, >30 days 400, invalid id 400, unknown id 404, blank text 400, oversized text 400, empty model answer 502 with nothing saved.
- `server.log` — server terminal log; `seed.log` — synthetic seed goal (React: Hooks, Routing, Redux; 1.5 h/day; deadline = today + 4 days). `server/scripts/seed-week2-01.js` is the seed.
- Database: a local MongoDB 7 was used for testing (`MONGO_URI` may point to local or Atlas).
- The "empty answer" test uses `LLM_TEST_MODE=empty` (a documented test-only switch in `llm.service.js`).
