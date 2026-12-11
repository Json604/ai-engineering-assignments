# AI Engineering — Assignments (Scaler School of Technology, 2028-A)

One repository for all AI Engineering course assignments. Each assignment is in its own folder with its own README, `.env.example`, tests and screenshots. Never commit real API keys.

| # | Assignment | Folder |
| --- | --- | --- |
| W1-01 | AI Customer Support Assistant | [01-customer-support](01-customer-support) |
| W1-02 | AI Interview Feedback System | [02-interview-feedback](02-interview-feedback) |
| W1-03 | AI Career Research Assistant | [03-career-research](03-career-research) |
| W1-04 | AI University Helpdesk Agent | [04-university-helpdesk](04-university-helpdesk) |
| W1-05 | AI Smart Expense Assistant | [05-expense-assistant](05-expense-assistant) |
| W1-06 | AI Shopping Advisor and Market Comparison Agent | [06-shopping-advisor](06-shopping-advisor) |
| W2-01 | Personalized AI Study Plan Generator (StudyPilot extension) | [study-pilot-ai](study-pilot-ai/docs/week2-01/README.md) |
| W2-02 | AI Interview Preparation Workspace (MERN) | [w2-02-interview-workspace](w2-02-interview-workspace/README.md) |
| W2-03 | AI Project Submission Review Dashboard (MERN) | [w2-03-submission-review](w2-03-submission-review/README.md) |
| W3-01 | Memory-Enabled Coding Tutor | [w3-01-memory-tutor](w3-01-memory-tutor/README.md) |
| W3-02 | Multi-Conversation AI Chat UI | [w3-02-multi-chat-ui](w3-02-multi-chat-ui/README.md) |
| W3-03 | Persistent AI Conversation History (MongoDB) | [w3-03-persistent-history](w3-03-persistent-history/README.md) |

## Notes for reviewers
- **Evidence:** Week 1 folders have response screenshots (`screenshots/`), the saved terminal output (`test-output.txt`) and the test requests (`test-requests.sh`). Week 2 and Week 3 folders keep sanitized request/response output, seed logs and server logs under `docs/` (the course checklist accepts "screenshots or sanitized request/response evidence"); W3-02 also has a browser print (`docs/ui-chat-A-after-switching-back.pdf`).
- **Database (Week 2–3):** the apps read `MONGO_URI` from `.env` (see each `.env.example`). They were tested against a **local MongoDB with synthetic data** (`mongodb://127.0.0.1:27018/...`), as the course asks for a local, single-user classroom app. To use MongoDB Atlas instead, put your Atlas connection string in `MONGO_URI`; no code change is needed.
- **Secrets:** `.env` files are git-ignored; only `.env.example` placeholders are committed.
