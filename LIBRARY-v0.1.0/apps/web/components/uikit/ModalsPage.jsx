"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, CircleHelp, Maximize2, Minimize2, Save, X } from "lucide-react";

const modalExamples = [
  { id: "basic", title: "Fenêtre de base", button: "Ouvrir l’exemple", size: "max-w-lg", icon: CalendarDays },
  { id: "confirm", title: "Fenêtre de confirmation", button: "Ouvrir la confirmation", size: "max-w-lg", icon: CircleHelp },
  { id: "large", title: "Fenêtre à contenu long", button: "Ouvrir la grande fenêtre", size: "max-w-3xl", icon: Maximize2 },
  { id: "small", title: "Petite fenêtre", button: "Ouvrir la petite fenêtre", size: "max-w-sm", icon: Minimize2 },
  { id: "varying", title: "Contenu variable", button: null, size: "max-w-lg", icon: CircleHelp },
];

const longContent = [
  "Cette grande fenêtre illustre un contenu défilant tout en conservant son en-tête et ses commandes accessibles.",
  "Le dialogue est volontairement indépendant de toute donnée métier ; le texte sert uniquement à présenter le comportement de mise en page.",
  "À l’écran étroit, la fenêtre occupe la largeur disponible et son corps reste défilable sans masquer les commandes.",
  "Le focus reste dans la fenêtre modale jusqu’à sa fermeture. La touche Échap, le bouton de fermeture ou le clic extérieur la ferment.",
  "Les dialogues de démonstration n’enregistrent rien et ne réalisent aucune opération irréversible.",
  "Les commandes restent visibles pendant le défilement du contenu et la fermeture restitue le focus au déclencheur.",
  "La fenêtre garde une largeur adaptée à l’exemple demandé sans forcer le défilement horizontal de la page.",
  "Ces paragraphes illustrent un contenu long et neutre, en remplacement des textes fictifs de la référence.",
];

function DialogContent({ modalType, modalVariant, onClose, onConfirm }) {
  if (modalType === "basic") {
    return (
      <>
        <label htmlFor="modal-date" className="block text-sm font-medium text-slate-700">Choisir une date</label>
        <input
          id="modal-date"
          type="date"
          data-autofocus
          className="mt-2 min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"
        />
        <div className="mt-6 flex justify-end">
          <button type="button" onClick={() => onClose("Fenêtre fermée. Aucune donnée n’a été enregistrée.")} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
            <Save size={15} aria-hidden="true" />
            Fermer
          </button>
        </div>
      </>
    );
  }

  if (modalType === "confirm") {
    return (
      <>
        <p>Confirmer la fermeture de cette fenêtre de démonstration ?</p>
        <p className="mt-2 text-sm text-slate-500">Cette confirmation n’effectue aucune suppression et ne modifie aucune donnée.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => onClose("Confirmation annulée.")} className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
            Annuler
          </button>
          <button type="button" data-autofocus onClick={onConfirm} className="inline-flex min-h-10 items-center justify-center rounded-full bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
            Confirmer
          </button>
        </div>
      </>
    );
  }

  if (modalType === "large") {
    return (
      <>
        <div className="space-y-4">
          {longContent.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <div className="mt-6 flex justify-end">
          <button type="button" onClick={() => onClose("Fenêtre fermée.")} className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
            D’accord
          </button>
        </div>
      </>
    );
  }

  if (modalType === "varying") {
    return (
      <>
        <p>Ce dialogue unique affiche le choix sélectionné avant son ouverture.</p>
        <p className="mt-3 rounded-md bg-slate-50 p-3 font-medium text-slate-800" role="status">Choix actif : {modalVariant}</p>
        <div className="mt-6 flex justify-end">
          <button type="button" data-autofocus onClick={() => onClose("Fenêtre fermée.")} className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
            D’accord
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <p>Exemple de fenêtre modale compacte, sans enregistrement ni action métier.</p>
      <div className="mt-6 flex justify-end">
        <button type="button" data-autofocus onClick={() => onClose("Fenêtre fermée.")} className="inline-flex min-h-10 items-center justify-center rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
          D’accord
        </button>
      </div>
    </>
  );
}

export function ModalsPage() {
  const [modalType, setModalType] = useState(null);
  const [modalVariant, setModalVariant] = useState("");
  const [result, setResult] = useState("");
  const dialogRef = useRef(null);

  const closeModal = useCallback((message = "") => {
    if (message) setResult(message);
    setModalType(null);
  }, []);

  function confirmModal() {
    setResult("Confirmation locale effectuée. Aucune donnée n’a été modifiée.");
    setModalType(null);
  }

  useEffect(() => {
    if (!modalType) return undefined;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialog = dialogRef.current;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
    const firstFocusable = dialog?.querySelector("[data-autofocus]") ?? dialog?.querySelector(focusableSelector);
    firstFocusable?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal("Fenêtre fermée avec la touche Échap.");
      } else if (event.key === "Tab" && dialog) {
        const focusable = [...dialog.querySelectorAll(focusableSelector)];
        if (focusable.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, [modalType, closeModal]);

  const activeModal = modalExamples.find(({ id }) => id === modalType);

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Fenêtres modales</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          Fenêtres de dialogue
        </span>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {modalExamples.map(({ id, title, button, icon: Icon }) => (
          <section key={id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
            <h2 className="text-base font-semibold text-slate-700">{title}</h2>
            {id === "varying" ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {["Option A", "Option B", "Option C"].map((variant) => (
                  <button key={variant} type="button" onClick={() => { setModalVariant(variant); setModalType(id); }} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-violet-600 bg-white px-4 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
                    <Icon size={15} aria-hidden="true" />
                    Ouvrir pour {variant}
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" onClick={() => setModalType(id)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-violet-600 bg-white px-4 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
                <Icon size={15} aria-hidden="true" />
                {button}
              </button>
            )}
          </section>
        ))}
      </div>

      {result && <p role="status" aria-live="polite" className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">{result}</p>}

      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal("Fenêtre fermée.");
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            tabIndex={-1}
            className={`flex max-h-[calc(100dvh-1.5rem)] w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-3rem)] ${activeModal.size}`}
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 id="modal-title" className="text-lg font-semibold text-slate-800">
                {activeModal.title}
              </h2>
              <button type="button" onClick={() => closeModal(activeModal.id === "confirm" ? "Confirmation annulée." : "")} aria-label="Fermer la fenêtre" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 overflow-y-auto p-5 text-sm leading-6 text-slate-700">
              <DialogContent
                modalType={activeModal.id}
                modalVariant={modalVariant}
                onClose={closeModal}
                onConfirm={confirmModal}
              />
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
