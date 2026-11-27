"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";

const alertTypes = [
  { type: "success", message: "Exemple d’alerte de succès.", className: "border-emerald-200 bg-emerald-50 text-emerald-900", button: "border-emerald-600 text-emerald-700 hover:bg-emerald-50", icon: CheckCircle2 },
  { type: "info", message: "Exemple d’alerte d’information.", className: "border-sky-200 bg-sky-50 text-sky-900", button: "border-sky-600 text-sky-700 hover:bg-sky-50", icon: Info },
  { type: "warning", message: "Exemple d’alerte de vigilance.", className: "border-amber-200 bg-amber-50 text-amber-950", button: "border-amber-600 text-amber-800 hover:bg-amber-50", icon: TriangleAlert },
  { type: "danger", message: "Exemple d’alerte de danger.", className: "border-rose-200 bg-rose-50 text-rose-900", button: "border-rose-600 text-rose-700 hover:bg-rose-50", icon: TriangleAlert },
  { type: "primary", message: "Exemple d’alerte principale.", className: "border-violet-200 bg-violet-50 text-violet-900", icon: Info },
  { type: "dark", message: "Exemple d’alerte sombre.", className: "border-slate-300 bg-slate-100 text-slate-900", icon: BellRing },
];

const toastTypes = alertTypes.slice(0, 4);
const toastDuration = 3000;
const alertLabels = {
  success: "Succès",
  info: "Information",
  warning: "Vigilance",
  danger: "Danger",
  primary: "Principale",
  dark: "Sombre",
};

function DismissButton({ label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-current opacity-70 transition hover:bg-black/5 hover:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
    >
      <X size={16} aria-hidden="true" />
    </button>
  );
}

