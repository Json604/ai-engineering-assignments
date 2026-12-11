import React, { useState } from "react";
import { sendChat, clearServerChat } from "./api.js";

// UI state only: chats live in React state. Refreshing the page loses them (nothing is persisted here).
// A chat record: { id, title, messages: [{ role: "user" | "assistant", content }], error: string }
const newChat = () => ({ id: crypto.randomUUID(), title: "New chat", messages: [], error: "" });

export default function App() {
  // Lazy initializer: ONE UUID is created for the first chat, not one per render or per request.
  const [chats, setChats] = useState(() => { const c = newChat(); return { [c.id]: c }; });
  const [order, setOrder] = useState(() => Object.keys(chats));
  const [activeId, setActiveId] = useState(() => Object.keys(chats)[0]);
  const [prompt, setPrompt] = useState("");
  const [pendingId, setPendingId] = useState(null); // id of the chat with a request in flight

  const active = chats[activeId];
  const pending = pendingId !== null;

  function handleNewChat() {
    if (pending) return;
    const c = newChat(); // created in the event handler, once per click
    setChats((cs) => ({ ...cs, [c.id]: c })); setOrder((o) => [c.id, ...o]); setActiveId(c.id); setPrompt("");
  }
  function select(id) { if (pending || id === activeId) return; setActiveId(id); setPrompt(""); }

  async function send(e) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || pending) return;                  // empty input / double submit guard
    const originId = activeId;                     // capture the originating ID BEFORE awaiting
    setPrompt(""); setPendingId(originId);
    setChats((cs) => {
      const c = cs[originId];
      return { ...cs, [originId]: { ...c, title: c.messages.length === 0 ? text.slice(0, 32) : c.title, messages: [...c.messages, { role: "user", content: text }], error: "" } };
    });
    try {
      const data = await sendChat(originId, text);
      setChats((cs) => ({ ...cs, [originId]: { ...cs[originId], messages: [...cs[originId].messages, { role: "assistant", content: data.response }] } }));
    } catch (err) {
      // A failure is shown as an error, never as an assistant message.
      setChats((cs) => ({ ...cs, [originId]: { ...cs[originId], error: err.message, failedPrompt: text } }));
    } finally { setPendingId(null); }
  }

  async function deleteChat(id, alsoServer) {
    if (pending) return;
    if (alsoServer) { try { await clearServerChat(id); } catch { /* server history may already be gone */ } }
    const rest = order.filter((x) => x !== id);
    setChats((cs) => { const { [id]: _, ...others } = cs; return others; });
    if (rest.length === 0) { const c = newChat(); setChats({ [c.id]: c }); setOrder([c.id]); setActiveId(c.id); return; }
    setOrder(rest); if (id === activeId) setActiveId(rest[0]);
  }

  return (
    <div className="layout">
      <aside>
        <button className="primary" disabled={pending} onClick={handleNewChat}>+ New Chat</button>
        <ul aria-label="Chats">
          {order.map((id) => (
            <li key={id}>
              <button className={id === activeId ? "chat active" : "chat"} disabled={pending && id !== activeId} onClick={() => select(id)} title={id}>
                {chats[id].title}
              </button>
            </li>
          ))}
        </ul>
        <p className="note">Chats exist only while this page is open. Refreshing removes them (no persistence).</p>
      </aside>
      <main>
        <header>
          <strong>{active.title}</strong> <small>id: <code data-testid="active-id">{active.id}</code></small>
          <span className="spacer" />
          <button disabled={pending} onClick={() => deleteChat(active.id, false)}>Delete (local only)</button>
          <button disabled={pending} onClick={() => deleteChat(active.id, true)}>Delete + clear server history</button>
        </header>
        <div className="transcript" aria-live="polite">
          {active.messages.length === 0 && <p className="empty">This chat is empty. Ask something!</p>}
          {active.messages.map((m, i) => <div key={i} className={`msg ${m.role}`}><b>{m.role === "user" ? "You" : "Tutor"}:</b> <span>{m.content}</span></div>)}
          {pendingId === active.id && <div className="msg assistant" role="status">Tutor is thinking…</div>}
          {active.error && <div role="alert" className="error">Request failed: {active.error}. No answer was received.</div>}
        </div>
        <form onSubmit={send}>
          <input aria-label="Message" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ask your tutor…" disabled={pending} />
          <button disabled={pending || !prompt.trim()}>{pending ? "Sending…" : "Send"}</button>
        </form>
      </main>
    </div>
  );
}
