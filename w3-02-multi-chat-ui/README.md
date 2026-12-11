# Week 3 · Assignment 02 — Multi-Conversation AI Chat UI

A React (Vite) chat interface with **New Chat** and chat switching, talking to the Map-backed tutor API from [`w3-01-memory-tutor`](../w3-01-memory-tutor) (`POST /api/tutor/chat`).

## Run
```bash
(cd ../w3-01-memory-tutor && npm install && npm start)   # API on :8004
npm install && npm run dev                               # UI on http://localhost:5176 (proxy /api -> :8004; override with VITE_API_TARGET)
```

## How it works
- **Three different things (the point of the assignment):**
  1. *UI state* — React state: `chats` (id → `{ id, title, messages, error }`), `order`, `activeId`, `pendingId`. The visible transcript is derived from `activeId`.
  2. *Server RAM* — the backend's `Map` keyed by conversation ID (the history it keeps).
  3. *LLM input* — what is actually sent to Gemini for one request: system prompt + that ID's stored history + current prompt (see the server `[trace]` lines).
- `crypto.randomUUID()` runs once in a lazy `useState` initializer (first chat) and once per click in the New Chat handler — never per request or per render. Each chat has its own ID and starts empty; titles come from the first message (no LLM).
- `send()` captures `originId` **before** `await`, and all state updates use `originId`, so a reply can only land in the chat that asked.
- While a request is pending, sending, **New Chat, switching chats and deleting are disabled** (the safe choice allowed by the assignment).
- Empty input is blocked; "Tutor is thinking…" is shown while loading; a failed request shows an error alert **and no assistant message is added**.
- Refreshing the page removes all chats and creates a new first chat (no persistence claimed; the sidebar says so).
- **Bonus:** *Delete (local only)* removes the chat from the UI (server history stays in RAM); *Delete + clear server history* also calls `DELETE /api/tutor/conversations/:id` for that chat's ID only.

## Evidence (`docs/`) — driven in a real browser against the real API
| Scenario | Observed |
| --- | --- |
| New chat A, two messages | both POSTs used `d646486d-…` (server trace lines 1–2); reply "You prefer JavaScript!" |
| New chat B | new ID `36c91fd7-…`, blank transcript |
| Ask in B something that only refers to A ("Which language do I prefer?") | trace: **2 messages** sent (system + prompt) — no A history; reply "I don't have that information yet" |
| Switch back to A | transcript restored (id `d646486d-…`); follow-up "Print hello in my preferred language" answered with JavaScript; trace shows 6 messages sent for A's ID |
| Switch/New Chat during loading | buttons disabled while "Sending…" was shown |
| Backend failure | on the very first attempt the dev proxy could not reach the API (HTTP 502); the UI showed "Request failed: Request failed (502). No answer was received." and no assistant message |
| Refresh | chat list gone, a new ID generated |

`docs/tutor-server-ui-session.log` is the API terminal log of the session (trace per request with the conversation ID); `docs/ui-chat-A-after-switching-back.pdf` is a print of the browser page after switching back to chat A.