function AlertList({ title, items, onDismiss }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
      <h2 className="text-base font-semibold text-slate-700">{title}</h2>
      <div className="mt-4 space-y-3">
        {items.map((item) => {
          const variant = alertTypes.find(({ type }) => type === item.type);
          const Icon = variant.icon;
          return (
            <div key={item.type} className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${variant.className}`}>
              <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <strong>{alertLabels[item.type]} !</strong>{" "}
                {item.message}
              </div>
              <DismissButton
              label={`Fermer l’alerte ${alertLabels[item.type]}`}
                onClick={() => onDismiss(item.type)}
              />
            </div>
          );
        })}
        {items.length === 0 && (
          <p role="status" className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
            Toutes les alertes de cette liste sont fermées.
          </p>
        )}
      </div>
    </section>
  );
}

export function AlertsPage() {
  const [mainAlertVisible, setMainAlertVisible] = useState(true);
  const [alerts, setAlerts] = useState(alertTypes);
  const [alertCards, setAlertCards] = useState(alertTypes);
  const [toasts, setToasts] = useState([]);
  const [sweetDialog, setSweetDialog] = useState(null);
  const [promptValue, setPromptValue] = useState("");
  const [sweetResult, setSweetResult] = useState("");
  const sweetDialogRef = useRef(null);
  const nextToastId = useRef(0);
  const timers = useRef(new Map());

  useEffect(() => () => {
    for (const timer of timers.current.values()) window.clearTimeout(timer);
    timers.current.clear();
  }, []);

  useEffect(() => {
    if (!sweetDialog || !sweetDialogRef.current || sweetDialogRef.current.open) return undefined;
    const dialog = sweetDialogRef.current;
    dialog.showModal();
    if (sweetDialog === "prompt") setPromptValue("");
    if (sweetDialog === "timer") {
      const timer = window.setTimeout(() => {
        if (dialog.open) dialog.close("timer");
      }, 2000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [sweetDialog]);

  function finishSweetDialog(result) {
    setSweetResult(result);
    setSweetDialog(null);
  }

  function dismissToast(id) {
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }

  function launchToast(type, progress) {
    const definition = toastTypes.find((item) => item.type === type);
    if (!definition) throw new Error(`Type de notification inconnu : ${type}`);
    const id = nextToastId.current + 1;
    nextToastId.current = id;
    setToasts((current) => [...current, { id, type, progress, message: `Notification ${alertLabels[type].toLocaleLowerCase()} de démonstration.` }]);
    timers.current.set(id, window.setTimeout(() => dismissToast(id), toastDuration));
  }

  function dismissAlert(type) {
    setAlerts((current) => current.filter((alert) => alert.type !== type));
  }

  function dismissAlertCard(type) {
    setAlertCards((current) => current.filter((alert) => alert.type !== type));
  }

  function toastButtons(showProgress) {
    return toastTypes.map(({ type, button }) => (
      <button
        key={type}
        type="button"
        onClick={() => launchToast(type, showProgress)}
        className={`inline-flex min-h-10 items-center justify-center rounded-full border bg-white px-3 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${button}`}
      >
        Afficher {alertLabels[type].toLocaleLowerCase()}
      </button>
    ));
  }

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Alertes</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <BellRing size={14} aria-hidden="true" />
          États de notification
        </span>
      </header>

      {mainAlertVisible && (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-violet-200 bg-violet-50 p-4 text-center text-sm text-violet-950" role="status">
          <span>Notification de démonstration Gull.</span>
          <DismissButton label="Fermer la bannière" onClick={() => setMainAlertVisible(false)} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="text-base font-semibold text-slate-700">Notifications temporaires</h2>
          <p className="mt-1 text-sm text-slate-500">Notifications temporaires, fermées après trois secondes.</p>
          <div className="mt-4 flex flex-wrap gap-2">{toastButtons(false)}</div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="text-base font-semibold text-slate-700">Notifications avec barre de progression</h2>
          <p className="mt-1 text-sm text-slate-500">Même durée, avec une barre de progression et fermeture manuelle.</p>
          <div className="mt-4 flex flex-wrap gap-2">{toastButtons(true)}</div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <AlertList title="Alertes" items={alerts} onDismiss={dismissAlert} />
        <AlertList title="Cartes d’alerte" items={alertCards} onDismiss={dismissAlertCard} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Boîtes de dialogue</h2>
        <p className="mt-1 text-sm text-slate-500">Exemples locaux inspirés de SweetAlert. Les dialogues natifs du navigateur fournissent le focus modal et la fermeture par Échap.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["basic", "Message simple"], ["title", "Message avec titre"], ["success", "Succès"],
            ["info", "Information"], ["warning", "Vigilance"], ["error", "Erreur"],
            ["timer", "Fermeture après 2 secondes"], ["prompt", "Saisie locale"], ["confirm", "Confirmation"],
          ].map(([kind, label]) => (
            <button key={kind} type="button" onClick={() => { setSweetResult(""); setSweetDialog(kind); }} className="min-h-10 rounded-md border border-violet-200 bg-white px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">{label}</button>
          ))}
        </div>
        {sweetResult ? <p role="status" className="mt-3 text-sm text-emerald-700">{sweetResult}</p> : null}
        {sweetDialog ? (
          <dialog
            ref={sweetDialogRef}
            aria-labelledby="sweet-dialog-title"
            aria-describedby="sweet-dialog-description"
            onCancel={(event) => { event.preventDefault(); sweetDialogRef.current?.close("cancel"); }}
            onClose={(event) => finishSweetDialog(event.currentTarget.returnValue === "confirm" ? "Confirmation locale effectuée. Aucune donnée n’a été supprimée." : "Dialogue fermé. Aucune donnée n’a été modifiée.")}
            className="w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-slate-200 p-0 text-slate-700 shadow-2xl backdrop:bg-slate-950/40"
          >
            <div className="p-6">
              <h3 id="sweet-dialog-title" className="text-lg font-semibold">{sweetDialog === "confirm" ? "Confirmer cette action ?" : sweetDialog === "success" ? "Opération réussie" : sweetDialog === "warning" ? "Attention" : sweetDialog === "error" ? "Exemple d’erreur" : sweetDialog === "info" ? "Information" : sweetDialog === "timer" ? "Fermeture automatique" : sweetDialog === "prompt" ? "Saisir un texte" : sweetDialog === "title" ? "Exemple avec titre" : "Message de démonstration"}</h3>
              <p id="sweet-dialog-description" className="mt-2 text-sm leading-6 text-slate-600">{sweetDialog === "confirm" ? "Cette démonstration n’effectue aucune suppression." : sweetDialog === "timer" ? "Cette boîte se fermera automatiquement après deux secondes." : "Cette boîte de dialogue est locale au navigateur."}</p>
              {sweetDialog === "prompt" ? <label className="mt-4 block text-sm font-medium">Votre texte<input autoFocus value={promptValue} onChange={(event) => setPromptValue(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-md border border-slate-300 px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" /></label> : null}
              <div className="mt-6 flex flex-wrap justify-end gap-2">
                {sweetDialog === "confirm" || sweetDialog === "prompt" ? <button type="button" onClick={() => sweetDialogRef.current?.close("cancel")} className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-medium hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Annuler</button> : null}
                <button type="button" onClick={() => sweetDialogRef.current?.close(sweetDialog === "confirm" || (sweetDialog === "prompt" && promptValue.trim()) ? "confirm" : "ok")} className="min-h-10 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{sweetDialog === "confirm" ? "Confirmer" : sweetDialog === "prompt" ? "Valider" : "Fermer"}</button>
              </div>
            </div>
          </dialog>
        ) : null}
      </section>

      <div aria-live="polite" aria-relevant="additions removals" className="pointer-events-none fixed right-4 top-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3">
        {toasts.map((toast) => {
          const variant = toastTypes.find(({ type }) => type === toast.type);
          const Icon = variant.icon;
          return (
            <div
              key={toast.id}
              role={toast.type === "danger" ? "alert" : "status"}
              aria-atomic="true"
              className={`pointer-events-auto relative overflow-hidden rounded-lg border p-4 pr-2 shadow-lg ${variant.className}`}
            >
              <div className="flex items-start gap-3">
                <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{alertLabels[toast.type]}</p>
                  <p className="mt-1 text-sm">{toast.message}</p>
                </div>
                <DismissButton label={`Fermer la notification ${alertLabels[toast.type]}`} onClick={() => dismissToast(toast.id)} />
              </div>
              {toast.progress && (
                <div
                  aria-hidden="true"
                  className="alert-toast-progress absolute bottom-0 left-0 h-1 w-full origin-left bg-current opacity-60"
                  style={{ animationDuration: `${toastDuration}ms` }}
                />
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
