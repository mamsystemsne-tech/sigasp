"use client";

import { Alert } from "@mui/material";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";

export function InboxPage() {
  const [items, setItems] = useState(null); const [selected, setSelected] = useState(null); const [error, setError] = useState("");
  useEffect(() => { apiClient.messages().then(result => { setItems(result.items); setSelected(result.items[0] || null); }).catch(reason => setError(reason.message)); }, []);
  const select = async message => { setSelected(message); if (!message.read_at) { try { setSelected(await apiClient.readMessage(message.id)); } catch (reason) { setError(reason.message); } } };
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!items) return <p role="status">Loading messages…</p>;
  if (!items.length) return <p className="text-sm text-slate-500">No messages.</p>;
  return <div className="grid gap-6 lg:grid-cols-[320px_1fr]"><aside className="gull-card overflow-hidden"><div className="border-b p-4 font-semibold">Messages</div><div role="list" aria-label="Messages">{items.map(message => <button key={message.id} aria-pressed={selected?.id === message.id} onClick={() => select(message)} className={`w-full border-b p-4 text-left ${selected?.id === message.id ? "bg-purple-50" : ""}`}><div className="font-semibold">{message.subject}</div><div className="mt-1 text-xs text-slate-500">{new Date(message.created_at).toLocaleString()}</div></button>)}</div></aside><article className="gull-card p-6" aria-live="polite"><h2 className="text-xl font-semibold">{selected?.subject}</h2><p className="py-6 text-sm leading-7 text-slate-600">{selected?.body}</p></article></div>;
}
