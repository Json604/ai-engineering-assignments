// Run AFTER restarting the server: stored history (MongoDB) must still inform the answer.
import "dotenv/config";
import mongoose from "mongoose";
import Message from "../models/Message.js";
const r = await fetch("http://127.0.0.1:8005/api/tutor/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId: "w3p-A", prompt: "Print hello in my preferred language, one line only." }) });
const body = await r.json();
await mongoose.connect(process.env.MONGO_URI);
const n = await Message.countDocuments({ conversationId: "w3p-A" });
const ok = r.status === 200 && /javascript|console\.log/i.test(body.response) && n === 6;
console.log(`${ok ? "PASS" : "FAIL"}  after server restart, the same ID uses stored history and now has ${n} messages  -> ${body.response.replace(/\s+/g, " ").slice(0, 110)}`);
const g = await (await fetch("http://127.0.0.1:8005/api/conversations/w3p-A/messages")).json();
console.log(`${g.messages.length === 6 ? "PASS" : "FAIL"}  GET messages after restart returns ${g.messages.length} ordered messages`);
await mongoose.disconnect();
