"use client";

import { useRef, useState } from "react";
import { ChevronDown, Code2, Layers3 } from "lucide-react";

const panels = [
  {
    id: "accordion",
    title: "Accordéon",
    content: "An accordéon présente un contenu complémentaire qui peut être ouvert ou refermé à la demande.",
  },
  {
    id: "fancy",
    title: "Titre enrichi",
    content: "Un titre enrichi peut inclure des éléments visuels tout en conservant un nom accessible et un bouton natif.",
  },
  {
    id: "simple",
    title: "Simple",
    content: "Les panneaux de cette démonstration sont exclusifs : ouvrir une section referme la précédente.",
  },
];

const codeExample = `const [openId, setOpenId] = useState("accordion");

{panels.map((panel) => {
  const expanded = openId === panel.id;
  return (
    <section key={panel.id}>
      <button
        aria-expanded={expanded}
        aria-controls={\`panel-\${panel.id}\`}
        onClick={() => setOpenId(expanded ? null : panel.id)}
      >
        {panel.title}
      </button>
      {expanded && <div id={\`panel-\${panel.id}\`}>{panel.content}</div>}
    </section>
  );
})}`;

export function AccordionsPage() {
  const [activeTab, setActiveTab] = useState("example");
  const [openId, setOpenId] = useState("accordion");
  const tabRefs = useRef([]);
  const panelButtonRefs = useRef([]);

  function selectTab(index) {
    const tab = index === 0 ? "example" : "code";
    setActiveTab(tab);
    tabRefs.current[index]?.focus();
  }

  function handleTabKeyDown(event, index) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab((index + 1) % 2);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab((index + 1) % 2);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(1);
    }
  }

  function handleAccordionKeyDown(event, index) {
    let nextIndex;
    if (event.key === "ArrowDown") nextIndex = (index + 1) % panels.length;
    else if (event.key === "ArrowUp") nextIndex = (index + panels.length - 1) % panels.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = panels.length - 1;
    else return;
    event.preventDefault();
    panelButtonRefs.current[nextIndex]?.focus();
  }

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Accordéon</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Layers3 size={14} aria-hidden="true" />
          Sections interactives
        </span>
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <div role="tablist" aria-label="Contenu de l’accordéon" className="flex border-b border-slate-200 px-5">
          {[
            { id: "example", label: "Exemple", icon: Layers3 },
            { id: "code", label: "Code", icon: Code2 },
          ].map(({ id, label, icon: Icon }, index) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                ref={(element) => { tabRefs.current[index] = element; }}
                id={`accordion-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`accordion-panel-${id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`inline-flex min-h-12 items-center gap-2 border-b-2 px-4 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${selected ? "border-violet-700 text-violet-800" : "border-transparent text-slate-500 hover:text-slate-700"}`}
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <div
          id="accordion-panel-example"
          role="tabpanel"
          aria-labelledby="accordion-tab-example"
          hidden={activeTab !== "example"}
          className="p-5"
        >
          <div className="space-y-2">
            {panels.map((panel, index) => {
              const expanded = openId === panel.id;
              return (
                <section key={panel.id} className="overflow-hidden rounded-lg border border-slate-200">
                  <h2>
                    <button
                      ref={(element) => { panelButtonRefs.current[index] = element; }}
                      id={`accordion-trigger-${panel.id}`}
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={`accordion-content-${panel.id}`}
                      onClick={() => setOpenId(expanded ? null : panel.id)}
                      onKeyDown={(event) => handleAccordionKeyDown(event, index)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-600"
                    >
                      <span>
                        {panel.id === "fancy" ? (
                          <><span aria-hidden="true" className="text-amber-500">★ </span><strong>Titre</strong> enrichi<span aria-hidden="true" className="text-amber-500"> ★</span></>
                        ) : panel.title}
                      </span>
                      <ChevronDown size={16} aria-hidden="true" className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                  </h2>
                  {expanded ? (
                    <div
                      id={`accordion-content-${panel.id}`}
                      role="region"
                      aria-labelledby={`accordion-trigger-${panel.id}`}
                      className="border-t border-slate-200 bg-slate-50 px-4 py-4 text-sm leading-6 text-slate-600"
                    >
                      {panel.content}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>

        <div
          id="accordion-panel-code"
          role="tabpanel"
          aria-labelledby="accordion-tab-code"
          hidden={activeTab !== "code"}
          className="p-5"
        >
          <p className="mb-3 text-sm text-slate-600">Exemple React accessible : une section ouverte à la fois, avec le premier panneau sélectionné au départ.</p>
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs leading-6 text-slate-100"><code>{codeExample}</code></pre>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Le snippet Angular embarqué dans la source Gull est incohérent avec sa vue active (il décrit un panneau désactivé absent du HTML). Cet exemple présente le comportement réellement rendu, sans importer le runtime Angular.
          </p>
        </div>
      </section>

      <section aria-labelledby="collapsibles-gull-heading" className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-medium text-slate-400">Autres variantes Gull</p>
        <h2 id="collapsibles-gull-heading" className="mb-4 mt-1 text-lg font-semibold text-slate-700">Collapsibles Gull</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            {["Panneau indépendant", "Contrôle à gauche", "Contrôle à droite"].map((title, index) => <details key={title} className="group rounded-lg border border-slate-200">
              <summary className={`flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm font-semibold text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${index === 1 ? "flex-row-reverse justify-end" : "justify-between"}`}>
                <span aria-hidden="true" className="text-violet-700 transition-transform group-open:rotate-180">⌄</span>{title}
              </summary>
              <p className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">Chaque panneau peut s’ouvrir indépendamment. Cette variante ne conserve aucune donnée.</p>
            </details>)}
          </div>
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <details open className="rounded-md border border-slate-200 bg-white p-3">
              <summary className="cursor-pointer text-sm font-semibold text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">Niveau principal</summary>
              <p className="py-3 text-sm text-slate-600">Un contenu peut contenir un second niveau.</p>
              <details className="rounded border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-medium text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">Niveau imbriqué</summary>
                <p className="pt-3 text-sm text-slate-600">Le disclosure natif reste utilisable au clavier.</p>
              </details>
            </details>
            <details className="rounded-md border border-slate-200 bg-white p-3">
              <summary className="cursor-pointer text-sm font-semibold text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">Carte repliable</summary>
              <p className="pt-3 text-sm text-slate-600">Le panneau entier adopte un style de carte.</p>
            </details>
          </div>
        </div>
      </section>
    </main>
  );
}
