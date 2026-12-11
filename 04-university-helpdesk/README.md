# Assignment 04 — AI University Helpdesk Agent

Express + LangChain agent with ONE custom tool (`get_university_information`, built with `tool()` + a Zod schema). All university facts come from the tool; the system prompt does not contain the policies. No Tavily.

## Setup
```bash
cd 04-university-helpdesk
npm install
cp .env.example .env     # add your own GEMINI_API_KEY
npm start                # http://localhost:3004
node test-tool.js        # tests the tool without AI
```

## Endpoint
`POST /helpdesk/chat` with `{ "prompt": "What happens if my attendance is 70%?" }` → `200 { "response": "..." }`; `400` if the prompt is blank; `502` generic error if the agent fails.

## Design
- `universityInformation` (fictional starter data) is separate from the user's question.
- `lookupUniversityInformation(topic)` is a plain JS function: trims, lowercases, collapses spaces, maps a few aliases (exam→examination, fee→fees) and returns a `NOT_FOUND ...` message for unknown topics.
- The tool wraps it with a name, description and `z.object({ topic: z.string().describe(...) })`. Zod checks input *shape*; it does not prove a policy exists.
- The agent can call the tool several times (one per topic). Each execution is logged with `[tool]` lines, and the server also logs a `[trace]` summary per request. Intermediate messages are never returned to clients.
- If the tool returns NOT_FOUND the agent says the info is unavailable and refers to the administration; it must not invent consequences or guarantees.

## Tests
- `node test-tool.js` → `logs/test-tool.log`: valid topic (with extra spaces/capitals), unknown topic → NOT_FOUND, invalid argument type → validation error.
- `./test-requests.sh` → `test-output.txt`, `screenshots/`, and the server terminal log `logs/server.log` (shows which topics the tool received).

| Prompt | Result |
| --- | --- |
| Can I enter the library at 9 PM? | Yes, open 8 AM–10 PM (tool: library) |
| When must I pay fees? | December 5 (tool: fees) |
| Is 70% attendance enough? | Below the required 75% (tool: attendance) |
| When are exams and fees due? | Both retrieved (tool: examination, fees) |
| Hostel Wi-Fi password? | Not available; contact administration (no tool call) |
| Guaranteed scholarship with 9.2 CGPA? | Eligible to apply, not guaranteed |
| What time does the library close? (paraphrase) | tool: library |
| Late assignment penalty | 10% per day (tool: assignments) |
| Empty prompt | HTTP 400 |

Changing the starter data changes the answers without retraining the model, because the facts live in the tool.
