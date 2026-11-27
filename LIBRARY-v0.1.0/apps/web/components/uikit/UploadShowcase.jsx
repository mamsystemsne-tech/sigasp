"use client";

import { useEffect, useId, useRef, useState } from "react";
import { FileUp, X } from "lucide-react";
import Image from "next/image";

const formats = (bytes) => bytes < 1024 ? `${bytes} o` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;

function UploadPanel({ title, multiple = true, maxFiles, maxSizeMb, imagesOnly = false, remove = false, button = false }) {
  const id = useId();
  const inputRef = useRef(null);
  const previewUrls = useRef(new Set());
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState("");
  useEffect(() => () => { for (const url of previewUrls.current) URL.revokeObjectURL(url); previewUrls.current.clear(); }, []);
  function addFiles(fileList) {
    const incoming = Array.from(fileList ?? []);
    const rejected = [];
    const accepted = incoming.filter((file) => {
      if (imagesOnly && !file.type.startsWith("image/")) { rejected.push(`${file.name} : format image requis.`); return false; }
      if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) { rejected.push(`${file.name} : dépasse la limite de ${maxSizeMb} Mo.`); return false; }
      return true;
    });
    const selected = multiple
      ? maxFiles ? accepted.slice(0, Math.max(0, maxFiles - files.length)) : accepted
      : accepted.slice(-1);
    const skipped = accepted.length - selected.length;
    if (skipped && maxFiles) rejected.push(`Maximum ${maxFiles} fichiers dans cette démonstration; ${skipped} ignoré${skipped > 1 ? "s" : ""}.`);
    if (!multiple && selected.length) files.forEach((item) => { if (item.preview) { URL.revokeObjectURL(item.preview); previewUrls.current.delete(item.preview); } });
    const additions = selected.map((file) => {
      const preview = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
      if (preview) previewUrls.current.add(preview);
      return { file, preview };
    });
    const next = multiple ? [...files, ...additions] : additions;
    setFiles(next);
    if (selected.length) rejected.push(`${selected.length} fichier${selected.length > 1 ? "s" : ""} sélectionné${selected.length > 1 ? "s" : ""}. Aucun transfert n’a eu lieu.`);
    setMessage(rejected.join(" "));
  }
  function removeFile(index) {
    const item = files[index];
    if (item?.preview) { URL.revokeObjectURL(item.preview); previewUrls.current.delete(item.preview); }
    setFiles(files.filter((_, i) => i !== index));
  }
  return <section className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="mb-3 text-sm font-semibold text-slate-700">{title}</h2>
    <label htmlFor={id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); addFiles(event.dataTransfer.files); }} className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-violet-400 hover:bg-violet-50 focus-within:outline focus-within:outline-2 focus-within:outline-violet-600">
      <FileUp size={24} className="text-violet-600" aria-hidden="true" />
      <span className="mt-2 text-sm font-semibold text-slate-700">{button ? "Choisir des fichiers" : "Choisir ou déposer des fichiers"}</span>
      <span className="mt-1 text-xs text-slate-500">Sélection locale au navigateur · aucun envoi</span>
      <input ref={inputRef} id={id} type="file" multiple={multiple} accept={imagesOnly ? "image/*" : undefined} onChange={(event) => { addFiles(event.target.files); event.target.value = ""; }} className="sr-only" />
    </label>
    {maxSizeMb || maxFiles || imagesOnly ? <p className="mt-2 text-xs text-slate-500">{[maxSizeMb && `Taille max. : ${maxSizeMb} Mo`, maxFiles && `Nombre max. : ${maxFiles}`, imagesOnly && "Images seulement"].filter(Boolean).join(" · ")} · limites de démonstration côté navigateur.</p> : null}
    <ul className="mt-3 space-y-2">{files.map(({ file, preview }, index) => <li key={`${file.name}-${index}`} className="flex min-w-0 items-center gap-3 rounded border border-slate-100 p-2">
      {preview ? <Image src={preview} alt="" width={48} height={48} unoptimized className="size-12 shrink-0 rounded object-cover" /> : <FileUp size={20} aria-hidden="true" className="shrink-0 text-slate-400" />}
      <span className="min-w-0 flex-1"><span className="block truncate text-sm text-slate-700">{file.name}</span><span className="text-xs text-slate-500">{formats(file.size)}</span></span>
      {remove && <button type="button" onClick={() => removeFile(index)} aria-label={`Retirer ${file.name}`} className="rounded p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600"><X size={16} aria-hidden="true" /></button>}
    </li>)}</ul>
    <p className="mt-2 min-h-5 text-xs text-slate-500" role="status" aria-live="polite">{message || (files.length ? `${files.length} fichier${files.length > 1 ? "s" : ""} dans la sélection locale.` : "Aucun fichier sélectionné.")}</p>
  </section>;
}

export function UploadShowcase() {
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Fichiers</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Sélection de fichiers</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <UploadPanel title="Sélection unique" multiple={false} maxFiles={1} />
      <UploadPanel title="Sélection multiple" maxSizeMb={1} />
      <UploadPanel title="Sélection par bouton" button />
      <UploadPanel title="Limite de taille et de fichiers" maxSizeMb={1} maxFiles={4} />
      <UploadPanel title="Formats image acceptés" maxSizeMb={1} imagesOnly />
      <UploadPanel title="Retrait de la sélection et aperçu local" maxSizeMb={1} remove />
    </div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : upload.html · les fichiers ne quittent pas cet écran</p>
  </main>;
}
