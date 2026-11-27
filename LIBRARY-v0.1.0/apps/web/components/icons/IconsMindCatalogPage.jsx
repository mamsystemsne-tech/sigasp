"use client";

import {
  AppWindow, ArrowRight, Bike, CalendarDays, Camera, Cloud, CreditCard,
  Database, Download, FileText, Heart, Image, LockKeyhole, Mail, MapPin,
  MessageCircle, Play, Search, Settings, ShieldCheck, ShoppingCart, Trash2,
  Upload, UserRound,
} from "lucide-react";
import { useMemo, useState } from "react";
import { iconsmindGlyphs } from "@/lib/iconsmind/glyphs";
import { iconsmindLucideMappings } from "@/lib/iconsmind/lucide-mappings";

const adaptedIcons = [
  { glyph: "Add-Window", group: "Interface", Icon: AppWindow },
  { glyph: "Calendar", group: "Interface", Icon: CalendarDays },
  { glyph: "Gear", group: "Interface", Icon: Settings },
  { glyph: "File-Clipboard-File--Text", group: "Interface", Icon: FileText },
  { glyph: "Delete-File", group: "Interface", Icon: Trash2 },
  { glyph: "Mail", group: "Communication", Icon: Mail },
  { glyph: "Speach-Bubble-3", group: "Communication", Icon: MessageCircle },
  { glyph: "Add-User", group: "Communication", Icon: UserRound },
  { glyph: "Heart", group: "Communication", Icon: Heart },
  { glyph: "Add-Cart", group: "Commerce", Icon: ShoppingCart },
  { glyph: "Credit-Card", group: "Commerce", Icon: CreditCard },
  { glyph: "Cloud", group: "Cloud et données", Icon: Cloud },
  { glyph: "Data-Storage", group: "Cloud et données", Icon: Database },
  { glyph: "Download-from-Cloud", group: "Cloud et données", Icon: Download },
  { glyph: "Camera", group: "Média", Icon: Camera },
  { glyph: "File-Video", group: "Média", Icon: Play },
  { glyph: "Landscape", group: "Média", Icon: Image },
  { glyph: "Lock-2", group: "Sécurité", Icon: LockKeyhole },
  { glyph: "Security-Check", group: "Sécurité", Icon: ShieldCheck },
  { glyph: "Magnifi-Glass1", group: "Navigation", Icon: Search },
  { glyph: "Arrow-Forward", group: "Navigation", Icon: ArrowRight },
  { glyph: "Map-Marker", group: "Navigation", Icon: MapPin },
  { glyph: "Bicycle", group: "Transport", Icon: Bike },
  { glyph: "Upload", group: "Actions", Icon: Upload },
];

const adaptedIconsByGlyph = new Map(adaptedIcons.map((icon) => [icon.glyph, icon]));
const additionalIconsByGlyph = new Map(Object.entries(iconsmindLucideMappings));
const icons = iconsmindGlyphs.map((glyph) => {
  const adapted = adaptedIconsByGlyph.get(glyph);
  if (adapted) return { ...adapted, equivalent: true };
  const Icon = additionalIconsByGlyph.get(glyph);
  if (!Icon) throw new Error(`Missing Lucide substitute for Iconsmind glyph: ${glyph}`);
  return { glyph, group: "Autres références", Icon, equivalent: false };
});

const groupLabels = {
  Interface: "Interface",
  Communication: "Communication",
  Commerce: "Commerce",
  "Cloud et données": "Cloud et données",
  Média: "Média",
  Sécurité: "Sécurité",
  Navigation: "Navigation",
  Transport: "Transport",
  Actions: "Actions",
  "Autres références": "Autres références",
};

export function IconsMindCatalogPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => icons.filter(({ glyph, group }) => (
    `${glyph} ${group}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  )), [query]);

  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Icônes / Collection historique</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Catalogue Iconsmind</h1>
      </header>

      <section aria-labelledby="iconsmind-usage" className="rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <h2 id="iconsmind-usage" className="text-[15px] font-semibold text-slate-700">Remplacement des glyphes</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          La source Gull répertorie {icons.length} noms de glyphes. LIBRARY n’intègre pas la police Iconsmind : les {adaptedIcons.length} correspondances Lucide existantes sont conservées et les autres noms ont une substitution Lucide indicative, sans prétendre reproduire le glyphe original.
        </p>
        <code className="mt-3 block overflow-x-auto rounded-md bg-slate-50 p-3 text-xs text-violet-800">
          import &#123; ShoppingCart &#125; from &quot;lucide-react&quot;
        </code>
      </section>

      <section aria-labelledby="iconsmind-catalog" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="iconsmind-catalog" className="text-[15px] font-semibold text-slate-700">Inventaire des glyphes Gull</h2>
            <p className="mt-1 text-sm text-slate-500">{filtered.length} glyphe{filtered.length === 1 ? "" : "s"} référencé{filtered.length === 1 ? "" : "s"}</p>
          </div>
          <label className="block w-full text-sm font-medium text-slate-600 sm:max-w-sm" htmlFor="iconsmind-search">
            Rechercher un nom de glyphe
            <span className="relative mt-1.5 block">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                className="min-h-11 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
                id="iconsmind-search"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ex. Add-Cart"
                type="search"
                value={query}
              />
            </span>
          </label>
        </div>
        <div className="p-5">
          {filtered.length ? (
            <ul aria-label="Noms de glyphes Iconsmind" className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {filtered.map(({ glyph, group, Icon, equivalent }) => (
                <li className="min-w-0 list-none" key={glyph}>
                  <article className="flex min-h-24 min-w-0 flex-col items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-4 text-center">
                    <Icon aria-hidden="true" className="text-violet-700" size={22} strokeWidth={1.8} />
                    <span className="max-w-full break-all text-xs font-medium text-slate-700">{glyph}</span>
                    <span className="text-[11px] text-slate-500">{groupLabels[group]}</span>
                    <span className="text-[10px] text-slate-400">{equivalent ? "Équivalent indicatif" : "Substitution Lucide indicative"}</span>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md bg-slate-50 px-4 py-8 text-center text-sm text-slate-500" role="status">
              Aucun glyphe ne correspond à cette recherche.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
