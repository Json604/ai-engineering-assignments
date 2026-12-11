# Assignment 03 — AI Career Research Assistant

Express + LangChain `createAgent()` with the Tavily search tool and Gemini. The agent searches the web for current job requirements, compares them with the student's skills and returns a gap analysis, four-week roadmap, projects and the source URLs it actually retrieved.

## Setup
```bash
cd 03-career-research
npm install
cp .env.example .env     # add your own GEMINI_API_KEY and TAVILY_API_KEY
npm start                # http://localhost:3003
```

## Endpoint
`POST /career/analyze`
```json
{ "targetRole": "Backend Developer", "currentSkills": ["JavaScript","Node.js","Express","MongoDB"],
  "experienceLevel": "Fresher", "location": "India", "weeksAvailable": 4 }
```
`weeksAvailable` is the optional bonus. `200` → `{ "response": "<final agent text>" }`; `400` for invalid input (missing role/level/location, `currentSkills` not an array of strings; an empty array is fine); `502` on an unexpected failure.

## Design
- Agent, model and Tavily tool are created once at startup (`maxResults: 5`, `searchDepth: "advanced"`).
- System prompt forces search *before* any market claim, forbids invented vacancies/stats/links, requires only URLs actually returned, and requires disclosure when search fails or evidence is thin. Retrieved text is treated as untrusted.
- Only the final AI message text is returned (no intermediate tool messages). The server logs a `[trace]` line with the search queries to prove research happened.
- Tavily errors reach the agent as tool errors, so it tells the user search failed instead of pretending.

## Tests
`./test-requests.sh` → `test-output.txt` (real output), `screenshots/`, `logs/server.log`.

| Scenario | Result |
| --- | --- |
| Backend dev, India, fresher | 200, roadmap + 5 retrieved URLs (1 search) |
| Frontend role, React skills | 200, frontend-specific roadmap |
| Empty skills + weeksAvailable=2 | 200, beginner roadmap adapted to 2 weeks |
| Different location (Germany) | 200, location-aware |
| Missing targetRole | 400 |
| currentSkills not array of strings | 400 |
| Search failure (invalid Tavily key → 401) | 200, response discloses the search failed and labels advice as general, not retrieved evidence |

Limits: search results are a small sample of the market, not a complete or guaranteed picture.
