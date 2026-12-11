# Week 3 · Assignment 03 — Persistent AI Conversation History

The Week 3 tutor ([`w3-01-memory-tutor`](../w3-01-memory-tutor)) upgraded from Map/RAM memory to **MongoDB** (Mongoose), plus two small read-only history endpoints. The chat contract is unchanged.

## Run
```bash
npm install && cp .env.example .env     # GEMINI_API_KEY, MONGO_URI
npm start                               # http://localhost:8005
```

## API
| Route | Behaviour |
| --- | --- |
| `POST /api/tutor/chat` `{ conversationId, prompt }` → `{ conversationId, response }` | reads this ID's history from MongoDB, calls Gemini, then stores the successful user+assistant pair; 400 invalid input · 502 provider failure · 500 database failure |
| `GET /api/conversations` | `[ { id, title, updatedAt } ]`, most recently updated first (no model call) |
| `GET /api/conversations/:id/messages` | `{ conversationId, messages: [ { role, content } ] }` chronological; 404 unknown, 400 invalid id (no model call) |

## Data model
- `Conversation`: `_id` (the conversation ID string), `title` (first prompt, max 100 chars), `createdAt`, `updatedAt`.
- `Message`: `_id` (ObjectId), `conversationId` (string reference — **not** an enforced foreign key), `role` (user/assistant), `content`, timestamps.
- Compound index `{ conversationId: 1, createdAt: 1, _id: 1 }` on messages (verified in the test output) for fast, deterministic chronological reads; `_id` is the tie-breaker when timestamps are equal.

## Behaviour and design
- History read is an async, filtered, `.lean()` query projected to `{ role, content }` **before** model invocation — only this conversation's messages are fetched.
- The turn is written **only after** a successful, non-empty model answer, and the write is awaited before HTTP 200. Metadata is an **upsert with `$setOnInsert`** (title and createdAt set once, so the original title is retained); `updatedAt` is refreshed each turn. Then both messages are inserted.
- **Not atomic:** there is no transaction. If the write fails midway the API returns 500 (never a false success); the worst case is conversation metadata whose last turn's messages are missing.
- Provider failures (502) and database failures (500) are separate code paths. If MongoDB is unreachable the server stays up and answers a controlled 500.
- **Limitations (documented, not solved):** conversation IDs are **not ownership/authentication** — anyone who knows an ID can read or continue it; two simultaneous requests for the same ID can interleave; history grows without a limit (no token-window, summarisation, RAG or embeddings, as the assignment says); data is synthetic and local-only.
- The old Map-only tests were replaced by database-backed API tests.

## Evidence (`docs/`)
`test-output-run1.txt` (15 PASS, real MongoDB + real Gemini): fresh ID → 1 conversation + 2 messages; second turn → same metadata, 4 messages, history used; original title retained; different ID has no context from the first; list shows correct titles and latest first; ordered messages (user/assistant alternating, only `role`/`content` returned); unknown → 404; invalid → 400; provider failure → 502 and nothing written (still 4 messages, no conversation created for a new ID); database unreachable → controlled 500 with no response text.
`test-output-run2.txt` + `server-run2-after-restart.log`: after restarting the server, the same ID still uses the stored history ("JavaScript" remembered) and now has 6 messages; GET returns all 6. Provider and database failures were simulated with a second/third server instance (`LLM_TEST_MODE=error`; MongoDB URI pointing to a closed port).
**Bonus (hooking these GET routes into Assignment 02's chat list so chats reopen after a browser refresh) was not built.**
