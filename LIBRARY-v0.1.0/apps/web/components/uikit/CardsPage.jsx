"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  CalendarDays,
  CircleUserRound,
  FileText,
  Layers3,
  MessageCircle,
  Settings2,
  Upload,
  UsersRound,
} from "lucide-react";

const iconBackgroundCards = [
  { label: "Entrées", icon: UsersRound },
  { label: "Documents", icon: FileText },
  { label: "Collections", icon: Layers3 },
  { label: "Activité", icon: CalendarDays },
];

const iconCards = [
  { label: "Import", icon: Upload },
  { label: "Préférences", icon: Settings2 },
  { label: "Notifications", icon: Bell },
];

const largeIconCards = [
  { label: "Élément A", icon: BookOpen },
  { label: "Élément B", icon: Settings2 },
  { label: "Élément C", icon: Bell },
];

const tabs = [
  { id: "simple", label: "Simple", description: "Carte de contenu simple : un en-tête, un corps et une hiérarchie lisible." },
  { id: "fancy", label: "Titre enrichi", description: "Carte avec un titre enrichi et du contenu complémentaire, sans donnée métier." },
  { id: "disabled", label: "Désactivé", description: "" },
];

const longImage = "/gull-assets/images/photo-long-3.jpg";
const wideImage = "/gull-assets/images/photo-wide-4.jpg";

export function CardsPage() {
  const [activeTab, setActiveTab] = useState("simple");
  const tabRefs = useRef([]);
  const availableTabs = tabs.filter((tab) => tab.id !== "disabled");

  function selectTab(index) {
    const tab = availableTabs[index];
    setActiveTab(tab.id);
    tabRefs.current[index]?.focus();
  }

  function handleTabKeyDown(event, index) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectTab((index + 1) % availableTabs.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectTab((index + availableTabs.length - 1) % availableTabs.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectTab(availableTabs.length - 1);
    }
  }

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Cartes</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Layers3 size={14} aria-hidden="true" />
          Modèles de cartes Gull
        </span>
      </header>

      <section aria-labelledby="icon-background-title">
        <h2 id="icon-background-title" className="sr-only">Icon background cards</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {iconBackgroundCards.map(({ label, icon: Icon }) => (
            <article key={label} className="flex min-h-32 items-center justify-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
              <span className="rounded-xl bg-violet-50 p-3 text-violet-700">
                <Icon size={24} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-medium text-slate-600">{label}</h3>
                <p className="mt-1 text-2xl font-semibold text-slate-800" aria-label="Aucune donnée connectée">—</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="text-base font-semibold text-slate-700">Cartes à icône</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {iconCards.map(({ label, icon: Icon }) => (
              <article key={label} className="flex min-h-32 flex-col items-center justify-center rounded-lg border border-slate-200 p-4 text-center">
                <Icon size={24} className="text-violet-700" aria-hidden="true" />
                <h3 className="mt-3 text-sm text-slate-600">{label}</h3>
                <p className="mt-1 text-xl font-semibold text-slate-800" aria-label="Aucune donnée connectée">—</p>
              </article>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {largeIconCards.map(({ label, icon: Icon }) => (
              <article key={label} className="flex min-h-28 flex-col items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
                <Icon size={27} className="text-slate-500" aria-hidden="true" />
                <h3 className="mt-2 text-sm font-semibold text-slate-700">{label}</h3>
              </article>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
            <h2 className="text-base font-semibold text-slate-700">Carte de profil</h2>
            <article className="mt-4 rounded-lg border border-slate-200 p-5 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <CircleUserRound size={30} aria-hidden="true" />
              </span>
              <h3 className="mt-3 font-semibold text-slate-800">Aperçu du profil</h3>
              <p className="text-sm text-slate-500">Modèle de carte générique</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">Exemple neutre, sans donnée personnelle ni commande de contact.</p>
              <div className="mt-4 flex justify-center gap-4 text-slate-400" aria-label="Exemples d’icônes sociales">
                <MessageCircle size={17} aria-hidden="true" />
                <UsersRound size={17} aria-hidden="true" />
                <CalendarDays size={17} aria-hidden="true" />
              </div>
            </article>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700">À la une</div>
            <div className="p-5">
              <h2 className="font-semibold text-slate-800">Titre de la carte</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Une carte présente un titre suivi d’une courte description.</p>
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <div role="tablist" aria-label="Exemples de contenu de carte" className="flex border-b border-slate-200 px-3 sm:px-5">
            {tabs.map(({ id, label }, index) => {
              const selected = activeTab === id;
              return (
                <button
                  key={id}
                  ref={(element) => { tabRefs.current[index] = element; }}
                  id={`cards-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`cards-panel-${id}`}
                  aria-disabled={id === "disabled" || undefined}
                  disabled={id === "disabled"}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveTab(id)}
                  onKeyDown={(event) => handleTabKeyDown(event, availableTabs.findIndex((tab) => tab.id === id))}
                  className={`min-h-12 border-b-2 px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 sm:px-4 ${selected ? "border-violet-700 text-violet-800" : "border-transparent text-slate-500"} ${id === "disabled" ? "cursor-not-allowed opacity-40" : "hover:text-slate-800"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {availableTabs.map(({ id, description }) => (
            <div
              key={id}
              id={`cards-panel-${id}`}
              role="tabpanel"
              aria-labelledby={`cards-tab-${id}`}
              hidden={activeTab !== id}
              className="min-h-40 p-5 text-sm leading-6 text-slate-600"
            >
              {description}
            </div>
          ))}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <article className="relative flex min-h-64 overflow-hidden rounded-xl bg-slate-950 text-white sm:col-span-2">
            <Image src={wideImage} alt="Chute d’eau au milieu d’un paysage rocheux enneigé" fill sizes="(max-width: 1280px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" aria-hidden="true" />
            <div className="relative mt-auto w-full p-5">
              <h2 className="text-lg font-semibold">Carte avec image en arrière-plan</h2>
              <p className="mt-1 text-sm text-white/85">Titre et contenu de présentation.</p>
            </div>
          </article>
          <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
            <div className="relative h-40">
              <Image src={longImage} alt="Cactus en pot dans une composition lumineuse" fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover object-[center_65%]" />
            </div>
            <div className="p-4">
              <h2 className="font-semibold text-slate-800">Carte avec image</h2>
              <p className="mt-1 text-sm text-slate-600">Texte placé sous l’image.</p>
            </div>
          </article>
          <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
            <div className="relative h-40">
              <Image src={wideImage} alt="Détail de cascade servant d’exemple de carte" fill sizes="(max-width: 640px) 100vw, 25vw" className="object-cover object-center" />
            </div>
            <div className="p-4">
              <h2 className="font-semibold text-slate-800">Carte avec image et liste</h2>
              <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-600">
                <li className="border-b border-slate-100 pb-2">Premier élément</li>
                <li className="border-b border-slate-100 pb-2">Deuxième élément</li>
                <li>Troisième élément</li>
              </ul>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
