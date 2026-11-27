"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const demos = [
  { title: "Carrousel avec contrôles", controls: true },
  { title: "Carrousel avec indicateurs", controls: true, indicators: true },
  { title: "Carrousel avec légendes", controls: true, indicators: true, caption: true },
  { title: "Transition en fondu", controls: true, indicators: true, fade: true },
  { title: "Défilement automatique", controls: true, indicators: true, interval: 4000 },
  { title: "Pause au survol", controls: true, indicators: true, interval: 4000, pause: true },
  { title: "Défilement sans boucle", controls: true, indicators: true, wrap: false },
  { title: "Navigation au clavier", controls: true, indicators: true, keyboard: true },
];
const slides = ["Panneau un", "Panneau deux", "Panneau trois"];
const slideColors = ["from-violet-700 to-indigo-500", "from-sky-700 to-cyan-500", "from-emerald-700 to-teal-500"];

function CarouselDemo({ config, index }) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const wrap = config.wrap !== false;
  function move(direction) {
    const target = slide + direction;
    const nextSlide = wrap ? (target + slides.length) % slides.length : Math.max(0, Math.min(slides.length - 1, target));
    if (nextSlide === slide) return;
    setSlide(nextSlide);
    setAnnouncement(`Diapositive ${nextSlide + 1} sur ${slides.length} : ${slides[nextSlide]}`);
  }
  function selectSlide(nextSlide) {
    if (nextSlide === slide) return;
    setSlide(nextSlide);
    setAnnouncement(`Diapositive ${nextSlide + 1} sur ${slides.length} : ${slides[nextSlide]}`);
  }
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReducedMotion(media.matches);
    updateMotionPreference();
    media.addEventListener("change", updateMotionPreference);
    return () => media.removeEventListener("change", updateMotionPreference);
  }, []);
  useEffect(() => {
    if (!config.interval || reducedMotion || focusPaused || (config.pause && paused)) return undefined;
    const timer = window.setInterval(() => {
      setSlide((current) => wrap ? (current + 1) % slides.length : Math.min(slides.length - 1, current + 1));
    }, config.interval);
    return () => window.clearInterval(timer);
  }, [config.interval, config.pause, paused, focusPaused, reducedMotion, wrap]);
  return <section className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby={`carousel-title-${index}`}>
    <h2 id={`carousel-title-${index}`} className="mb-4 text-sm font-semibold text-slate-700">{config.title}</h2>
    <div aria-label={config.title} aria-roledescription="carrousel" tabIndex={config.keyboard ? 0 : undefined}
      onKeyDown={config.keyboard ? (event) => { if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); } if (event.key === "ArrowRight") { event.preventDefault(); move(1); } } : undefined}
      onFocusCapture={config.interval ? () => setFocusPaused(true) : undefined}
      onBlurCapture={config.interval ? (event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusPaused(false); } : undefined}
      onMouseEnter={config.pause ? () => setPaused(true) : undefined} onMouseLeave={config.pause ? () => setPaused(false) : undefined}
      className="relative min-w-0 overflow-hidden rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">
      <div key={slide} className={`flex min-h-48 items-center justify-center bg-gradient-to-br ${slideColors[slide]} px-8 py-10 text-center text-white ${config.fade ? "gull-carousel-fade" : ""}`} role="group" aria-roledescription="diapositive" aria-label={`${slide + 1} sur ${slides.length}`}>
        <div><p className="text-xl font-semibold">{slides[slide]}</p>{config.caption && <p className="mt-2 text-sm text-white/90">Légende de démonstration</p>}</div>
      </div>
      {config.controls && <>
        <button type="button" aria-label="Diapositive précédente" onClick={() => move(-1)} disabled={!wrap && slide === 0} className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white hover:bg-black/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40"><ChevronLeft size={20} aria-hidden="true" /></button>
        <button type="button" aria-label="Diapositive suivante" onClick={() => move(1)} disabled={!wrap && slide === slides.length - 1} className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/25 text-white hover:bg-black/45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40"><ChevronRight size={20} aria-hidden="true" /></button>
      </>}
    </div>
    {config.indicators && <div className="mt-3 flex justify-center gap-2" role="group" aria-label="Choisir une diapositive">{slides.map((name, i) => <button key={name} type="button" aria-label={`Afficher la diapositive ${i + 1}`} aria-current={slide === i ? "true" : undefined} onClick={() => selectSlide(i)} className={`size-3 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${slide === i ? "bg-violet-700" : "bg-slate-300"}`} />)}</div>}
    <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{announcement}</p>
    {config.pause && <p className="mt-2 text-center text-xs text-slate-500" aria-live="polite">{paused ? "Défilement en pause" : "Survolez pour mettre en pause"}</p>}
    {config.interval && <p className="mt-2 text-center text-xs text-slate-500">{reducedMotion ? "Défilement automatique désactivé selon votre préférence de mouvement réduit." : focusPaused ? "Défilement en pause pendant la navigation au clavier." : "Le défilement automatique s’arrête si le carrousel reçoit le focus."}</p>}
  </section>;
}

export function CarouselShowcase() {
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Présentation</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Carrousel</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">{demos.map((demo, index) => <CarouselDemo key={demo.title} config={demo} index={index} />)}</div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : carousel.html · panneaux abstraits, visuels produits de démonstration exclus</p>
  </main>;
}
