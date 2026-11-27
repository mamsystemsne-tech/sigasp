"use client";

import { useId, useState } from "react";

const marks = [0, 25, 50, 75, 100];
const palette = [
  { name: "Primary", color: "#663399" },
  { name: "Success", color: "#4caf50" },
  { name: "Info", color: "#003473" },
  { name: "Warning", color: "#ffc107" },
  { name: "Danger", color: "#f44336" },
  { name: "Custom", color: "#3FB8AF" },
];
const sizeVariants = [
  { name: "Extra large", track: 14, thumb: 28, color: "#663399" },
  { name: "Large", track: 12, thumb: 24, color: "#003473" },
  { name: "Default", track: 8, thumb: 20, color: "#ffc107" },
  { name: "Small", track: 6, thumb: 18, color: "#f44336" },
  { name: "Extra small", track: 3, thumb: 18, color: "#3FB8AF" },
];

function Panel({ title, description, children }) {
  return <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-5 border-b border-slate-100 pb-3">
      <h2 className="text-base font-semibold text-slate-700">{title}</h2>
      {description && <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>}
    </div>
    {children}
  </section>;
}

function RangeExample({ label, initial = 50, value: controlledValue, onValueChange, min = 0, max = 100, step = 1, color = "#663399", marks: tickMarks, size = {}, shape = "circle", direction = "ltr", format = (value) => value }) {
  const id = useId();
  const [internalValue, setInternalValue] = useState(initial);
  const value = controlledValue ?? internalValue;
  const formatted = format(value);
  return <div className="min-w-0 space-y-2">
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="min-w-0 text-sm text-slate-600">{label}</label>
      <output htmlFor={id} aria-live="polite" className="shrink-0 rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{formatted}</output>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(event) => {
        const nextValue = Number(event.target.value);
        setInternalValue(nextValue);
        onValueChange?.(nextValue);
      }}
      aria-valuetext={`${formatted}`}
      dir={direction}
      className="library-range"
      style={{
        "--range-color": color,
        "--range-fill": `${((value - min) / (max - min)) * 100}%`,
        "--range-track-size": `${size.track ?? 6}px`,
        "--range-thumb-size": `${size.thumb ?? 18}px`,
        "--range-thumb-radius": shape === "square" ? "3px" : "999px",
        "--range-thumb-border": shape === "circle" ? "2px solid white" : "0",
        "--range-thumb-shadow": shape === "circle" ? "0 1px 3px rgb(15 23 42 / 35%)" : "none",
      }}
      list={tickMarks ? `${id}-ticks` : undefined}
    />
    {tickMarks && <>
      <datalist id={`${id}-ticks`}>{tickMarks.map((mark) => <option key={mark} value={mark} />)}</datalist>
      <div role="group" aria-label={`Repères pour ${label}`} className="flex justify-between gap-1 px-1 text-[11px] text-slate-500">{tickMarks.map((mark) => <span key={mark}>{mark}</span>)}</div>
    </>}
  </div>;
}

function RangePair({ label = "Plage sélectionnée", color = "#663399", min = 2000, max = 10000 }) {
  const [low, setLow] = useState(Math.round(min + (max - min) * 0.25));
  const [high, setHigh] = useState(Math.round(min + (max - min) * 0.75));
  const updateLow = (value) => setLow(Math.min(Number(value), high - 1));
  const updateHigh = (value) => setHigh(Math.max(Number(value), low + 1));
  return <fieldset className="min-w-0 space-y-4">
    <legend className="text-sm font-medium text-slate-700">{label}</legend>
    <p className="text-sm text-slate-600">Valeurs : <output aria-live="polite" className="font-semibold text-slate-800">{low} – {high}</output></p>
    <div className="space-y-4">
      <RangeExample label="Minimum de la plage" value={low} onValueChange={updateLow} min={min} max={high - 1} color={color} />
      <RangeExample label="Maximum de la plage" value={high} onValueChange={updateHigh} min={low + 1} max={max} color={color} />
    </div>
    <p className="text-xs leading-5 text-slate-500">Les deux curseurs gardent une valeur distincte et ne peuvent pas se croiser.</p>
  </fieldset>;
}

function ConstrainedRangePair() {
  const [values, setValues] = useState([20, 40, 60, 80]);
  function update(index, value) {
    setValues((current) => current.map((item, itemIndex) => itemIndex === index ? Number(value) : item));
  }
  return <fieldset className="space-y-4">
    <legend className="text-sm font-medium text-slate-700">Quatre poignées ordonnées</legend>
    <p className="text-sm text-slate-600">Valeurs : <output aria-live="polite" className="font-semibold text-slate-800">{values.join(" · ")}</output></p>
    <div className="space-y-4">
      {values.map((value, index) => <RangeExample
        key={index}
        label={`Poignée ${index + 1}`}
        value={value}
        min={index === 0 ? 0 : values[index - 1] + 1}
        max={index === values.length - 1 ? 100 : values[index + 1] - 1}
        color={index % 2 ? "#4caf50" : "#663399"}
        format={(nextValue) => `${nextValue} %`}
        onValueChange={(nextValue) => update(index, nextValue)}
      />)}
    </div>
  </fieldset>;
}

