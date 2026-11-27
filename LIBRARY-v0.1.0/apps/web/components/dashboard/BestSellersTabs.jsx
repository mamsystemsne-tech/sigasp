"use client";

import { useId, useRef, useState } from "react";

const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" });
const amountFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const quantityFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });

function EmptyItems({ label }) {
  return <p className="rounded-sm bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">{label}</p>;
}

export function BestSellersTabs({ highlights }) {
  const id = useId();
  const tabRefs = useRef([]);
  const [selected, setSelected] = useState(0);
  const tabs = ["Latest", "Month"];

  function handleKeyDown(event) {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!direction) return;
    event.preventDefault();
    const next = (selected + direction + tabs.length) % tabs.length;
    setSelected(next);
    tabRefs.current[next]?.focus();
  }

  if (!highlights) return <EmptyItems label="Source de factures indisponible." />;

  return (
    <div>
      <div role="tablist" aria-label="Articles facturés" className="mb-4 flex gap-2 border-b border-slate-100">
        {tabs.map((tab, index) => (
          <button
            key={tab}
            ref={(element) => { tabRefs.current[index] = element; }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel`}
            aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => setSelected(index)}
            onKeyDown={handleKeyDown}
            className={`min-h-10 border-b-2 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${selected === index ? "border-violet-600 font-semibold text-violet-800" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            {tab}
          </button>
        ))}
      </div>
      <section id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${selected}`} tabIndex={0} className="min-h-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">
        {selected === 0 && (highlights.latest.length ? (
          <ul className="divide-y divide-slate-100">
            {highlights.latest.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-1 last:pb-1">
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium text-slate-700">{item.description}</p>
                  <p className="mt-1 text-xs text-slate-500">Facture {item.invoiceNumber} · {dateFormatter.format(new Date(item.issuedOn))}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums text-slate-700">{amountFormatter.format(Number(item.revenue))}</p>
                  <p className="mt-1 text-xs text-slate-500">Qté {quantityFormatter.format(Number(item.quantity))}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyItems label="Aucune ligne de facture payée récente." />)}
        {selected === 1 && (
          <>
            <p className="mb-2 text-xs text-slate-500">Classement par montant · {highlights.monthLabel}</p>
            {highlights.month.length ? (
              <ol className="divide-y divide-slate-100">
                {highlights.month.map((item, index) => (
                  <li key={item.description} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-50 text-xs font-semibold text-violet-700">{index + 1}</span>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-slate-700">{item.description}</p>
                        <p className="mt-1 text-xs text-slate-500">{quantityFormatter.format(Number(item.quantity))} unité(s) · {item.invoiceCount} facture(s)</p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-700">{amountFormatter.format(Number(item.revenue))}</p>
                  </li>
                ))}
              </ol>
            ) : <EmptyItems label="Aucune ligne de facture payée ce mois-ci." />}
          </>
        )}
      </section>
    </div>
  );
}
