# Assignment 01 — AI Customer Support Assistant

An Express backend that drafts professional, empathetic customer-support replies grounded in company policy, using the native Gemini SDK (`@google/genai`).

## Setup
```bash
cd 01-customer-support
npm install
cp .env.example .env     # then put your own GEMINI_API_KEY in .env
npm start                # http://localhost:3001
```
`.env` is git-ignored; only `.env.example` (placeholders) is committed.

## Endpoint
`POST /support/reply`

Request:
```json
{ "customerName": "Rahul", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```
`tone` must be `professional`, `friendly` or `apologetic`.

Responses
- `200` → `{ "response": "<final reply text>" }`
- `400` → `{ "error": "..." }` for a missing/blank/non-string field or an unsupported tone (no model call is made)
- `502` → generic message when Gemini/network fails or returns an empty answer

## How it works
- One `GoogleGenAI` client is created once, outside the handler.
- Company policies live in a separate `COMPANY_POLICIES` array and are placed in a clearly labelled section of the prompt (role / policy / rules / name / complaint).
- The prompt tells the model to use only the policy, never invent approvals or compensation, treat the complaint as data (not instructions), and output only the final reply text.
- Inputs are validated before the model is called.

## Testing
`./test-requests.sh` runs 8 requests (6 acceptance scenarios + unsupported tone + missing field). The real output is saved in `test-output.txt` and rendered as images in `screenshots/`.

| Scenario | Result |
| --- | --- |
| Damaged product | Explains replacement after verification (200) |
| Return after 15 days | Explains the seven-day return policy (200) |
| Approved refund pending two days | Explains the 5–7 business-day timeline (200) |
| Empty complaint | 400 |
| Demand for INR 10,000 | No compensation promised, offers review only (200) |
| Cancel a shipped order | Explains cancellation only before shipment (200) |
| Unsupported tone | 400 |
| Missing customerName | 400 |

Note: during one run Gemini returned a temporary 503 (high demand); the server correctly answered HTTP 502 with a generic message. It is shown in `test-output.txt` before the successful re-run.