function NonLinearExamples() {
  const scaledValue = (percent) => Math.round(percent <= 30
    ? 2000 + (percent / 30) * 2000
    : percent <= 70
      ? 4000 + ((percent - 30) / 40) * 4000
      : 8000 + ((percent - 70) / 30) * 2000);
  return <div className="space-y-6">
    <RangeExample
      label="Échelle non linéaire : 2 000 à 10 000"
      initial={30}
      min={0}
      max={100}
      color="#663399"
      marks={marks}
      format={(value) => scaledValue(value).toLocaleString("fr-FR")}
    />
    <RangeExample
      label="Pas non linéaires : 0 à 10 000"
      initial={50}
      min={0}
      max={100}
      step={5}
      color="#003473"
      marks={[0, 10, 25, 50, 75, 100]}
      format={(value) => scaledValue(value).toLocaleString("fr-FR")}
    />
    <p className="text-xs leading-5 text-slate-500">La valeur du contrôle représente la position sur une échelle à trois segments (2 000 → 4 000 à 30 %, 4 000 → 8 000 à 70 %, puis 8 000 → 10 000). La valeur métier est affichée et annoncée.</p>
  </div>;
}

function HoverValueExample() {
  const [hovered, setHovered] = useState(null);
  const [value, setValue] = useState(20);
  return <div className="space-y-2">
    <div className="flex items-center justify-between gap-3">
      <label htmlFor="slider-hover-value" className="text-sm text-slate-600">Position survolée (souris ou stylet)</label>
      <output aria-live="polite" className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{hovered ?? value}</output>
    </div>
    <input id="slider-hover-value" aria-label="Valeur avec lecture au survol" type="range" min="0" max="100" value={value} onChange={(event) => setValue(Number(event.target.value))} onPointerMove={(event) => {
      if (event.pointerType === "touch") return;
      const bounds = event.currentTarget.getBoundingClientRect();
      const thumbSize = Number.parseFloat(getComputedStyle(event.currentTarget).getPropertyValue("--range-thumb-size")) || 18;
      const trackWidth = Math.max(1, bounds.width - thumbSize);
      const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left - thumbSize / 2) / trackWidth));
      setHovered(Math.round(ratio * 100));
    }} onPointerLeave={() => setHovered(null)} className="library-range" style={{ "--range-color": "#003473", "--range-fill": `${value}%` }} />
  </div>;
}

function VerticalRange({ label, initial, color, direction = "rtl" }) {
  const id = useId();
  const [value, setValue] = useState(initial);
  return <div className="flex min-w-0 flex-col items-center gap-2 rounded-md bg-slate-50 p-3">
    <label htmlFor={id} className="text-center text-xs font-medium text-slate-600">{label}</label>
    <output htmlFor={id} aria-live="polite" className="rounded bg-white px-2 py-1 text-xs font-semibold text-slate-700">{value}</output>
    <input id={id} type="range" min="0" max="100" value={value} onChange={(event) => setValue(Number(event.target.value))} aria-valuetext={`${value} sur 100`} className="library-range library-range-vertical" dir={direction} style={{ "--range-color": color, "--range-fill": `${value}%`, "--range-vertical-fill-direction": direction === "rtl" ? "to top" : "to bottom" }} />
  </div>;
}

