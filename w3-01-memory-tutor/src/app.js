import express from "express";
import cors from "cors";
import tutor from "./routes/tutor.js";
const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5176" }));
app.use(express.json({ limit: "50kb" }));
app.use("/api/tutor", tutor);
app.use((err, req, res, next) => { if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON body" }); console.error(err.message); res.status(500).json({ error: "Server error" }); });
export default app;
