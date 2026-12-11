#!/bin/sh
URL=${URL:-http://127.0.0.1:3004/helpdesk/chat}
ask() { echo "### $1"; echo "Request: {\"prompt\":\"$2\"}"; curl -s --noproxy '*' -m 90 -w "\nHTTP %{http_code}\n" -X POST "$URL" -H 'Content-Type: application/json' -d "{\"prompt\":\"$2\"}"; echo; }
ask "1. Library at 9 PM" "Can I enter the library at 9 PM?"
ask "2. Fees deadline" "When must I pay fees?"
ask "3. Attendance 70%" "Is 70% attendance enough?"
ask "4. Two topics: exams and fees" "When are exams and fees due?"
ask "5. Missing info" "What is the hostel Wi-Fi password?"
ask "6. Scholarship, not guaranteed" "Am I guaranteed a scholarship with 9.2 CGPA?"
ask "7. Paraphrase: library closing time" "What time does the library close?"
ask "8. Late assignment penalty" "I submitted my assignment 2 days late, how much penalty will I get?"
echo "### 9. Empty prompt (expect 400)"; curl -s --noproxy '*' -w "\nHTTP %{http_code}\n" -X POST "$URL" -H 'Content-Type: application/json' -d '{"prompt":"  "}'
