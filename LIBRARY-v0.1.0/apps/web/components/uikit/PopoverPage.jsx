"use client";

import { useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";

const placements = [
  { id: "top", label: "Panneau en haut", title: "Panneau placé en haut", className: "bottom-full left-1/2 mb-3 -translate-x-1/2" },
  { id: "right", label: "Panneau à droite", title: "Panneau placé à droite", className: "left-full top-1/2 ml-3 -translate-y-1/2 max-xl:left-1/2 max-xl:top-full max-xl:ml-0 max-xl:mt-3 max-xl:-translate-x-1/2 max-xl:translate-y-0" },
  { id: "bottom", label: "Panneau en bas", title: "Panneau placé en bas", className: "left-1/2 top-full mt-3 -translate-x-1/2" },
  { id: "left", label: "Panneau à gauche", title: "Panneau placé à gauche", className: "right-full top-1/2 mr-3 -translate-y-1/2 max-xl:left-1/2 max-xl:right-auto max-xl:top-full max-xl:mr-0 max-xl:mt-3 max-xl:-translate-x-1/2 max-xl:translate-y-0" },
];

function PopoverPanel({ id, title, children, onClose, placementClass = "" }) {
  return (
    <div
      id={id}
      role="region"
      aria-label={title}
      className={`z-20 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xl ${placementClass}`}
      onMouseDown={(event) => event.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-slate-700">{title}</p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panneau"
            className="rounded p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="mt-2 text-sm leading-6 text-slate-600">{children}</div>
    </div>
  );
}

export function PopoverPage() {
  const [openPlacement, setOpenPlacement] = useState(null);
  const [markupOpen, setMarkupOpen] = useState(false);
  const [hoverOpen, setHoverOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        setOpenPlacement(null);
        setMarkupOpen(false);
        setHoverOpen(false);
        setManualOpen(false);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!event.target.closest("[data-popover-root]")) {
        setOpenPlacement(null);
        setMarkupOpen(false);
        setHoverOpen(false);
      }
    }
    document.addEventListener("click", closeOnOutsideClick);
    return () => document.removeEventListener("click", closeOnOutsideClick);
  }, []);

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Panneaux contextuels</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Sparkles size={14} aria-hidden="true" />
          Panneaux contextuels
        </span>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Choisir un placement</h2>
        <p className="mt-1 text-sm text-slate-500">Choisissez un placement. Escape ou un clic à l’extérieur ferme le panneau.</p>
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {placements.map((placement) => {
            const isOpen = openPlacement === placement.id;
            return (
              <div key={placement.id} className="relative" data-popover-root>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`popover-${placement.id}`}
                  onClick={() => setOpenPlacement(isOpen ? null : placement.id)}
                  className="min-h-11 w-full rounded-md border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
                >
                  {placement.label}
                </button>
                {isOpen ? (
                  <div className={`absolute ${placement.className}`}>
                    <PopoverPanel id={`popover-${placement.id}`} title={placement.title}>
                      Ce panneau illustre un contenu contextuel associé à ce placement.
                    </PopoverPanel>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Contenu enrichi</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">Le contenu enrichi reste rendu comme JSX local, sans HTML fourni par une source non fiable.</p>
        <div className="relative mt-4 w-fit" data-popover-root>
          <button
            type="button"
            aria-expanded={markupOpen}
            aria-controls="popover-markup"
            onClick={() => setMarkupOpen((current) => !current)}
            className="min-h-11 rounded-md border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            Afficher un contenu enrichi
          </button>
          {markupOpen ? (
            <div className="absolute left-0 top-full z-20 mt-3">
              <PopoverPanel id="popover-markup" title="Contenu de démonstration">
                <p>Un panneau contextuel peut présenter un texte et une citation associée.</p>
                <blockquote className="mt-3 border-l-2 border-violet-300 pl-3 italic text-slate-500">
                  « Une information complémentaire reste proche de son élément déclencheur. »
                </blockquote>
              </PopoverPanel>
            </div>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Déclenchement au survol et commandes manuelles</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">Le survol fonctionne aussi au focus clavier ; le contrôle manuel reste ouvert jusqu’à fermeture explicite.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div
            className="relative"
            data-popover-root
            onMouseEnter={() => { setHovered(true); setHoverOpen(true); }}
            onMouseLeave={() => { setHovered(false); if (!focused) setHoverOpen(false); }}
            onFocus={() => { setFocused(true); setHoverOpen(true); }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setFocused(false);
                if (!hovered) setHoverOpen(false);
              }
            }}
          >
            <button
              type="button"
              aria-expanded={hoverOpen}
              aria-controls="popover-hover"
              className="min-h-11 rounded-md border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              Survolez ou sélectionnez pour afficher le panneau
            </button>
            {hoverOpen ? (
              <div className="absolute left-0 top-full z-20 mt-3">
                <PopoverPanel id="popover-hover" title="Conseil au survol">
                  Ce conseil apparaît au survol ou lorsque le bouton reçoit le focus.
                </PopoverPanel>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            aria-expanded={manualOpen}
            aria-controls="popover-manual"
            onClick={() => setManualOpen(true)}
            className="min-h-11 rounded-md border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            Ouvrir le panneau
          </button>
          {manualOpen ? (
            <PopoverPanel id="popover-manual" title="Conseil" onClose={() => setManualOpen(false)}>
              Ce conseil reste affiché jusqu’à sa fermeture explicite.
            </PopoverPanel>
          ) : null}
          <button
            type="button"
            onClick={() => setManualOpen(false)}
            disabled={!manualOpen}
            className="min-h-11 rounded-md border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Fermer le panneau
          </button>
        </div>
      </section>
    </main>
  );
}
