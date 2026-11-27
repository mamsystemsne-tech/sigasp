"use client";

import { useRef, useState } from "react";
import { formatPattern, getMaskedCaretPosition } from "@/lib/forms/input-masks";

const isbnHyphenPattern = [/\d/, /\d/, /\d/, "-", /\d/, /\d/, "-", /\d/, /\d/, /\d/, "-", /\d/, /\d/, /\d/, /\d/, "-", /\d/];
const isbnSpacePattern = [/\d/, /\d/, /\d/, " ", /\d/, /\d/, " ", /\d/, /\d/, /\d/, " ", /\d/, /\d/, /\d/, /\d/, " ", /\d/];
const isbnSlashPattern = [/\d/, /\d/, /\d/, "/", /\d/, /\d/, "/", /\d/, /\d/, /\d/, "/", /\d/, /\d/, /\d/, /\d/, "/", /\d/];
const gullPhonePattern = ["(", /[1-9]/, /\d/, /\d/, ")", " ", /\d/, /\d/, /\d/, "-", /\d/, /\d/, /\d/, /\d/];
const usDatePattern = [/\d/, /\d/, "/", /\d/, /\d/, "/", /\d/, /\d/, /\d/, /\d/];
const localPhonePattern = [/\d/, /\d/, " ", /\d/, /\d/, /\d/, " ", /\d/, /\d/, " ", /\d/, /\d/, /\d/];
const localDatePattern = [/\d/, /\d/, "/", /\d/, /\d/, "/", /\d/, /\d/, /\d/, /\d/];

function MaskedField({ id, label, mask, placeholder, autoComplete = "off" }) {
  const [value, setValue] = useState("");
  const inputRef = useRef(null);

  function updateMaskedValue(event) {
    const input = event.currentTarget;
    const digitsBeforeCaret = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, "").length;
    const nextValue = formatPattern(input.value, mask);
    setValue(nextValue);
    requestAnimationFrame(() => {
      const position = getMaskedCaretPosition(nextValue, digitsBeforeCaret);
      inputRef.current?.setSelectionRange(position, position);
    });
  }

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-600">{label}</label>
      <input
        id={id}
        ref={inputRef}
        autoComplete={autoComplete}
        inputMode="numeric"
        onChange={updateMaskedValue}
        placeholder={placeholder}
        value={value}
        className="min-h-11 w-full rounded-md border border-slate-200 px-3.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
      />
    </div>
  );
}

export function InputMaskPage() {

  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Masques de saisie</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Démonstration locale : le formatage ne valide pas les valeurs et aucune donnée n’est envoyée. Le champ de carte bancaire et l’envoi fictif Gull sont volontairement omis.
      </aside>

      <section aria-labelledby="isbn-masks-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <h2 id="isbn-masks-title" className="mb-5 text-[15px] font-semibold text-slate-700">ISBN</h2>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <MaskedField id="isbn-hyphen" label="ISBN 1" mask={isbnHyphenPattern} placeholder="999-99-999-9999-9" />
          <MaskedField id="isbn-space" label="ISBN 2" mask={isbnSpacePattern} placeholder="999 99 999 9999 9" />
          <MaskedField id="isbn-slash" label="ISBN 3" mask={isbnSlashPattern} placeholder="999/99/999/9999/9" />
        </div>
      </section>

      <section aria-labelledby="phone-masks-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <h2 id="phone-masks-title" className="mb-5 text-[15px] font-semibold text-slate-700">Téléphones</h2>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <MaskedField id="masked-phone-us" label="Téléphone (format Gull)" mask={gullPhonePattern} placeholder="(323) 323-4324" autoComplete="tel" />
          <MaskedField id="masked-phone-local" label="Téléphone (format local)" mask={localPhonePattern} placeholder="01 234 56 789" autoComplete="tel" />
        </div>
      </section>

      <section aria-labelledby="date-masks-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <h2 id="date-masks-title" className="mb-5 text-[15px] font-semibold text-slate-700">Dates</h2>
        <div className="grid min-w-0 gap-5 md:grid-cols-2">
          <MaskedField id="masked-date-us" label="Date (MM/JJ/AAAA)" mask={usDatePattern} placeholder="MM/JJ/AAAA" />
          <MaskedField id="masked-date-local" label="Date (JJ/MM/AAAA)" mask={localDatePattern} placeholder="JJ/MM/AAAA" />
        </div>
      </section>
    </main>
  );
}
