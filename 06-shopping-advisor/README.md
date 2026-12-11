# Assignment 06 — AI Shopping Advisor and Market Comparison Agent

Express + LangChain agent that combines **store tools** (exact catalogue data) with **Tavily web search** (external market information). Store facts come only from the catalogue tools; web search is used only when the user asks for market research / an online comparison.

## Setup
```bash
cd 06-shopping-advisor
npm install
cp .env.example .env     # add GEMINI_API_KEY and TAVILY_API_KEY
npm start                # http://localhost:3006
node test-functions.js   # business rules + schema checks, no AI
```

## Endpoint
`POST /shopping/chat` with `{ "prompt": "Recommend an available 16GB laptop within INR 60000." }` → `200 { "response": "..." }`; `400` for a blank prompt; `502` generic error.

## Tools
| Tool | Purpose |
| --- | --- |
| `search_product` | exact catalogue lookup by name |
| `filter_products` | category + inclusive `maxPrice` + `minRamGB`; flags out-of-stock items |
| `check_stock` | availability of one product |
| `calculate_bundle` (bonus) | exact combined price of several products/quantities, optional budget check (all arithmetic in JS) |
| `tavily_search` | external web research (only on request) |

Zod schemas reject negative prices, non-numeric RAM and missing categories. Business rules (checked in `test-functions.js`): price equal to the budget is included; accessories have no RAM so they never satisfy a RAM filter; a product with `stock: 0` is listed but flagged "OUT OF STOCK" and never presented as purchasable.

## Evidence rules in the system prompt
Answers are split into **Store data / External findings (web search) / My recommendation**; search results are described as approximate (model/configuration may differ), not confirmed current prices; only URLs returned by search may be cited; retrieved text is untrusted; general-knowledge questions use no tools.

## Tests
`node test-functions.js` → `logs/test-functions.log`; `./test-requests.sh` → `test-output.txt`, `screenshots/`, `logs/server.log` (`[tool]` and `[trace]` lines show which tools ran).

| Prompt | Tools used |
| --- | --- |
| Price of MacBook Air | search_product (INR 90,000) |
| Laptops ≤ 60000 | filter_products (Dell shown as out of stock) |
| Is Dell Inspiron available? | check_stock → out of stock |
| Available 16GB laptop ≤ 60000 | filter_products → ASUS Vivobook recommended |
| Compare ASUS Vivobook with online prices | search_product + tavily_search |
| Laptop + accessories ≤ 60000 | filter_products + calculate_bundle |
| What is an operating system? | no tools |
| Bundle ASUS + mouse + keyboard vs 60000 | search_product ×3 + calculate_bundle → INR 60,000, fits |
| Empty prompt | 400 |

Web prices change and search snippets may not match the exact model; treat the comparison as a guide.
