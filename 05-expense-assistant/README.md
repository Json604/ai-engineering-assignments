# Assignment 05 — AI Smart Expense Assistant

Express + LangChain agent with four independent read-only tools (plus the bonus `add_expense` tool). All arithmetic is plain JavaScript; Gemini only chooses tools and words the answer.

## Setup
```bash
cd 05-expense-assistant
npm install
cp .env.example .env     # add your own GEMINI_API_KEY
npm start                # http://localhost:3005
node test-functions.js   # checks the calculations against the reference table (no AI)
```

## Endpoint
`POST /expenses/chat`
```json
{ "prompt": "Where am I spending the most money and how much budget is left?", "authorizeChanges": false }
```
`200 { "response": "..." }`, `400` for a blank prompt or non-boolean `authorizeChanges`, `502` generic error otherwise.

## Tools (Zod schemas)
| Tool | Input | Output |
| --- | --- | --- |
| `get_total_expenses` | `{}` | total spent |
| `get_category_expenses` | `{ category }` | category total, or `found:false` + known categories |
| `get_expense_breakdown` | `{}` | amounts grouped by category + highest category |
| `get_budget_status` | `{ proposedAmount? }` | budget, spent, remaining; optional exact "what if" arithmetic done in code |
| `add_expense` (bonus) | `{ category, amount }` | adds to the in-memory list |

Each tool execution is logged (`[tool] name input -> output`), and a `[trace]` line lists the tools used per request (`logs/server.log`). Raw agent history is never returned.

## Bonus: add_expense
- Amount must be a positive, finite number.
- **Explicit authorization is enforced in code:** the tool only writes when the request body has `"authorizeChanges": true` (request-scoped via `AsyncLocalStorage`); a prompt alone cannot change data.
- Data lives in memory only and **resets when the server restarts**.

## Tests
`node test-functions.js` → `logs/test-functions.log` (reference totals, unknown category, over-budget case, rejected writes). `./test-requests.sh` → `test-output.txt`, `screenshots/`, `logs/server.log`.

| Prompt | Result |
| --- | --- |
| How much have I spent? | INR 13,500 |
| Food? | INR 2,200 |
| Highest category? | Shopping (INR 5,500) |
| Budget remaining? | INR 6,500 |
| Another INR 8,000? | Exceeds budget by INR 1,500 |
| Reduce expenses? | Suggestions based on the breakdown |
| Rent? | No recorded category; lists known ones |
| Combined (highest + remaining) | Multiple tools called |
| Empty prompt | 400 |
| Add expense without authorization | Refused, nothing changed |
| Add expense with `authorizeChanges:true` | Added; total becomes INR 14,000 |
| Negative amount | Rejected |
