#!/bin/sh
# Server on :3003 (real Tavily key). A second copy on :3103 is started with an INVALID Tavily key to simulate search failure.
URL=${URL:-http://127.0.0.1:3003/career/analyze}
BAD=${BAD:-http://127.0.0.1:3103/career/analyze}
req() { # title url body
  echo "### $1"; echo "Request: $3"
  curl -s --noproxy '*' -m 100 -w "\nHTTP %{http_code}\n" -X POST "$2" -H 'Content-Type: application/json' -d "$3"; echo
}
req "1. Backend developer, India, fresher" $URL '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}'
req "2. Frontend role, React skills" $URL '{"targetRole":"Frontend Developer","currentSkills":["HTML","CSS","JavaScript","React"],"experienceLevel":"Fresher","location":"Bengaluru, India"}'
req "3. Empty skills (beginner) + bonus weeksAvailable=2" $URL '{"targetRole":"Full Stack Developer","currentSkills":[],"experienceLevel":"Beginner","location":"India","weeksAvailable":2}'
req "4. Different location" $URL '{"targetRole":"Backend Developer","currentSkills":["Java","Spring Boot"],"experienceLevel":"1 year","location":"Germany"}'
req "5. Missing targetRole (expect 400)" $URL '{"currentSkills":["JavaScript"],"experienceLevel":"Fresher","location":"India"}'
req "6. currentSkills not an array of strings (expect 400)" $URL '{"targetRole":"Backend Developer","currentSkills":"JavaScript","experienceLevel":"Fresher","location":"India"}'
req "7. Search failure (invalid Tavily key)" $BAD '{"targetRole":"Backend Developer","currentSkills":["Node.js"],"experienceLevel":"Fresher","location":"India"}'
