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
- **Database (Week 2–3): MongoDB Atlas.** The Week 2–3 apps (W2-01, W2-02, W2-03, W3-03) run against a **hosted MongoDB Atlas free (M0) cluster**. Each app reads its connection string from the **`MONGO_URI`** environment variable in its own local `.env` (copy `.env.example`, which holds only a placeholder). The real Atlas string (`mongodb+srv://<db_user>:<db_password>@<cluster-host>.mongodb.net/<db-name>?retryWrites=true&w=majority`) lives only in the local, git-ignored `.env` and is never committed. Database names used: `study-pilot-ai`, `interview-workspace`, `submission-review`, `tutor-history`. W3-01 (in-memory tutor) and W3-02 (chat UI) do not use a database. A local MongoDB also still works by pointing `MONGO_URI` at `mongodb://127.0.0.1:27017/<db-name>`; no code change is needed.
- **Atlas re-run evidence:** `docs/atlas-run/` has the acceptance-test output (all PASS), seed logs, server logs and a persistence check for each Week 2–3 app run against Atlas (the connection password is masked in the logs). The persistence check reads the collection counts from Atlas, restarts the server and reads them again (unchanged); W3-03 additionally proves the stored history is used after a restart. The earlier evidence under each app's `docs/` was recorded against a local MongoDB (`127.0.0.1:27018`) before the move to Atlas.
- **Secrets:** `.env` files are git-ignored; only `.env.example` placeholders are committed.
- **How to run against Atlas yourself:** create a free Atlas cluster, add a database user and a network access entry, copy the driver connection string, put it in `MONGO_URI` in the app's `.env`, then run the app as described in its README.
