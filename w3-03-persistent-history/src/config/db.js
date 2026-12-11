import mongoose from "mongoose";
// The server keeps running even if MongoDB is down: every database call then fails fast and the API answers a controlled 500.
export async function connectDB() {
  if (!process.env.MONGO_URI) throw new Error("Missing MONGO_URI in .env");
  mongoose.set("bufferTimeoutMS", 2500);
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 2500 });
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB NOT available at startup:", err.message);
  }
}
