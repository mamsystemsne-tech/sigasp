"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Plus, Trash2, X } from "lucide-react";

const eventTemplates = [
  { id: "hello", title: "Hello World", color: "bg-emerald-700" },
  { id: "shopping", title: "Go to Shopping", color: "bg-violet-700" },
  { id: "payment", title: "Payment schedule", color: "bg-amber-600" },
  { id: "rent", title: "Rent Due", color: "bg-rose-700" },
];
const templateDragType = "application/x-library-calendar-template";
const weekdayNames = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];

function localDateTimeValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function toDateTimeInput(date, hour) {
  const result = new Date(date);
  result.setHours(hour, 0, 0, 0);
  return localDateTimeValue(result);
}

function startOfWeek(date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() - result.getDay());
  return result;
}

function dateLabel(date, options) {
  return new Intl.DateTimeFormat("fr-FR", options).format(date);
}

function dateKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function eventOverlapsDay(event, date) {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const nextDay = new Date(dayStart);
  nextDay.setDate(nextDay.getDate() + 1);
  return new Date(event.startsAt) < nextDay && new Date(event.endsAt) > dayStart;
}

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

export function CalendarPage() {
  const [month, setMonth] = useState(null);
  const [view, setView] = useState("month");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [dialog, setDialog] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [removeTemplateAfterSave, setRemoveTemplateAfterSave] = useState(false);
  const [availableTemplates, setAvailableTemplates] = useState(eventTemplates);
  const eventPointerDragRef = useRef(null);
  const suppressEventClickRef = useRef(null);

  useEffect(() => setMonth(new Date()), []);

  const range = useMemo(() => {
    if (!month) return null;
    let from;
    let to;
    if (view === "month") {
      from = startOfWeek(new Date(month.getFullYear(), month.getMonth(), 1));
      to = new Date(from);
      to.setDate(to.getDate() + 42);
    } else if (view === "week") {
      from = startOfWeek(month);
      to = new Date(from);
      to.setDate(to.getDate() + 7);
    } else {
      from = new Date(month.getFullYear(), month.getMonth(), month.getDate());
      to = new Date(from);
      to.setDate(to.getDate() + 1);
    }
    return { from: from.toISOString(), to: to.toISOString() };
  }, [month, view]);

  useEffect(() => {
    if (!range) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`/api/calendar/events?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(readApiResponse)
      .then((result) => setEvents(result.items))
      .catch((reason) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [range]);

  const cells = useMemo(() => {
    if (!month) return [];
    const first = view === "month"
      ? startOfWeek(new Date(month.getFullYear(), month.getMonth(), 1))
      : view === "week" ? startOfWeek(month) : new Date(month.getFullYear(), month.getMonth(), month.getDate());
    const count = view === "month" ? 42 : view === "week" ? 7 : 1;
    return Array.from({ length: count }, (_, index) => {
      const date = new Date(first);
      date.setDate(first.getDate() + index);
      return { date, events: events.filter((event) => eventOverlapsDay(event, date)) };
    });
  }, [events, month, view]);

  const periodLabel = useMemo(() => {
    if (!month) return "";
    if (view === "month") return dateLabel(month, { month: "long", year: "numeric" });
    if (view === "day") return dateLabel(month, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const first = startOfWeek(month);
    const last = new Date(first);
    last.setDate(first.getDate() + 6);
    return `${dateLabel(first, { day: "numeric", month: "short" })} – ${dateLabel(last, { day: "numeric", month: "short", year: "numeric" })}`;
  }, [month, view]);

  function movePeriod(offset) {
    setMonth((current) => {
      const next = view === "month"
        ? new Date(current.getFullYear(), current.getMonth(), 1)
        : new Date(current);
      next.setDate(next.getDate() + (view === "month" ? 0 : view === "week" ? 7 * offset : 0));
      if (view === "month") next.setMonth(next.getMonth() + offset);
      if (view === "day") next.setDate(next.getDate() + offset);
      return next;
    });
  }

  function openCreate(date, selectedTemplate = null) {
    const start = new Date(date);
    start.setHours(9, 0, 0, 0);
    const end = new Date(start);
    end.setHours(10);
    setDialog({ mode: "create", date });
    setTitle(selectedTemplate?.title ?? "");
    setDescription("");
    setStartsAt(localDateTimeValue(start));
    setEndsAt(localDateTimeValue(end));
    setTemplateId(selectedTemplate?.id ?? "");
    setDialogError("");
  }

  function openEdit(event) {
    setDialog({ mode: "edit", eventId: event.id });
    setTitle(event.title);
    setDescription(event.description ?? "");
    setStartsAt(localDateTimeValue(new Date(event.startsAt)));
    setEndsAt(localDateTimeValue(new Date(event.endsAt)));
    setTemplateId("");
    setDialogError("");
  }

  async function saveEvent(formEvent) {
    formEvent.preventDefault();
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (!title.trim() || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      setDialogError("Renseignez un titre et une fin postérieure au début.");
      return;
    }

    setDialogError("");
    const method = dialog.mode === "create" ? "POST" : "PATCH";
    const url = dialog.mode === "create" ? "/api/calendar/events" : `/api/calendar/events/${dialog.eventId}`;
    try {
      const saved = await readApiResponse(await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
        }),
      }));
      setEvents((current) => dialog.mode === "create"
        ? [...current, saved]
        : current.map((event) => event.id === saved.id ? saved : event));
      if (removeTemplateAfterSave && templateId) {
        setAvailableTemplates((current) => current.filter((template) => template.id !== templateId));
      }
      setDialog(null);
      setTitle("");
      setDescription("");
      setTemplateId("");
    } catch (reason) {
      setDialogError(reason.message);
    }
  }

  async function resizeEvent(eventId, date) {
    const current = events.find((event) => event.id === eventId);
    if (!current) {
      setError("L’événement sélectionné est introuvable.");
      return;
    }

    const currentEnd = new Date(current.endsAt);
    const nextEnd = new Date(date);
    nextEnd.setHours(currentEnd.getHours(), currentEnd.getMinutes(), currentEnd.getSeconds(), currentEnd.getMilliseconds());
    if (nextEnd <= new Date(current.startsAt)) {
      setError("La fin de l’événement doit rester postérieure à son début.");
      return;
    }

    setError("");
    try {
      const saved = await readApiResponse(await fetch(`/api/calendar/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endsAt: nextEnd.toISOString() }),
      }));
      setEvents((currentEvents) => currentEvents.map((event) => event.id === saved.id ? saved : event));
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function deleteEvent() {
    if (dialog?.mode !== "edit") return;
    setDialogError("");
    try {
      await readApiResponse(await fetch(`/api/calendar/events/${dialog.eventId}`, { method: "DELETE" }));
      setEvents((current) => current.filter((event) => event.id !== dialog.eventId));
      setDialog(null);
    } catch (reason) {
      setDialogError(reason.message);
    }
  }

  async function moveEvent(eventId, date) {
    const current = events.find((event) => event.id === eventId);
    if (!current) {
      setError("L’événement sélectionné est introuvable.");
      return;
    }

    const nextStart = new Date(current.startsAt);
    nextStart.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    const duration = new Date(current.endsAt).getTime() - new Date(current.startsAt).getTime();
    const nextEnd = new Date(nextStart.getTime() + duration);
    setError("");

    try {
      const saved = await readApiResponse(await fetch(`/api/calendar/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startsAt: nextStart.toISOString(), endsAt: nextEnd.toISOString() }),
      }));
      setEvents((currentEvents) => currentEvents.map((event) => event.id === saved.id ? saved : event));
    } catch (reason) {
      setError(reason.message);
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (event.dataTransfer.types.includes(templateDragType)) event.dataTransfer.dropEffect = "copy";
  }

  function handleDrop(event, date) {
    event.preventDefault();
    const template = availableTemplates.find((item) => item.id === event.dataTransfer.getData(templateDragType));
    if (template) openCreate(date, template);
  }

  function handleEventPointerDown(event, eventId, action = "move") {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    eventPointerDragRef.current = {
      eventId,
      action,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleEventPointerMove(event) {
    const drag = eventPointerDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) {
      drag.moved = true;
      event.preventDefault();
    }
  }

  function handleEventPointerUp(event) {
    const drag = eventPointerDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    eventPointerDragRef.current = null;
    if (!drag.moved) return;

    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-calendar-date]");
    const dateParts = cell?.getAttribute("data-calendar-date")?.split("-").map(Number);
    if (!dateParts || dateParts.length !== 3 || dateParts.some((part) => !Number.isInteger(part))) return;
    const [year, monthNumber, day] = dateParts;
    const date = new Date(year, monthNumber - 1, day);
    if (drag.action === "resize") {
      void resizeEvent(drag.eventId, date);
      return;
    }
    suppressEventClickRef.current = drag.eventId;
    void moveEvent(drag.eventId, date);
  }

  function handleEventPointerCancel(event) {
    if (eventPointerDragRef.current?.pointerId === event.pointerId) {
      eventPointerDragRef.current = null;
    }
  }

  function handleEventClick(event, eventId) {
    if (suppressEventClickRef.current === eventId) {
      suppressEventClickRef.current = null;
      event.preventDefault();
      return;
    }
    openEdit(events.find((item) => item.id === eventId));
  }

  const today = new Date();

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Applications / Calendar</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Calendrier</h1>
        </div>
        <button type="button" onClick={() => openCreate(month ?? new Date())} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-md bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 sm:self-auto">
          <Plus size={17} aria-hidden="true" />
          Nouvel événement
        </button>
      </header>

      {error && !dialog && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>}

      <div className="grid min-w-0 gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="h-fit rounded-md border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]" aria-labelledby="calendar-templates-title">
          <h2 id="calendar-templates-title" className="text-[15px] font-semibold text-slate-700">Créer un événement</h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">Faites glisser un modèle sur une date ou sélectionnez-le. Déplacez un événement ou faites glisser sa poignée de fin pour le redimensionner ; ouvrez-le pour modifier ses dates au clavier.</p>
          <ul className="mt-4 space-y-2">
            {availableTemplates.map((template) => (
              <li key={template.id}>
                <button
                  type="button"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "copy";
                    event.dataTransfer.setData(templateDragType, template.id);
                  }}
                  onClick={() => openCreate(month ?? new Date(), template)}
                  className={`min-h-10 w-full rounded px-3 py-2 text-left text-sm font-semibold text-white ${template.color} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700`}
                >
                  {template.title}
                </button>
              </li>
            ))}
          </ul>
          <label className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-600">
            <input type="checkbox" checked={removeTemplateAfterSave} onChange={(event) => setRemoveTemplateAfterSave(event.target.checked)} className="mt-1 accent-violet-700" />
            Retirer le modèle après l’ajout de l’événement
          </label>
        </aside>

        <section className="min-w-0 rounded-md border border-slate-200 bg-white p-3 shadow-[0_2px_8px_rgba(0,0,0,0.035)] sm:p-5" aria-label="Calendrier">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1">
                <button type="button" onClick={() => movePeriod(-1)} aria-label="Période précédente" className="flex size-10 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronLeft size={18} /></button>
                <button type="button" onClick={() => setMonth(new Date())} className="min-h-10 rounded border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Aujourd’hui</button>
                <button type="button" onClick={() => movePeriod(1)} aria-label="Période suivante" className="flex size-10 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50"><ChevronRight size={18} /></button>
              </div>
              <h2 className="min-w-0 text-lg font-semibold capitalize text-slate-800 sm:ml-2 sm:text-xl">{periodLabel || "Calendrier"}</h2>
            </div>
            <div className="flex self-start rounded bg-violet-700 text-xs font-semibold text-white sm:self-auto" aria-label="Affichage du calendrier">
              {[["month", "Mois"], ["week", "Semaine"], ["day", "Jour"]].map(([value, label]) => (
                <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={`min-h-10 px-3 ${view === value ? "bg-violet-950" : "hover:bg-violet-800"}`}>{label}</button>
              ))}
            </div>
          </div>

          <div role="grid" aria-label={periodLabel} className="grid min-w-0 grid-cols-7 border-l border-t border-slate-200">
            {weekdayNames.map((day) => <div role="columnheader" key={day} className={`${view === "day" ? "hidden" : ""} min-w-0 border-b border-r border-slate-200 bg-slate-50 px-0.5 py-2 text-center text-[11px] font-semibold text-slate-600 sm:px-2 sm:text-sm`}>{day}</div>)}
            {cells.map(({ date, events: dayEvents }) => {
              const inCurrentMonth = date.getMonth() === month?.getMonth();
              const isToday = date.toDateString() === today.toDateString();
              return (
                <div
                  role="gridcell"
                  key={date.toISOString()}
                  data-calendar-date={`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`}
                  onDragOver={handleDragOver}
                  onDrop={(event) => handleDrop(event, date)}
                  className={`${view === "day" ? "col-span-7 min-h-56" : "min-w-0"} ${view === "week" ? "min-h-36" : view === "month" ? "min-h-[92px] sm:min-h-28" : ""} border-b border-r border-slate-200 p-1 transition-colors hover:bg-violet-50/50 sm:p-2`}
                >
                  <button type="button" aria-label={`Créer un événement le ${dateLabel(date, { dateStyle: "full" })}`} onClick={() => openCreate(date)} className={`flex min-h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs font-semibold sm:text-sm ${isToday ? "bg-violet-700 text-white" : inCurrentMonth || view !== "month" ? "text-slate-700 hover:bg-violet-100" : "text-slate-400"}`}>
                    {date.getDate()}
                  </button>
                  <div className="mt-1 space-y-1">
                    {dayEvents.map((event) => {
                      const startsAt = new Date(event.startsAt);
                      const endsAt = new Date(event.endsAt);
                      const continues = dateKey(startsAt) !== dateKey(date);
                      const nextDay = new Date(date);
                      nextDay.setDate(nextDay.getDate() + 1);
                      const isFinalSegment = endsAt <= nextDay;
                      return (
                        <div key={event.id}>
                          <button
                            type="button"
                            onPointerDown={(pointerEvent) => handleEventPointerDown(pointerEvent, event.id)}
                            onPointerMove={handleEventPointerMove}
                            onPointerUp={handleEventPointerUp}
                            onPointerCancel={handleEventPointerCancel}
                            onClick={(clickEvent) => handleEventClick(clickEvent, event.id)}
                            className="block w-full touch-none cursor-grab truncate rounded bg-violet-700 px-1 py-1 text-left text-[10px] font-medium leading-3 text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-700 active:cursor-grabbing sm:px-1.5 sm:text-xs"
                            aria-label={`${event.title}${continues ? ", suite" : `, ${dateLabel(startsAt, { hour: "2-digit", minute: "2-digit" })}`}. Déplacer par glissement, activer pour modifier.`}
                          >
                            {view !== "month" && !continues && <span className="mr-1">{dateLabel(startsAt, { hour: "2-digit", minute: "2-digit" })}</span>}
                            {continues && <span aria-hidden="true" className="mr-1">↳</span>}
                            {event.title}
                          </button>
                          {isFinalSegment && (
                            <button
                              type="button"
                              aria-label={`Redimensionner ${event.title}. Faites glisser jusqu’à la date de fin souhaitée ; le clavier reste disponible dans Modifier l’événement.`}
                              onPointerDown={(pointerEvent) => handleEventPointerDown(pointerEvent, event.id, "resize")}
                              onPointerMove={handleEventPointerMove}
                              onPointerUp={handleEventPointerUp}
                              onPointerCancel={handleEventPointerCancel}
                              onClick={(clickEvent) => clickEvent.stopPropagation()}
                              className="block min-h-3 w-full touch-none cursor-row-resize rounded-b bg-violet-950/30 hover:bg-violet-950/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-700"
                            >
                              <span aria-hidden="true" className="mx-auto block h-0.5 w-5 rounded bg-violet-950/60" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          {loading && <p role="status" className="mt-4 inline-flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={16} /> Chargement des événements…</p>}
          {!loading && !error && events.length === 0 && <p className="mt-4 text-sm text-slate-500">Aucun événement sur cette période. Sélectionnez une date pour en créer un.</p>}
        </section>
      </div>

      {dialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="event-dialog-title" className="my-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
            <header className="flex items-start justify-between gap-4">
              <div>
                <h2 id="event-dialog-title" className="text-lg font-bold text-slate-800">{dialog.mode === "create" ? "Nouvel événement" : "Modifier l’événement"}</h2>
                <p className="mt-1 text-sm text-slate-500">{dialog.mode === "create" && dialog.date ? dateLabel(dialog.date, { dateStyle: "full" }) : "Modifiez les détails de cet événement."}</p>
              </div>
              <button type="button" onClick={() => setDialog(null)} aria-label="Fermer" className="rounded p-1.5 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </header>
            <form onSubmit={saveEvent} className="mt-5 grid gap-4">
              {dialogError && <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{dialogError}</p>}
              <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                Titre
                <input autoFocus required maxLength={255} value={title} onChange={(event) => setTitle(event.target.value)} className="min-h-11 rounded-md border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
              </label>
              <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
                Description
                <textarea maxLength={2000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} className="rounded-md border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-slate-700">
                  Début
                  <span className="relative flex items-center">
                    <Clock3 size={16} aria-hidden="true" className="pointer-events-none absolute left-3 text-slate-400" />
                    <input type="datetime-local" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} className="min-h-11 min-w-0 w-full rounded-md border border-slate-300 py-2 pl-9 pr-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
                  </span>
                </label>
                <label className="grid min-w-0 gap-1.5 text-sm font-semibold text-slate-700">
                  Fin
                  <input type="datetime-local" required value={endsAt} onChange={(event) => setEndsAt(event.target.value)} className="min-h-11 min-w-0 w-full rounded-md border border-slate-300 px-2 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
                </label>
              </div>
              <footer className="mt-1 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  {dialog.mode === "edit" && <button type="button" onClick={deleteEvent} className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={16} /> Supprimer</button>}
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setDialog(null)} className="min-h-10 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Annuler</button>
                  <button type="submit" className="min-h-10 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800">{dialog.mode === "create" ? "Créer" : "Enregistrer"}</button>
                </div>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
