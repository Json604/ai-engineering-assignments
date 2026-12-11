#!/bin/sh
URL=${URL:-http://127.0.0.1:3005/expenses/chat}
ask() { echo "### $1"; echo "Request: $2"; curl -s --noproxy '*' -m 90 -w "\nHTTP %{http_code}\n" -X POST "$URL" -H 'Content-Type: application/json' -d "$2"; echo; }
ask "1. Total spent" '{"prompt":"How much have I spent?"}'
ask "2. Food" '{"prompt":"How much did I spend on food?"}'
ask "3. Highest category" '{"prompt":"Which category is highest?"}'
ask "4. Budget remaining" '{"prompt":"How much budget remains?"}'
ask "5. Extra INR 8,000" '{"prompt":"Can I spend another INR 8,000?"}'
ask "6. Reduce expenses" '{"prompt":"How can I reduce expenses?"}'
ask "7. Unknown category (rent)" '{"prompt":"How much did I spend on rent?"}'
ask "8. Combined question" '{"prompt":"Where am I spending the most money and how much budget is left?"}'
ask "9. Empty prompt (expect 400)" '{"prompt":""}'
ask "10. Bonus: add expense WITHOUT authorization" '{"prompt":"Add an expense of 500 for food."}'
ask "11. Bonus: add expense WITH authorizeChanges=true" '{"prompt":"Add an expense of 500 for food.","authorizeChanges":true}'
ask "12. Bonus: total after the authorized add" '{"prompt":"How much have I spent in total and on food?"}'
ask "13. Bonus: negative amount, authorized" '{"prompt":"Add an expense of -300 for travel.","authorizeChanges":true}'
