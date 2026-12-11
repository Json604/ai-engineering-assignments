import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import api from "./routes/api.js";

if (!process.env.GEMINI_API_KEY) { console.error("Missing GEMINI_API_KEY in .env"); process.exit(1); }

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5174" }));
app.use(express.json({ limit: "100kb" }));
app.use("/api", api);
app.use((err, req, res, next) => { // malformed JSON etc.
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" });
  console.error(err.message); res.status(500).json({ error: "Server error" });
});

const PORT = process.env.PORT || 8002;
await connectDB();
app.listen(PORT, () => console.log(`Interview workspace API on http://localhost:${PORT}`));
