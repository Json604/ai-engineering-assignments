import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Dev proxy to the Map-backed tutor API from Assignment W3-01 (default http://localhost:8004).
export default defineConfig({ plugins: [react()], server: { port: 5176, strictPort: true, proxy: { "/api": process.env.VITE_API_TARGET || "http://localhost:8004" } } });
