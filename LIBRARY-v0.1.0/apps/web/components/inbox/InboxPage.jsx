"use client";

import { useEffect, useMemo, useState } from "react";
import { Inbox, Mail, PenLine, Reply, Send, Users } from "lucide-react";

const PAGE_SIZE = 30;
const folders = [
  { id: "inbox", label: "Réception", Icon: Inbox },
  { id: "sent", label: "Envoyés", Icon: Send },
];

async function readApiResponse(response) {
  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    throw new Error("Le serveur a renvoyé une réponse illisible.");
  }
  if (!response.ok) throw new Error(data.error ?? "L’opération n’a pas pu aboutir.");
  return data;
}

function formatMessageDate(value) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function InboxPage() {
  const [folder, setFolder] = useState("inbox");
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [draft, setDraft] = useState({ recipientId: "", subject: "", body: "" });
  const [composing, setComposing] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/chat/contacts?limit=50&offset=0", { cache: "no-store", signal: controller.signal })
      .then(readApiResponse)
      .then((result) => setContacts(result.items))
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingContacts(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingMessages(true);
    setSelected(null);
    setComposing(false);
    setOffset(0);
    setError("");
    const query = new URLSearchParams({ folder, limit: String(PAGE_SIZE), offset: "0" });
    fetch(`/api/messages?${query}`, { cache: "no-store", signal: controller.signal })
      .then(readApiResponse)
      .then((result) => {
        setItems(result.items);
        setHasMore(result.hasMore);
        setOffset(result.items.length);
        if (folder === "inbox") setUnreadCount(result.unreadCount);
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMessages(false);
      });
    return () => controller.abort();
  }, [folder]);

  const selectedOtherParty = useMemo(() => {
    if (!selected) return null;
    return folder === "inbox" ? selected.sender : selected.recipient;
  }, [folder, selected]);

  function changeFolder(nextFolder) {
    if (folder !== nextFolder) setFolder(nextFolder);
    setSelected(null);
    setComposing(false);
  }

  function startCompose() {
    setSelected(null);
    setDraft({ recipientId: "", subject: "", body: "" });
    setComposing(true);
    setError("");
  }

  function startReply() {
    if (!selected) return;
    const subject = selected.subject.toLowerCase().startsWith("re:") ? selected.subject : `Re: ${selected.subject}`;
    setDraft({ recipientId: selected.sender.id, subject, body: "" });
    setSelected(null);
    setComposing(true);
    setError("");
  }

  async function openMessage(message) {
    setSelected(message);
    setComposing(false);
    setLoadingDetail(true);
    setError("");
    try {
      let detail = await readApiResponse(await fetch(`/api/messages/${encodeURIComponent(message.id)}`, { cache: "no-store" }));
      if (folder === "inbox" && !detail.readAt) {
        detail = await readApiResponse(await fetch(`/api/messages/${encodeURIComponent(message.id)}/read`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
        }));
        setUnreadCount((count) => Math.max(0, count - 1));
      }
      setSelected(detail);
      setItems((current) => current.map((item) => item.id === detail.id ? detail : item));
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function loadOlderMessages() {
    if (loadingOlder) return;
    setLoadingOlder(true);
    setError("");
    try {
      const query = new URLSearchParams({ folder, limit: String(PAGE_SIZE), offset: String(offset) });
      const result = await readApiResponse(await fetch(`/api/messages?${query}`, { cache: "no-store" }));
      setItems((current) => [...current, ...result.items]);
      setOffset((current) => current + result.items.length);
      setHasMore(result.hasMore);
      if (folder === "inbox") setUnreadCount(result.unreadCount);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const message = await readApiResponse(await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      }));
      setFolder("sent");
      setItems([message]);
      setSelected(message);
      setComposing(false);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-medium text-slate-400">Applications / Boîte de réception</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Boîte de réception</h1>
      </header>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

      <div className="grid min-w-0 gap-4 xl:grid-cols-[180px_minmax(250px,340px)_minmax(0,1fr)]">
        <aside className="h-fit rounded-md border border-slate-200 bg-white p-3 shadow-[0_2px_8px_rgba(0,0,0,0.035)]" aria-label="Dossiers de courrier">
          <button type="button" onClick={startCompose} className="mb-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-violet-700 px-3 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
            <PenLine size={16} aria-hidden="true" /> Nouveau message
          </button>
          <h2 className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Dossiers</h2>
          <nav aria-label="Dossiers" className="space-y-1">
            {folders.map(({ id, label, Icon }) => (
              <button key={id} type="button" aria-current={folder === id ? "page" : undefined} onClick={() => changeFolder(id)} className={`flex min-h-10 w-full items-center gap-2 rounded-md px-3 text-left text-sm ${folder === id ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-600 hover:bg-slate-50"}`}>
                <Icon size={17} aria-hidden="true" />
                <span className="flex-1">{label}</span>
                {id === "inbox" && unreadCount > 0 && <span className="rounded-full bg-violet-700 px-2 py-0.5 text-xs text-white">{unreadCount}</span>}
              </button>
            ))}
          </nav>
        </aside>

        <section className="min-h-[360px] min-w-0 overflow-hidden rounded-md border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]" aria-label={folder === "inbox" ? "Messages reçus" : "Messages envoyés"}>
          <h2 className="flex min-h-12 items-center justify-between border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
            <span>{folder === "inbox" ? "Réception" : "Envoyés"}</span>
            <span className="text-xs font-normal text-slate-500">{items.length}</span>
          </h2>
          {loadingMessages ? <p role="status" className="p-4 text-sm text-slate-500">Chargement des messages…</p> : items.length === 0 ? (
            <p className="p-5 text-sm leading-6 text-slate-500">{folder === "inbox" ? "Aucun message reçu." : "Aucun message envoyé."}</p>
          ) : (
            <ul aria-label="Messages" className="max-h-[min(65vh,680px)] overflow-y-auto">
              {items.map((message) => {
                const party = folder === "inbox" ? message.sender : message.recipient;
                const active = !composing && selected?.id === message.id;
                return (
                  <li key={message.id}>
                    <button type="button" aria-pressed={active} onClick={() => openMessage(message)} className={`w-full border-b border-slate-100 px-4 py-4 text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-700 ${active ? "bg-violet-50" : "hover:bg-slate-50"}`}>
                      <span className="flex min-w-0 items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          {folder === "inbox" && !message.readAt && <span aria-label="Non lu" className="size-2 shrink-0 rounded-full bg-violet-600" />}
                          <strong className={`truncate text-sm ${folder === "inbox" && !message.readAt ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>{party.name}</strong>
                        </span>
                        <time dateTime={message.createdAt} className="shrink-0 text-[11px] text-slate-500">{formatMessageDate(message.createdAt)}</time>
                      </span>
                      <span className="mt-1 block truncate text-sm font-medium text-slate-800">{message.subject}</span>
                      <span className="mt-1 block truncate text-xs text-slate-500">{message.body}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {hasMore && <div className="border-t border-slate-100 p-3 text-center"><button type="button" disabled={loadingOlder} onClick={loadOlderMessages} className="min-h-10 rounded-md px-3 text-sm font-medium text-violet-800 hover:bg-violet-50 disabled:opacity-60">{loadingOlder ? "Chargement…" : "Charger les messages précédents"}</button></div>}
        </section>

        <section className="min-h-[360px] min-w-0 overflow-hidden rounded-md border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]" aria-label={composing ? "Rédiger un message" : "Détail du message"}>
          {composing ? (
            <form onSubmit={sendMessage}>
              <header className="flex min-h-12 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <h2 className="font-semibold text-slate-800">Nouveau message</h2>
                <button type="button" onClick={() => setComposing(false)} className="min-h-9 rounded px-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Annuler</button>
              </header>
              <div className="grid gap-4 p-4 sm:p-5">
                <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                  Destinataire
                  <select required value={draft.recipientId} onChange={(event) => setDraft((current) => ({ ...current, recipientId: event.target.value }))} disabled={loadingContacts || contacts.length === 0} className="min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
                    <option value="" disabled>{loadingContacts ? "Chargement des membres…" : contacts.length ? "Sélectionner un membre" : "Aucun autre membre actif"}</option>
                    {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                  Objet
                  <input required maxLength={255} value={draft.subject} onChange={(event) => setDraft((current) => ({ ...current, subject: event.target.value }))} className="min-h-11 w-full rounded-md border border-slate-300 px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
                </label>
                <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                  Message
                  <textarea required maxLength={20_000} rows={10} value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} className="min-h-40 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm leading-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
                </label>
              </div>
              <footer className="flex items-center justify-end border-t border-slate-100 p-4">
                <button type="submit" disabled={sending || loadingContacts || contacts.length === 0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60">
                  <Send size={15} aria-hidden="true" /> {sending ? "Envoi…" : "Envoyer"}
                </button>
              </footer>
            </form>
          ) : loadingDetail ? <p role="status" className="p-5 text-sm text-slate-500">Chargement du message…</p> : selected ? (
            <article>
              <header className="border-b border-slate-200 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold text-slate-800">{selected.subject}</h2>
                    <p className="mt-2 flex flex-wrap items-center gap-x-1 text-sm text-slate-600">
                      <Users size={14} aria-hidden="true" />
                      {folder === "inbox" ? "De" : "À"} <strong className="font-medium text-slate-800">{selectedOtherParty?.name ?? "Membre"}</strong>
                    </p>
                  </div>
                  {folder === "inbox" && <button type="button" onClick={startReply} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"><Reply size={15} aria-hidden="true" /> Répondre</button>}
                </div>
                <time dateTime={selected.createdAt} className="mt-2 block text-xs text-slate-500">{formatMessageDate(selected.createdAt)}</time>
              </header>
              <div className="whitespace-pre-wrap break-words px-4 py-5 text-sm leading-7 text-slate-700 sm:px-5">{selected.body}</div>
            </article>
          ) : (
            <div className="grid min-h-[360px] place-items-center p-8 text-center">
              <div>
                <Mail size={30} aria-hidden="true" className="mx-auto text-slate-300" />
                <p className="mt-3 text-sm leading-6 text-slate-500">{loadingMessages ? "Chargement des messages…" : "Sélectionnez un message pour le lire."}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
