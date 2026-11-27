"use client";

import { Image, UsersRound } from "lucide-react";
import { useRef, useState } from "react";

const tabs = [
  { id: "timeline", label: "Activité" },
  { id: "about", label: "À propos" },
  { id: "friends", label: "Relations" },
  { id: "photos", label: "Photos" },
];

export function ProfileTabs({ user }) {
  const [activeTab, setActiveTab] = useState("timeline");
  const tabRefs = useRef([]);

  function selectTab(index) {
    const tab = tabs[index];
    setActiveTab(tab.id);
    tabRefs.current[index]?.focus();
  }

  function handleTabKeyDown(event, index) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab((index + 1) % tabs.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab((index + tabs.length - 1) % tabs.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(tabs.length - 1);
    }
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
      <div role="tablist" aria-label="Sections du profil" className="flex flex-wrap justify-center border-b border-slate-200 px-2 sm:px-5">
        {tabs.map(({ id, label }, index) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              ref={(element) => { tabRefs.current[index] = element; }}
              type="button"
              id={`profile-tab-${id}`}
              role="tab"
              aria-selected={selected}
              aria-controls={`profile-panel-${id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`min-h-12 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-600 sm:px-6 ${
                selected
                  ? "border-violet-600 text-violet-700"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div
        id={`profile-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`profile-tab-${activeTab}`}
        tabIndex={0}
        className="min-h-40 p-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 sm:p-7"
      >
        {activeTab === "timeline" && (
          <div className="mx-auto flex min-h-28 max-w-xl flex-col items-center justify-center text-center">
            <p className="font-semibold text-slate-700">Activité</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Aucune activité n’est disponible : aucune source d’activité n’est connectée.
            </p>
          </div>
        )}

        {activeTab === "about" && (
          <div>
            <h2 className="text-base font-semibold text-slate-700">Informations du compte</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Seules les informations fournies par la session authentifiée sont affichées ici.
            </p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["Nom", user?.name ?? "Non renseigné"],
                ["E-mail", user?.email ?? "Non renseigné"],
                ["Rôle", user?.role ?? "Non renseigné"],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
                  <dd className="mt-2 break-words text-sm font-medium text-slate-700">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-slate-500">
              La date de naissance, le lieu, la profession et les autres détails du profil ne sont pas disponibles.
            </p>
          </div>
        )}

        {activeTab === "friends" && (
          <div className="mx-auto flex min-h-28 max-w-xl flex-col items-center justify-center text-center">
            <UsersRound size={24} className="text-slate-400" aria-hidden="true" />
            <p className="mt-3 font-semibold text-slate-700">Relations</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Aucune donnée de relation ou de contact n’est connectée.
            </p>
          </div>
        )}

        {activeTab === "photos" && (
          <div className="mx-auto flex min-h-28 max-w-xl flex-col items-center justify-center text-center">
            <Image size={24} className="text-slate-400" aria-hidden="true" />
            <p className="mt-3 font-semibold text-slate-700">Photos</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Aucune collection de photos de profil n’est connectée.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
