"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Folder, File } from "lucide-react";

const rootNode = {
  id: "root",
  label: "Root node",
  children: [
    { id: "child-1", label: "Child node 1" },
    { id: "child-2", label: "Child node 2" },
  ],
};

function TreeItem({ node, depth = 0, selected, onSelect }) {
  const [expanded, setExpanded] = useState(node.id === "root");
  const hasChildren = Boolean(node.children?.length);
  const Icon = hasChildren ? Folder : File;

  return (
    <li className="list-none">
      <div className="flex items-center" style={{ paddingInlineStart: `${depth * 1.25}rem` }}>
        {hasChildren ? (
          <button type="button" aria-label={`${expanded ? "Réduire" : "Développer"} ${node.label}`} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)} className="flex size-9 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">
            {expanded ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
          </button>
        ) : <span className="w-9 shrink-0" aria-hidden="true" />}
        <button type="button" data-tree-node={node.id} tabIndex={selected === node.id ? 0 : -1} aria-current={selected === node.id ? "true" : undefined} onClick={() => onSelect(node.id)} className={`flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${selected === node.id ? "bg-violet-100 font-semibold text-violet-900" : "text-slate-700 hover:bg-slate-50"}`}>
          <Icon size={16} aria-hidden="true" />{node.label}
        </button>
      </div>
      {hasChildren && expanded && <ul className="m-0 p-0">{node.children.map((child) => <TreeItem key={child.id} node={child} depth={depth + 1} selected={selected} onSelect={onSelect} />)}</ul>}
    </li>
  );
}

function Tree({ selected, onSelect, label }) {
  function handleKeyDown(event) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const activeNode = event.target.closest("[data-tree-node]");
    if (!activeNode || !event.currentTarget.contains(activeNode)) return;
    const nodes = Array.from(event.currentTarget.querySelectorAll("[data-tree-node]"));
    const index = nodes.indexOf(activeNode);
    const nextIndex = event.key === "ArrowDown" ? Math.min(nodes.length - 1, index + 1)
      : event.key === "ArrowUp" ? Math.max(0, index - 1)
        : event.key === "Home" ? 0 : nodes.length - 1;
    if (nextIndex === index || !nodes[nextIndex]) return;
    event.preventDefault();
    onSelect(nodes[nextIndex].dataset.treeNode);
    nodes[nextIndex].focus();
  }
  return <ul aria-label={label} onKeyDown={handleKeyDown} className="m-0 rounded-lg border border-slate-200 bg-white p-2">{<TreeItem node={rootNode} selected={selected} onSelect={onSelect} />}</ul>;
}

const inlineData = '[{ "text": "Root node", "children": [{ "text": "Child node 1" }, { "text": "Child node 2" }] }]';

export function TreeShowcase() {
  const [htmlSelected, setHtmlSelected] = useState("child-1");
  const [inlineSelected, setInlineSelected] = useState("child-1");
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">UI Kit</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Arborescences</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">Exemples locaux de données hiérarchiques. Les nœuds reprennent l’exemple neutre de Gull.</p>
      </header>

      <section className="grid min-w-0 gap-4 xl:grid-cols-2" aria-label="Exemples de structure arborescente">
        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">HTML demo</h2>
          <p className="mb-3 mt-1 text-sm text-slate-500">Développez, réduisez ou sélectionnez un nœud.</p>
          <Tree selected={htmlSelected} onSelect={setHtmlSelected} label="Arborescence HTML" />
        </article>

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">Inline data demo</h2>
          <p className="mb-3 mt-1 text-sm text-slate-500">Arbre alimenté par des données locales intégrées.</p>
          <Tree selected={inlineSelected} onSelect={setInlineSelected} label="Arborescence de données intégrées" />
        </article>

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">Data format demo</h2>
          <p className="mb-3 mt-1 text-sm text-slate-500">Modèle imbriqué sérialisé en JSON.</p>
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs leading-5 text-slate-100"><code>{inlineData}</code></pre>
        </article>

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">AJAX demo</h2>
          <p className="mt-1 text-sm text-slate-500">Le chargement AJAX Gull nécessite un fournisseur de données.</p>
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-sm text-slate-500" role="status">Aucun fournisseur connecté; aucune requête n’est envoyée.</div>
        </article>

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">Lazy loading demo</h2>
          <p className="mt-1 text-sm text-slate-500">Le chargement différé Gull nécessite un fournisseur de données.</p>
          <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-sm text-slate-500" role="status">Aucun fournisseur connecté; aucune requête n’est envoyée.</div>
        </article>

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">Callback function data demo</h2>
          <p className="mb-3 mt-1 text-sm text-slate-500">Exemple local de fonction retournant le modèle neutre de Gull.</p>
          <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3 text-xs leading-5 text-slate-100"><code>{'function loadNodes() {\n  return [{ text: "Root node", children: [{ text: "Child node 1" }, { text: "Child node 2" }] }];\n}'}</code></pre>
        </article>

        <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <h2 className="text-base font-bold text-slate-800">Interaction and events demo</h2>
          <p className="mt-1 text-sm text-slate-500">Le bouton sélectionne le nœud indiqué, comme l’exemple d’événements Gull.</p>
          <button type="button" onClick={() => setHtmlSelected("child-1")} className="mt-3 min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">Sélectionner Child node 1</button>
          <p className="mt-3 text-sm text-slate-600" aria-live="polite">Nœud sélectionné dans l’exemple HTML : {htmlSelected === "child-1" ? "Child node 1" : htmlSelected === "child-2" ? "Child node 2" : "Root node"}</p>
        </article>
      </section>
    </div>
  );
}