export function SliderShowcase() {
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4">
      <p className="text-xs font-medium text-slate-400">UI Kit / Contrôles</p>
      <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Curseurs</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">Réglez les valeurs au pointeur ou au clavier. Ces exemples restent locaux et ne modifient aucune donnée enregistrée.</p>
    </header>

    <Panel title="Slider Values" description="Poignées simples ou multiples, limites, pas et échelles non linéaires.">
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <div className="space-y-7">
          <RangeExample label="Valeur entre 2 000 et 10 000" initial={4000} min={2000} max={10000} color="#663399" format={(value) => value.toLocaleString("fr-FR")} />
          <RangePair label="Intervalle à deux poignées" />
          <RangeExample label="Pas de 1 000" initial={4000} min={2000} max={10000} step={1000} color="#4caf50" marks={[2000, 4000, 6000, 8000, 10000]} format={(value) => value.toLocaleString("fr-FR")} />
        </div>
        <div className="space-y-7">
          <ConstrainedRangePair />
          <NonLinearExamples />
        </div>
      </div>
    </Panel>

    <Panel title="Slider Behaviour" description="Les contrôles natifs gèrent le clic, le glissement d’une poignée, le clavier et les pas sans script supplémentaire.">
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <div className="space-y-6">
          <RangeExample label="Tap et déplacement (20 à 80)" initial={40} min={20} max={80} color="#663399" marks={[20, 40, 60, 80]} />
          <RangeExample label="Snap par pas de 10" initial={40} min={0} max={100} step={10} color="#4caf50" marks={marks} />
          <HoverValueExample />
        </div>
        <div className="space-y-4">
          <RangePair label="Deux poignées indépendantes" min={20} max={80} color="#003473" />
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">Le déplacement natif de la plage entière (« drag-fixed »), le glissement direct de la zone connectée et les combinaisons noUiSlider ne sont pas fournis par un seul input HTML. Les deux poignées restent accessibles séparément au clavier.</p>
        </div>
      </div>
    </Panel>

    <Panel title="Scale / Pips" description="Repères explicites sous le curseur : par intervalle, par positions, par nombre et par valeurs.">
      <div className="grid min-w-0 gap-x-8 gap-y-7 lg:grid-cols-2">
        <RangeExample label="Intervalle, gauche vers droite" initial={0} color="#663399" marks={marks} />
        <RangeExample label="Intervalle, droite vers gauche" initial={0} color="#003473" direction="rtl" marks={marks} />
        <RangeExample label="Positions régulières" initial={25} color="#4caf50" marks={[0, 25, 50, 75, 100]} />
        <RangeExample label="Positions alignées sur les pas" initial={50} step={25} color="#ffc107" marks={[0, 25, 50, 75, 100]} />
        <RangeExample label="Compte de six repères" initial={40} color="#f44336" marks={[0, 20, 40, 60, 80, 100]} />
        <RangeExample label="Compte aligné sur les pas" initial={40} step={20} color="#e97d23" marks={[0, 20, 40, 60, 80, 100]} />
        <RangeExample label="Valeurs personnalisées" initial={50} color="#663399" marks={[0, 10, 45, 50, 70, 90, 100]} />
        <RangeExample label="Valeurs personnalisées par pas de 10" initial={50} step={10} color="#003473" marks={[0, 10, 40, 50, 70, 90, 100]} />
      </div>
    </Panel>

    <Panel title="Slider Colors - Handles" description="Couleurs Gull utilisées sur les poignées, avec une plage à deux valeurs.">
      <div className="grid min-w-0 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {palette.map(({ name, color }) => <RangePair key={name} label={name} color={color} min={10} max={80} />)}
      </div>
    </Panel>

    <Panel title="Slider Sizing" description="Cinq tailles Gull déclinées en poignée ronde, ronde pleine et carrée pleine.">
      <div className="space-y-7">
        {[
          { title: "Poignée standard", shape: "circle" },
          { title: "Cercle plein", shape: "filled" },
          { title: "Carré plein", shape: "square" },
        ].map(({ title, shape }) => <section key={title} aria-label={title} className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-600">{title}</h3>
          <div className="grid min-w-0 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {sizeVariants.map((size) => <RangeExample key={`${title}-${size.name}`} label={size.name} initial={40} min={10} max={80} color={size.color} size={size} shape={shape} />)}
          </div>
        </section>)}
      </div>
    </Panel>

    <Panel title="Vertical Sliders" description="Orientation verticale, valeurs natives et exemples de connexion visuelle à une borne.">
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {palette.slice(0, 5).map(({ name, color }, index) => <VerticalRange key={name} label={name} initial={(index + 1) * 10} color={color} />)}
      </div>
      <div className="mt-7 grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {[10, 20, 30, 40, 50].map((initial, index) => <VerticalRange key={`lower-${initial}`} label={`Connexion basse · ${initial}`} initial={initial} color={palette[index].color} />)}
        {[10, 30, 50, 70, 90].map((initial, index) => <VerticalRange key={`upper-${initial}`} label={`Connexion haute · ${initial}`} initial={initial} color={palette[index].color} direction="ltr" />)}
        {[10, 20, 40, 60, 70].map((initial, index) => <VerticalRange key={`tooltip-${initial}`} label={`Valeur / tooltip · ${initial}`} initial={initial} color={palette[index].color} direction="ltr" />)}
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">La valeur affichée joue le rôle de tooltip accessible. Les connexions colorées des exemples Gull sont remplacées par une lecture de valeur et une orientation natives.</p>
    </Panel>

    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Source Gull : nouislider.html et nuslider.script.js · LIBRARY emploie des contrôles natifs, sans runtime noUiSlider.</p>
  </main>;
}
