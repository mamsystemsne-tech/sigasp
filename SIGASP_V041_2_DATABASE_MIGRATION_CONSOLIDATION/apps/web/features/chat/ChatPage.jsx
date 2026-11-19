"use client";

import { Send } from "@mui/icons-material";
import { Alert } from "@mui/material";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";

export function ChatPage() {
  const [contacts, setContacts] = useState(null); const [active, setActive] = useState(null); const [messages, setMessages] = useState(null); const [text, setText] = useState(""); const [error, setError] = useState("");
  useEffect(() => { apiClient.contacts().then(result => { setContacts(result.items); setActive(result.items[0] || null); }).catch(reason => setError(reason.message)); }, []);
  useEffect(() => { if (active) apiClient.chat(active.id).then(result => setMessages(result.items)).catch(reason => setError(reason.message)); }, [active]);
  const send = async event => { event.preventDefault(); if (!text.trim() || !active) return; try { const created = await apiClient.sendChat(active.id, { body: text }); setMessages(current => [...(current || []), created]); setText(""); } catch (reason) { setError(reason.message); } };
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!contacts) return <p role="status">Loading contacts…</p>;
  if (!contacts.length) return <p className="text-sm text-slate-500">No contacts are available for chat.</p>;
  return <div className="grid gap-5 lg:grid-cols-[260px_1fr]"><aside className="gull-card p-3"><h2 className="px-3 py-2 font-semibold">Contacts</h2>{contacts.map(contact => <button key={contact.id} aria-pressed={active?.id === contact.id} onClick={() => setActive(contact)} className={`flex w-full items-center gap-3 rounded-lg p-3 text-left ${active?.id === contact.id ? "bg-purple-50" : ""}`}><span className="grid size-9 place-items-center rounded-full bg-purple-100 font-semibold text-[#663399]">{contact.name[0]}</span>{contact.name}</button>)}</aside><section className="gull-card flex min-h-[520px] flex-col"><header className="border-b p-4 font-semibold">{active?.name}</header><div className="flex-1 space-y-3 p-5" aria-live="polite">{!messages ? "Loading conversation…" : messages.length ? messages.map(message => <div key={message.id} className="max-w-xl rounded-xl bg-slate-100 px-4 py-3 text-sm">{message.body}</div>) : <p className="text-sm text-slate-500">No messages yet.</p>}</div><form onSubmit={send} className="flex gap-2 border-t p-3"><input aria-label="Chat message" value={text} onChange={event => setText(event.target.value)} className="flex-1 rounded-lg border px-3 py-2" placeholder="Write a message…"/><button aria-label="Send message" className="grid size-10 place-items-center rounded-lg bg-[#663399] text-white"><Send fontSize="small" /></button></form></section></div>;
}
