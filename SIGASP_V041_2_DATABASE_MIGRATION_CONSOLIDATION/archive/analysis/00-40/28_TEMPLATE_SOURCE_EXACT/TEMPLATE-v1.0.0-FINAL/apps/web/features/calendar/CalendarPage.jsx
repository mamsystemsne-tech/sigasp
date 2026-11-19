"use client";

import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api";

export function CalendarPage() {
  const [month, setMonth] = useState(new Date()); const [events, setEvents] = useState(null); const [error, setError] = useState(""); const [open, setOpen] = useState(false); const [title, setTitle] = useState("");
  const year = month.getFullYear(), index = month.getMonth(), days = new Date(year, index + 1, 0).getDate(), offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const from = new Date(year, index, 1).toISOString(), to = new Date(year, index + 1, 1).toISOString();
  useEffect(() => { apiClient.events(from, to).then(result => setEvents(result.items)).catch(reason => setError(reason.message)); }, [from, to]);
  const byDay = useMemo(() => Object.fromEntries((events || []).map(event => [new Date(event.starts_at).getDate(), event])), [events]);
  const save = async () => { try { const startsAt = new Date(year, index, 1, 9).toISOString(); const endsAt = new Date(year, index, 1, 10).toISOString(); const event = await apiClient.createEvent({ title, startsAt, endsAt }); setEvents(current => [...(current || []), event]); setTitle(""); setOpen(false); } catch (reason) { setError(reason.message); } };
  return <div><div className="mb-5 flex flex-wrap justify-between gap-3"><h2 className="text-xl font-semibold capitalize">{month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</h2><div><Button onClick={() => setMonth(new Date(year, index - 1, 1))}>Previous</Button><Button onClick={() => setMonth(new Date(year, index + 1, 1))}>Next</Button><Button variant="contained" onClick={() => setOpen(true)}>New event</Button></div></div>{error && <Alert severity="error" className="!mb-4">{error}</Alert>}<div className="grid grid-cols-7 overflow-hidden rounded-xl border">{"LMMJVSD".split("").map((day, i) => <div key={i} className="border-b bg-slate-50 p-2 text-center text-xs">{day}</div>)}{Array.from({ length: offset + days }, (_, i) => { const day = i - offset + 1; const event = day > 0 ? byDay[day] : null; return <div key={i} className="min-h-24 border-b border-r p-2">{day > 0 && <><span>{day}</span>{event && <span className="mt-2 block rounded bg-purple-100 p-1 text-xs text-[#663399]">{event.title}</span>}</>}</div>; })}</div>{events && !events.length && <p className="mt-3 text-sm text-slate-500">No events this month.</p>}<Dialog open={open} onClose={() => setOpen(false)}><DialogTitle>New event</DialogTitle><DialogContent><TextField autoFocus fullWidth label="Event title" value={title} onChange={event => setTitle(event.target.value)} /></DialogContent><DialogActions><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="contained" disabled={!title.trim()} onClick={save}>Save</Button></DialogActions></Dialog></div>;
}
