"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MessageCircle, Search, Send, Users } from "lucide-react";

const PAGE_SIZE = 50;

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

function initials(name) {
  return name.trim().slice(0, 1).toLocaleUpperCase("fr-FR") || "?";
}

function messageTime(value) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function ChatPage() {
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [messages, setMessages] = useState([]);
  const [messageOffset, setMessageOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesContainerRef = useRef(null);
  const preservedScrollRef = useRef(null);

  useLayoutEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const previousPosition = preservedScrollRef.current;
    if (previousPosition) {
      container.scrollTop = previousPosition.scrollTop + container.scrollHeight - previousPosition.scrollHeight;
      preservedScrollRef.current = null;
      return;
    }

    container.scrollTop = container.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingContacts(true);
    fetch("/api/chat/contacts", { cache: "no-store", signal: controller.signal })
      .then(readApiResponse)
      .then((result) => {
        setContacts(result.items);
        setActiveContact((current) => current ?? result.items[0] ?? null);
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingContacts(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    setMessages([]);
    setMessageOffset(0);
    setHasMore(false);
    if (!activeContact) {
      setLoadingMessages(false);
      return undefined;
    }

    const controller = new AbortController();
    setLoadingMessages(true);
    setError("");
    const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: "0" });
    fetch(`/api/chat/conversations/${encodeURIComponent(activeContact.id)}/messages?${query}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(readApiResponse)
      .then((result) => {
        setMessages(result.items);
        setMessageOffset(result.items.length);
        setHasMore(result.hasMore);
      })
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingMessages(false);
      });
    return () => controller.abort();
  }, [activeContact]);

  async function searchContacts(event) {
    event.preventDefault();
    setSubmittedSearch(search.trim());
    setLoadingContacts(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: "50", offset: "0" });
      if (search.trim()) query.set("search", search.trim());
      const result = await readApiResponse(await fetch(`/api/chat/contacts?${query}`, { cache: "no-store" }));
      setContacts(result.items);
      if (!result.items.some((contact) => contact.id === activeContact?.id)) {
        setActiveContact(result.items[0] ?? null);
      }
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoadingContacts(false);
    }
  }

  async function loadOlderMessages() {
    if (!activeContact || loadingOlder) return;
    setLoadingOlder(true);
    setError("");
    try {
      const query = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(messageOffset) });
      const result = await readApiResponse(await fetch(
        `/api/chat/conversations/${encodeURIComponent(activeContact.id)}/messages?${query}`,
        { cache: "no-store" },
      ));
      const container = messagesContainerRef.current;
      if (container) {
        preservedScrollRef.current = {
          scrollHeight: container.scrollHeight,
          scrollTop: container.scrollTop,
        };
      }
      setMessages((current) => [...result.items, ...current]);
      setMessageOffset((current) => current + result.items.length);
      setHasMore(result.hasMore);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!activeContact || !text.trim() || sending) return;

    setSending(true);
    setError("");
    try {
      const message = await readApiResponse(await fetch(
        `/api/chat/conversations/${encodeURIComponent(activeContact.id)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: text }),
        },
      ));
      setMessages((current) => [...current, message]);
      setMessageOffset((current) => current + 1);
      setText("");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-medium text-slate-400">Applications / Messages</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Messages</h1>
      </header>

      {error && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

      <div className="grid min-w-0 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="min-w-0 rounded-md border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]" aria-label="Membres">
          <div className="border-b border-slate-200 p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Users size={17} aria-hidden="true" /> Membres</h2>
            <form onSubmit={searchContacts} className="mt-3 flex gap-2">
              <label className="sr-only" htmlFor="chat-member-search">Rechercher un membre</label>
              <input
                id="chat-member-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                maxLength={100}
                placeholder="Rechercher un membre"
                className="min-h-10 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
              />
              <button type="submit" aria-label="Rechercher" className="flex size-10 shrink-0 items-center justify-center rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
                <Search size={17} aria-hidden="true" />
              </button>
            </form>
          </div>
          <div className="max-h-[360px] overflow-y-auto p-2 lg:max-h-[min(62vh,680px)]">
            {loadingContacts && <p role="status" className="p-3 text-sm text-slate-500">Chargement des membres…</p>}
            {!loadingContacts && contacts.length === 0 && (
              <p className="p-3 text-sm leading-6 text-slate-500">
                {submittedSearch ? "Aucun membre ne correspond à cette recherche." : "Aucun autre membre actif pour le moment."}
              </p>
            )}
            {contacts.map((contact) => (
              <button
                type="button"
                key={contact.id}
                aria-pressed={activeContact?.id === contact.id}
                onClick={() => setActiveContact(contact)}
                className={`flex min-h-14 w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-700 ${activeContact?.id === contact.id ? "bg-violet-50 text-violet-950" : "text-slate-700 hover:bg-slate-50"}`}
              >
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800">{initials(contact.name)}</span>
                <span className="truncate text-sm font-medium">{contact.name}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="flex h-[min(70vh,720px)] min-w-0 flex-col overflow-hidden rounded-md border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]" aria-label="Conversation">
          {activeContact ? (
            <>
              <header className="flex min-h-14 items-center gap-3 border-b border-slate-200 px-4 py-3">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-800">{initials(activeContact.name)}</span>
                <h2 className="truncate text-base font-semibold text-slate-800">{activeContact.name}</h2>
              </header>
              <div
                ref={messagesContainerRef}
                role="log"
                aria-label={`Messages avec ${activeContact.name}`}
                aria-live="polite"
                aria-relevant="additions text"
                aria-busy={loadingMessages || loadingOlder}
                tabIndex={0}
                className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-700 sm:p-6"
              >
                {hasMore && (
                  <div className="text-center">
                    <button type="button" disabled={loadingOlder} onClick={loadOlderMessages} className="min-h-10 rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                      {loadingOlder ? "Chargement…" : "Charger les messages précédents"}
                    </button>
                  </div>
                )}
                {loadingMessages && messages.length === 0 && <p role="status" className="py-6 text-center text-sm text-slate-500">Chargement de la conversation…</p>}
                {!loadingMessages && messages.length === 0 && (
                  <div className="grid min-h-48 place-items-center text-center">
                    <p className="max-w-sm text-sm leading-6 text-slate-500">Aucun message dans cette conversation. Envoyez un premier message à {activeContact.name}.</p>
                  </div>
                )}
                {messages.map((message) => {
                  const ownMessage = message.senderId !== activeContact.id;
                  return (
                    <article key={message.id} className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[min(85%,42rem)] rounded-xl px-4 py-3 ${ownMessage ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-800"}`}>
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>
                        <time dateTime={message.createdAt} className={`mt-1 block text-right text-[11px] ${ownMessage ? "text-violet-100" : "text-slate-500"}`}>{messageTime(message.createdAt)}</time>
                      </div>
                    </article>
                  );
                })}
              </div>
              <form onSubmit={sendMessage} className="border-t border-slate-200 p-3 sm:p-4">
                <label className="sr-only" htmlFor="chat-message">Votre message</label>
                <textarea
                  id="chat-message"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  required
                  maxLength={4000}
                  rows={3}
                  placeholder="Écrire un message…"
                  className="block min-h-20 w-full resize-y rounded-md border border-slate-300 px-3 py-2 text-sm leading-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">{text.length}/4000</span>
                  <button type="submit" disabled={sending || !text.trim()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-60">
                    <Send size={16} aria-hidden="true" />
                    {sending ? "Envoi…" : "Envoyer"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-6 text-center">
              <div>
                <MessageCircle size={32} aria-hidden="true" className="mx-auto text-slate-300" />
                <h2 className="mt-3 text-base font-semibold text-slate-700">Choisissez un membre</h2>
                <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">Sélectionnez un membre actif pour afficher ou démarrer une conversation.</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
