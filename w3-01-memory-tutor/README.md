# Week 3 · Assignment 01 — Memory-Enabled Coding Tutor

An Express + LangChain (`ChatGoogle`) tutor that is built in three stages to show how conversational memory works with **stateless** LLM calls. The model never remembers anything by itself: each request sends *system prompt + prior messages + current prompt*.

## Run
```bash
npm install && cp .env.example .env     # GEMINI_API_KEY
npm start                               # http://localhost:8004
npm test                                # 7 unit tests for the memory service (no AI needed)
```

## The three stages (all routes under `/api/tutor`)
| Stage | Route | Memory | Lesson |
| --- | --- | --- | --- |
| 1 | `POST /stateless` `{ prompt }` | none | follow-up questions fail: the model only sees the current prompt |
| 2 | `POST /array-chat` `{ prompt }` · `DELETE /array-chat` | **one global array** | follow-ups work **but every user shares one history** — user TWO's request carries user ONE's messages (unsafe, demo only) |
| 3 (final) | `POST /chat` `{ conversationId, prompt }` | `Map` keyed by conversation ID | isolated memory per conversation |
| – | `DELETE /conversations/:id` | clears ONE conversation (idempotent 204) | reuse of an ID starts empty |

### Final behaviour (stage 3)
- Model input = `[system prompt, ...stored history for this ID, current user prompt]`, in chronological order; the current prompt is added to storage only **after** a successful, non-empty answer, so it appears exactly once and failed calls leave history untouched.
- `getHistory()` returns a copy, so callers cannot corrupt stored history. `clearConversation(id)` deletes only that ID.
- Validation (400 before any model call): `conversationId` must match `[A-Za-z0-9_-]{1,100}`; `prompt` a non-blank string ≤ 2000 chars. Model failure/empty answer → 502 with a generic message.
- The system prompt (`prompts/tutor.prompt.js`) is separate from the history and tells the model to say so when earlier messages don't contain what the student refers to.
- **Memory is in RAM only: restarting the server erases every conversation.** Multiple simultaneous requests for the *same* conversation may interleave (acceptable for this stage; a database/locking would be needed to serialise them). History grows without a cap in this stage.
- A `[trace]` line is logged for every model call showing the message *roles and short previews* sent (synthetic test text only, never keys), so the three stages can be compared.

## Evidence (`docs/`)
- `unit-tests.log` — 7/7 unit tests: unseen ID empty, order preserved, per-conversation isolation, copy-on-read, clear only one ID and reuse empty, ID/prompt validation (bonus).
- `test-output-run1.txt` — 17 PASS, 0 FAIL against the live API with real Gemini calls (synthetic data): stateless forgets; global array leaks (see trace); Chat A remembers JavaScript, Chat B remembers Python and not A's; "simplify the previous example" uses the previous assistant message; clearing A leaves B; 400 cases (missing/invalid/too-long ID, blank/non-string prompt); provider failure → 502 twice with no partial state; history still intact afterwards.
- `server-run1.log` — traces showing the exact messages sent in each stage, e.g. stage 2: `sends 4 message(s): system | user:"(User ONE) My preferred language is Python..." | assistant:"OK!" | user:"(User TWO, a different person who has never spoken before)..."`, i.e. one user's text reaches another user's request.
- `test-output-run2.txt` + `server-run2-after-restart.log` — after a server restart the earlier conversation is gone (in-memory limitation).
- Provider failures are simulated with the test-only switch `LLM_TEST_MODE=error` on a second server instance.
