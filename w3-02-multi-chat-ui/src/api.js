const base = import.meta.env.VITE_API_URL || "/api/tutor";
async function parse(res) { const d = res.status === 204 ? {} : await res.json().catch(() => ({})); if (!res.ok) throw new Error(d.error || `Request failed (${res.status})`); return d; }
export const sendChat = (conversationId, prompt) => fetch(`${base}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, prompt }) }).then(parse);
export const clearServerChat = (conversationId) => fetch(`${base}/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" }).then(parse);
