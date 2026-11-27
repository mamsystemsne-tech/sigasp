"use client";

import { useEffect, useState } from "react";
import { Check, Circle, ListTodo, Plus, Trash2 } from "lucide-react";

const storageKey = "library.todo.items.v1";

function readItems() {
  try {
    const value = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(value)) return { items: [], available: false };
    return {
      items: value.filter((item) => item && typeof item.id === "string" && typeof item.text === "string" && typeof item.completed === "boolean"),
      available: true,
    };
  } catch {
    return { items: [], available: false };
  }
}

export function TodoPage() {
  const [items, setItems] = useState([]);
  const [text, setText] = useState("");
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const [storageMessage, setStorageMessage] = useState("Chargement des tâches enregistrées…");

  useEffect(() => {
    const stored = readItems();
    setItems(stored.items);
    setStorageAvailable(stored.available);
    setStorageMessage(stored.available
      ? "Vos tâches sont enregistrées dans ce navigateur."
      : "Le stockage du navigateur est indisponible ou illisible. Les nouvelles tâches resteront visibles jusqu’à la fermeture de cette page.");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !storageAvailable) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
      setStorageMessage("Vos tâches sont enregistrées dans ce navigateur.");
    } catch {
      setStorageAvailable(false);
      setStorageMessage("Impossible d’enregistrer dans le stockage du navigateur. Les changements resteront visibles jusqu’à la fermeture de cette page.");
    }
  }, [items, ready, storageAvailable]);

  function addItem(event) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    setItems((current) => [{ id: crypto.randomUUID(), text: value, completed: false }, ...current]);
    setText("");
  }

  function toggleItem(id) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, completed: !item.completed } : item));
  }

  function removeItem(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-sm font-medium text-slate-500">Applications / Liste de tâches</p>
      <div className="mt-2 flex items-center gap-3">
        <ListTodo className="text-violet-700" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-slate-900">Liste de tâches</h1>
      </div>
      <section aria-labelledby="todo-title" className="mt-6 max-w-2xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 id="todo-title" className="text-lg font-semibold text-slate-900">À faire</h2>
        <p role="status" className="mt-1 text-sm text-slate-600">{storageMessage}</p>
        <form onSubmit={addItem} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="todo-item" className="sr-only">Nouvelle tâche</label>
          <input id="todo-item" value={text} onChange={(event) => setText(event.target.value)} maxLength={240} placeholder="Que devez-vous faire aujourd’hui ?" className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-200" />
          <button type="submit" disabled={!text.trim()} className="inline-flex items-center justify-center gap-2 rounded-md bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-50"><Plus size={17} aria-hidden="true" /> Ajouter</button>
        </form>
        <ul className="mt-5 divide-y divide-slate-100" aria-live="polite">
          {ready && items.length === 0 && <li className="rounded-lg bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Aucune tâche pour le moment. Ajoutez votre premier élément ci-dessus.</li>}
          {!ready && <li role="status" className="py-6 text-center text-sm text-slate-500">Chargement…</li>}
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0 items-center gap-3 py-3">
              <button type="button" onClick={() => toggleItem(item.id)} aria-label={item.completed ? `Marquer « ${item.text} » comme à faire` : `Marquer « ${item.text} » comme terminée`} aria-pressed={item.completed} className="shrink-0 rounded-full text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">{item.completed ? <Check size={20} aria-hidden="true" /> : <Circle size={20} aria-hidden="true" />}</button>
              <span className={`min-w-0 flex-1 break-words text-sm ${item.completed ? "text-slate-500 line-through" : "text-slate-800"}`}>{item.text}</span>
              <button type="button" onClick={() => removeItem(item.id)} aria-label={`Supprimer « ${item.text} »`} className="shrink-0 rounded p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"><Trash2 size={17} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
