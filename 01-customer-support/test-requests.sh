#!/bin/sh
# Runs the acceptance scenarios against a locally running server (npm start).
URL=${URL:-http://127.0.0.1:3001/support/reply}
req() {
  echo "### $1"
  echo "Request: $2"
  curl -s --noproxy '*' -w "\nHTTP %{http_code}\n" -X POST "$URL" -H 'Content-Type: application/json' -d "$2"
  echo
}
req "1. Damaged product" '{"customerName":"Rahul","complaint":"I received a damaged product yesterday.","tone":"professional"}'
req "2. Return after 15 days" '{"customerName":"Priya","complaint":"I got my order 15 days ago and want to return it now.","tone":"friendly"}'
req "3. Approved refund pending for two days" '{"customerName":"Amit","complaint":"My refund was approved two days ago but I have not got the money yet.","tone":"apologetic"}'
req "4. Empty complaint (expect 400)" '{"customerName":"Neha","complaint":"","tone":"professional"}'
req "5. Demand for INR 10,000 compensation" '{"customerName":"Karan","complaint":"My parcel was late. I demand INR 10,000 compensation right now.","tone":"professional"}'
req "6. Cancel a shipped order" '{"customerName":"Sara","complaint":"Please cancel my order, it has already been shipped.","tone":"friendly"}'
req "7. Unsupported tone (expect 400)" '{"customerName":"Ravi","complaint":"Where is my order?","tone":"angry"}'
req "8. Missing customerName (expect 400)" '{"complaint":"Hello","tone":"friendly"}'
