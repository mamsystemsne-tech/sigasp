"use client";

import { useState } from "react";

export function LocalFilePicker({ id, prefix, suffix }) {
  const [fileName, setFileName] = useState("");
  const statusId = `${id}-status`;

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 flex-wrap items-stretch overflow-hidden rounded-md border border-slate-200">
        {prefix && <span className="flex shrink-0 items-center border-e border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">{prefix}</span>}
        <input
          aria-describedby={statusId}
          className="peer sr-only"
          id={id}
          onChange={(event) => setFileName(event.currentTarget.files?.[0]?.name ?? "")}
          type="file"
        />
        <label
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-2px] peer-focus-visible:outline-violet-700"
          htmlFor={id}
        >
          <span className="shrink-0 rounded border border-slate-200 bg-white px-2.5 py-1 font-medium">Choisir un fichier</span>
          <span className="min-w-0 truncate text-slate-500">{fileName || "Aucun fichier sélectionné"}</span>
        </label>
        {suffix && <span className="flex shrink-0 items-center border-s border-slate-200 bg-slate-50 px-3 text-sm text-slate-600">{suffix}</span>}
      </div>
      <p aria-live="polite" className="mt-1.5 text-xs text-slate-500" id={statusId}>
        {fileName ? `${fileName} sélectionné localement. Aucun téléversement effectué.` : "Sélection facultative ; le fichier ne quitte pas le navigateur."}
      </p>
    </div>
  );
}
