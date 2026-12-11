#!/bin/sh
URL=${URL:-http://127.0.0.1:3006/shopping/chat}
ask() { echo "### $1"; echo "Request: {\"prompt\":\"$2\"}"; curl -s --noproxy '*' -m 100 -w "\nHTTP %{http_code}\n" -X POST "$URL" -H 'Content-Type: application/json' -d "{\"prompt\":\"$2\"}"; echo; }
ask "1. Price of MacBook Air" "What is the price of MacBook Air?"
ask "2. Laptops <= 60000" "Show laptops under or equal to INR 60000."
ask "3. Is Dell Inspiron available" "Is Dell Inspiron available?"
ask "4. Recommend available 16GB laptop" "Recommend an available 16GB laptop within INR 60000."
ask "5. Compare ASUS Vivobook with online prices" "Compare ASUS Vivobook with online prices."
ask "6. Laptop and accessories within 60000" "I need a laptop and accessories (a mouse and a keyboard) within INR 60000 in total. What do you suggest?"
ask "7. General knowledge" "What is an operating system?"
ask "8. Bonus: bundle total" "How much would an ASUS Vivobook plus a Logitech Mouse plus a Mechanical Keyboard cost together, and does it fit INR 60000?"
ask "9. Empty prompt (expect 400)" "   "
