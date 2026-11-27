const palettes = [
  ["Primaire", "bg-violet-700"], ["Secondaire", "bg-slate-600"], ["Succès", "bg-emerald-600"],
  ["Danger", "bg-rose-600"], ["Avertissement", "bg-amber-400"], ["Information", "bg-sky-600"],
];

const colorScales = [
  ["Violet", ["#ccb3e6", "#b38cd9", "#9966cc", "#8040bf", "#663399", "#4d2673", "#331a4d", "#1a0d26", "#000000"]],
  ["Jaune", ["#fff4d3", "#ffe7a0", "#ffdb6d", "#ffce3a", "#ffc107", "#d39e00", "#a07800", "#6d5200", "#3a2c00"]],
  ["Indigo", ["#d1d6ef", "#abb4e2", "#8591d5", "#606fc7", "#3f51b5", "#32408f", "#252f69", "#171e44", "#0a0d1e"]],
  ["Rouge", ["#fff8f7", "#fccbc7", "#f99d97", "#f77066", "#f44336", "#ea1c0d", "#ba160a", "#891008", "#590b05"]],
  ["Rose", ["#f4d3de", "#eba9c0", "#e180a2", "#d75784", "#cb3066", "#a22651", "#791c3d", "#4f1328", "#260913"]],
  ["Orange", ["#fcebdc", "#f7cfae", "#f2b480", "#ee9851", "#e97d23", "#c56414", "#974d0f", "#69350a", "#3a1e06"]],
  ["Vert", ["#d9eeda", "#b5dfb7", "#92cf94", "#6ec071", "#4caf50", "#3d8b40", "#2d682f", "#1e441f", "#0e210f"]],
  ["Sarcelle", ["#c0f5e5", "#94eed3", "#68e7c1", "#3ce0af", "#20c997", "#199d76", "#127155", "#0b4534", "#041913"]],
  ["Cyan", ["#e6b5ee", "#d88be5", "#ca61dc", "#bc37d3", "#9c27b0", "#771e86", "#52145d", "#2d0b33", "#080209"]],
  ["Gris", ["#d6d2da", "#bdb6c3", "#a39aac", "#8a7e95", "#70657b", "#574e5f", "#3d3743", "#242027", "#0a090b"]],
];

const gullTextColors = [
  ["primary", "#663399"], ["secondary", "#52495a"], ["success", "#4caf50"],
  ["danger", "#f44336"], ["warning", "#ffc107"], ["info", "#003473"],
  ["light", "#bbbbbb"], ["dark", "#47404f"], ["muted", "#70657b"], ["white", "#ffffff"],
];

const gullBackgroundColors = [
  ["primary", "#663399", "#ffffff"], ["secondary", "#52495a", "#ffffff"],
  ["success", "#4caf50", "#ffffff"], ["danger", "#f44336", "#ffffff"],
  ["warning", "#ffc107", "#212529"], ["info", "#003473", "#ffffff"],
  ["light", "#bbbbbb", "#47404f"], ["dark", "#47404f", "#ffffff"], ["white", "#ffffff", "#47404f"],
];

const pages = {
  typography: { title: "Typographie", source: "typography.html" },
  colors: { title: "Couleurs", source: "b4.colors.html" },
  display: { title: "Utilitaires d’affichage", source: "b4.display.html" },
  flex: { title: "Utilitaires Flex", source: "b4.flex.html" },
};

function Panel({ title, children }) {
  return <section className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2>{children}
  </section>;
}

function TypographySamples() {
  const headingSizes = ["text-4xl", "text-3xl", "text-2xl", "text-xl", "text-lg", "text-base"];
  const headingTones = ["text-violet-700", "text-slate-600", "text-emerald-700", "text-rose-700", "text-amber-700", "text-sky-700"];
  const weights = ["font-normal", "font-bold", "font-extrabold", "font-black", "uppercase tracking-wide"];
  const stateTones = ["text-emerald-700", "text-amber-700", "text-sky-700", "text-rose-700", "text-violet-700"];
  const stateLinkColors = ["#287c2d", "#a16207", "#0369a1", "#be123c", "#663399"];
  const stateNames = ["Succès", "Avertissement", "Information", "Danger", "Primaire"];
  const displaySizes = ["text-6xl lg:text-8xl", "text-5xl lg:text-7xl", "text-4xl lg:text-6xl"];

  return <div className="grid min-w-0 gap-5 lg:grid-cols-2">
    <div className="space-y-5">
      <Panel title="Headings">
        <div className="space-y-3">
          <p className="text-xs leading-5 text-slate-600">Aperçu des six niveaux de titre HTML, de h1 à h6.</p>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <div className="space-y-3" aria-label="Titres par taille">
              {headingSizes.map((size, index) => <p key={size} aria-hidden="true" className={`break-words font-semibold leading-tight text-slate-700 ${size}`}>h{index + 1}. Heading {index + 1}</p>)}
            </div>
            <div className="space-y-3" aria-label="Titres par couleur">
              {headingTones.map((tone, index) => <p key={tone} aria-hidden="true" className={`break-words font-semibold leading-tight ${headingSizes[index]} ${tone}`}>h{index + 1}. Heading {index + 1}</p>)}
            </div>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs leading-5 text-slate-600">Un sous-titre peut accompagner un titre principal.</p>
            <p className="text-2xl font-semibold leading-tight text-slate-700">Fancy display heading <span className="text-base font-normal text-slate-400">With faded secondary text</span></p>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs leading-5 text-slate-600">Styles de titre d’affichage, du plus grand au plus compact.</p>
            <div className="space-y-1">
              {displaySizes.map((size, index) => <p key={size} className={`break-words font-light leading-tight text-slate-700 ${size}`}>Display {index + 1}</p>)}
            </div>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs leading-5 text-slate-600">Le style lead met un paragraphe en évidence.</p>
            <p className="text-lg leading-7 text-slate-600">Vivamus sagittis lacus vel augue laoreet rutrum faucibus dolor auctor. Duis mollis, est non commodo luctus.</p>
          </div>
        </div>
      </Panel>

      <Panel title="General">
        <div className="space-y-5 text-sm leading-6 text-slate-700">
          <p className="text-xs text-slate-600">Styles des éléments de texte HTML courants :</p>
          <div className="space-y-2">
            <p>Use the mark tag to <mark className="rounded bg-amber-100 px-1">highlight</mark> text.</p>
            <p><del>This line of text is meant to be treated as deleted text.</del></p>
            <p><s>This line of text is meant to be treated as no longer accurate.</s></p>
            <p><ins>This line of text is meant to be treated as an addition to the document.</ins></p>
            <p><u>This line of text will render as underlined.</u></p>
            <p><small>This line of text is meant to be treated as fine print.</small></p>
            <p><strong>This line rendered as bold text.</strong></p>
            <p><em>This line rendered as italicized text.</em></p>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-2 text-xs text-slate-600">Abréviations avec une définition accessible au survol :</p>
            <p><abbr title="attribute" className="cursor-help underline decoration-dotted underline-offset-2">attr</abbr></p>
            <p><abbr title="HyperText Markup Language" className="cursor-help underline decoration-dotted underline-offset-2">HTML</abbr></p>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs text-slate-600">Citations de blocs de texte :</p>
            {[1, 2].map((item) => <blockquote key={item} className="mb-4 border-l-2 border-violet-200 pl-4 text-slate-600">
              <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer posuere erat a ante.</p>
              <footer className="mt-2 text-xs text-slate-500">Exemple de citation · <cite>Source</cite></footer>
            </blockquote>)}
          </div>
        </div>
      </Panel>
    </div>

    <div className="space-y-5">
      <Panel title="Text">
        <p className="mb-3 text-xs text-slate-600">Exemples de graisse et de casse :</p>
        <div className="space-y-2">
          {weights.map((weight, index) => <p key={weight} className={`text-sm text-slate-700 ${weight}`}>{["Example Text", "Example Bold Text", "Example Bolder Text", "Example Boldest Text", "Example Uppercase Text"][index]}</p>)}
        </div>
        <p className="mb-3 mt-6 border-t border-slate-100 pt-4 text-xs text-slate-600">Couleurs d’état :</p>
        <div className="space-y-2">
          {stateTones.map((tone, index) => <p key={tone} className={`text-sm font-medium ${tone}`}>{stateNames[index]} state text</p>)}
        </div>
      </Panel>

      <Panel title="Link">
        <p className="mb-3 text-xs text-slate-600">Exemples de lien et de graisse :</p>
        <div className="space-y-2">
          {weights.map((weight, index) => <p key={weight}><a href="/uikits/typography" style={{ color: "#663399" }} className={`text-sm underline decoration-transparent underline-offset-2 hover:decoration-current focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-violet-700 ${weight}`}>{["Example Text", "Example Bold Text", "Example Bolder Text", "Example Boldest Text", "Example Uppercase Text"][index]}</a></p>)}
        </div>
        <p className="mb-3 mt-6 border-t border-slate-100 pt-4 text-xs text-slate-600">Couleurs d’état :</p>
        <div className="space-y-2">
          {stateTones.map((tone, index) => <p key={tone}><a href="/uikits/typography" style={{ color: stateLinkColors[index] }} className={`text-sm font-medium underline decoration-transparent underline-offset-2 hover:decoration-current focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-violet-700 ${tone}`}>{stateNames[index]} state text</a></p>)}
        </div>
      </Panel>

      <Panel title="Divider">
        <div className="flex items-center gap-4 py-2 text-sm text-slate-500" aria-label="Séparateur avec le texte or">
          <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
          <span>or</span>
          <span aria-hidden="true" className="h-px flex-1 bg-slate-200" />
        </div>
      </Panel>
    </div>
  </div>;
}

function ColorSamples() {
  return <div className="space-y-6">
    <section aria-labelledby="text-colors-heading">
      <h3 id="text-colors-heading" className="mb-3 text-sm font-semibold text-slate-700">Colors</h3>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2" aria-label="Exemples de couleurs de texte Bootstrap">
        {gullTextColors.map(([name, color]) => <p key={name} className="rounded-sm px-2 py-1 text-sm" style={{ color, ...(name === "light" || name === "white" ? { backgroundColor: "#47404f" } : {}) }}>.text-{name}</p>)}
      </div>
    </section>
    <section aria-labelledby="link-colors-heading">
      <h3 id="link-colors-heading" className="mb-2 text-sm font-semibold text-slate-700">Link Colors</h3>
      <p className="mb-3 text-sm leading-6 text-slate-600">Contextual text colors also apply to links. The <code>.text-white</code> and <code>.text-muted</code> classes do not add link styling.</p>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2" aria-label="Exemples de liens colorés">
        {gullTextColors.map(([name, color]) => <p key={name}><a href="/uikits/colors#link-colors-heading" className="rounded-sm text-sm underline decoration-transparent underline-offset-2 hover:decoration-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" style={{ color, ...(name === "light" || name === "white" ? { backgroundColor: "#47404f", padding: "0.25rem" } : {}) }}>{name[0].toUpperCase() + name.slice(1)} link</a></p>)}
      </div>
    </section>
    <section aria-labelledby="background-colors-heading">
      <h3 id="background-colors-heading" className="mb-2 text-sm font-semibold text-slate-700">Background Colors</h3>
      <p className="mb-3 text-sm leading-6 text-slate-600">Background utilities set the fill only. Add a text color utility when contrast needs to change.</p>
      <div className="space-y-2" aria-label="Exemples de couleurs de fond">
        {gullBackgroundColors.map(([name, backgroundColor, color]) => <div key={name} className="rounded-sm px-3 py-2 text-sm" style={{ backgroundColor, color }}>.bg-{name}</div>)}
      </div>
    </section>
    <section aria-labelledby="semantic-colors-heading">
      <h3 id="semantic-colors-heading" className="mb-3 text-sm font-semibold text-slate-700">Couleurs sémantiques</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {palettes.map(([label, color]) => <div key={label} className={`flex min-h-20 items-end rounded p-3 text-sm font-semibold text-white ${color}`}>{label}</div>)}
        <div className="col-span-2 rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 sm:col-span-3">Fond neutre · texte contrasté</div>
      </div>
    </section>
    <section aria-labelledby="gull-color-scales-heading">
      <h3 id="gull-color-scales-heading" className="mb-3 text-sm font-semibold text-slate-700">Nuances Gull</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {colorScales.map(([label, colors]) => <div key={label} className="min-w-0 rounded border border-slate-200 p-3">
          <h4 className="mb-2 text-xs font-semibold text-slate-600">{label}</h4>
          <ol className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-3 2xl:grid-cols-5" aria-label={`Nuances ${label}`}>
            {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((shade, index) => <li key={shade} className="min-w-0">
              <div className="h-10 rounded" style={{ backgroundColor: colors[index] }} aria-hidden="true" />
              <span className="mt-1 block text-center text-[11px] text-slate-600">{shade}</span>
            </li>)}
          </ol>
        </div>)}
      </div>
    </section>
  </div>;
}

function DisplaySamples() {
  const visibilityRows = [
    ["Hidden on all", ".d-none"], ["Hidden only on xs", ".d-none .d-sm-block"],
    ["Hidden only on sm", ".d-sm-none .d-md-block"], ["Hidden only on md", ".d-md-none .d-lg-block"],
    ["Hidden only on lg", ".d-lg-none .d-xl-block"], ["Hidden only on xl", ".d-xl-none"],
    ["Visible on all", ".d-block"], ["Visible on xs", ".d-block .d-sm-none"],
    ["Visible only on sm", ".d-none .d-sm-block .d-md-none"],
    ["Visible only on md", ".d-none .d-md-block .d-lg-none"],
    ["Visible only on lg", ".d-none .d-lg-block .d-xl-none"], ["Visible only on xl", ".d-none .d-xl-block"],
  ];
  const printUtilities = [".d-print-none", ".d-print-inline", ".d-print-inline-block", ".d-print-block", ".d-print-table", ".d-print-table-row", ".d-print-table-cell", ".d-print-flex", ".d-print-inline-flex"];

  return <div className="space-y-6 text-sm text-slate-600">
    <Panel title="Display">
    <section aria-labelledby="display-features-heading">
      <h3 id="display-features-heading" className="mb-2 text-base font-semibold text-slate-800">Display Features</h3>
      <p className="mb-4 leading-6">Quickly and responsively toggle the display value of components and more with Bootstrap display utilities. Includes support for common values and print display helpers.</p>
      <h3 className="mb-2 text-base font-semibold text-slate-800">How it works</h3>
      <p className="leading-6">Change the display property with responsive utility classes. Classes can be combined to show or hide content at different screen sizes.</p>
    </section>
    <section aria-labelledby="display-examples-heading">
      <h3 id="display-examples-heading" className="mb-3 text-base font-semibold text-slate-800">Examples</h3>
      <div className="flex flex-wrap gap-2">
        <span className="rounded bg-violet-700 px-3 py-2 text-white">d-inline-primary</span>
        <span className="rounded bg-slate-800 px-3 py-2 text-white">d-inline-dark</span>
      </div>
      <pre className="mt-3 overflow-x-auto rounded bg-slate-100 p-3 text-xs leading-5 text-slate-700"><code>{'<div class="d-inline p-2 bg-primary text-white">.d-inline-primary</div>\n<div class="d-inline p-2 bg-dark text-white">.d-inline-dark</div>'}</code></pre>
      <div className="mt-4 space-y-2">
        <div className="rounded bg-violet-700 px-3 py-2 text-white">d-block-primary</div>
        <div className="rounded bg-slate-800 px-3 py-2 text-white">d-block-dark</div>
      </div>
      <pre className="mt-3 overflow-x-auto rounded bg-slate-100 p-3 text-xs leading-5 text-slate-700"><code>{'<div class="d-block p-2 bg-primary text-white">.d-block-primary</div>\n<div class="d-block p-2 bg-dark text-white">.d-block-dark</div>'}</code></pre>
    </section>
    <section aria-labelledby="hide-elements-heading">
      <h3 id="hide-elements-heading" className="mb-2 text-base font-semibold text-slate-800">Hiding elements</h3>
      <p className="mb-4 leading-6">Use <code>.d-none</code> or responsive <code>.d-*-none</code> utilities to hide content. Combine hide and display classes to show it only over a selected screen-size interval.</p>
      <div className="overflow-x-auto rounded border border-slate-200">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Gull responsive display utility classes by screen size</caption>
          <thead className="bg-slate-50 text-slate-700"><tr><th scope="col" className="border-b border-slate-200 px-3 py-2 font-semibold">Screen Size</th><th scope="col" className="border-b border-slate-200 px-3 py-2 font-semibold">Class</th></tr></thead>
          <tbody>{visibilityRows.map(([label, classes]) => <tr key={label} className="odd:bg-white even:bg-slate-50"><th scope="row" className="border-b border-slate-100 px-3 py-2 font-medium">{label}</th><td className="border-b border-slate-100 px-3 py-2"><code className="whitespace-nowrap text-xs">{classes}</code></td></tr>)}</tbody>
        </table>
      </div>
      <div className="mt-5">
        <h4 className="mb-2 font-semibold text-violet-800">hide on screens smaller than lg</h4>
        <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-xs leading-5 text-slate-700"><code>{'<div class="d-lg-none">hide on screens wider than lg</div>\n<div class="d-none d-lg-block">hide on screens smaller than lg</div>'}</code></pre>
      </div>
    </section>
    </Panel>
    <Panel title="Display In Print">
    <div>
      <p className="mb-4 leading-6">Change the display value when printing with print utilities. Print and screen display classes can be combined.</p>
      <ul className="divide-y divide-slate-100 rounded border border-slate-200" aria-label="Bootstrap print display utilities">
        {printUtilities.map((utility) => <li key={utility} className="px-3 py-2"><code>{utility}</code></li>)}
      </ul>
      <p className="mt-4 leading-6">Screen Only (Hide on print only)<br />Hide up to large on screen, but always show on print</p>
      <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-xs leading-5 text-slate-700"><code>{'<div class="d-print-none">Screen Only (Hide on print only)</div>\n<div class="d-none d-print-block">Print Only (Hide on screen only)</div>\n<div class="d-none d-lg-block d-print-block">Hide up to large on screen, but always show on print</div>'}</code></pre>
    </div>
    </Panel>
  </div>;
}

function FlexSamples() {
  const responsiveDisplay = [".d-flex", ".d-inline-flex", ".d-sm-flex", ".d-sm-inline-flex", ".d-md-flex", ".d-md-inline-flex", ".d-lg-flex", ".d-lg-inline-flex", ".d-xl-flex", ".d-xl-inline-flex"];
  const directionUtilities = ["", "sm-", "md-", "lg-", "xl-"].flatMap((breakpoint) => ["row", "row-reverse", "column", "column-reverse"].map((direction) => `.${breakpoint ? `flex-${breakpoint}` : "flex-"}${direction}`));
  const printUtilities = [".d-print-none", ".d-none .d-print-block", ".d-none .d-lg-block .d-print-block"];
  const itemColors = [["#663399", "#ffffff"], ["#4caf50", "#111827"], ["#f44336", "#111827"]];
  const items = (direction, reverse = false) => <div className={`flex gap-1 rounded p-2 ${direction} ${reverse ? "flex-row-reverse" : ""}`} style={{ backgroundColor: direction === "flex-col" || direction === "flex-col-reverse" ? "#663399" : "#47404f" }} aria-label={`${direction}${reverse ? " reverse" : ""} flex items`}>
    {itemColors.map(([backgroundColor, color], index) => <span key={backgroundColor} className="rounded px-3 py-2 text-xs font-medium" style={{ backgroundColor, color }}>Flex item {index + 1}</span>)}
  </div>;
  const code = (value) => <pre className="overflow-x-auto rounded bg-slate-100 p-3 text-xs leading-5 text-slate-700"><code>{value}</code></pre>;

  return <div className="space-y-6">
    <Panel title="Flex">
      <div className="space-y-5 text-sm text-slate-600">
        <section aria-labelledby="flex-features-heading">
          <h3 id="flex-features-heading" className="mb-2 text-base font-semibold text-slate-800">Flex Features</h3>
          <p className="mb-4 leading-6">Quickly manage layout, alignment, and sizing with responsive flexbox utilities. More complex layouts may need custom CSS.</p>
          <h3 className="mb-2 text-base font-semibold text-slate-800">Enable flex behaviors</h3>
          <p className="leading-6">Apply display utilities to create a flex container; its direct children become flex items. Add flex properties to adjust their layout.</p>
        </section>
        <section aria-labelledby="flex-containers-heading">
          <h3 id="flex-containers-heading" className="mb-3 text-base font-semibold text-slate-800">Flex containers</h3>
          <div className="space-y-3">
            <div className="rounded p-3 text-white" style={{ backgroundColor: "#663399" }}>I'm a flexbox container!</div>
            <div><span className="inline-flex rounded p-3 text-white" style={{ backgroundColor: "#47404f" }}>I'm an inline flexbox container!</span></div>
          </div>
          {code('<div class="d-flex p-2 bg-primary text-white">I\'m a flexbox container!</div>\n<div class="d-inline-flex p-2 bg-dark text-white">I\'m an inline flexbox container!</div>')}
        </section>
      </div>
    </Panel>
    <Panel title="Responsive flex utilities">
      <div className="space-y-6 text-sm text-slate-600">
        <section aria-labelledby="responsive-flex-display-heading">
          <h3 id="responsive-flex-display-heading" className="mb-2 text-base font-semibold text-slate-800">Responsive display</h3>
          <p className="mb-3 leading-6">Responsive variations are available for <code>.d-flex</code> and <code>.d-inline-flex</code>.</p>
          <ul className="divide-y divide-slate-100 rounded border border-slate-200" aria-label="Responsive flex display utilities">{responsiveDisplay.map((utility) => <li key={utility} className="px-3 py-2"><code>{utility}</code></li>)}</ul>
        </section>
        <section aria-labelledby="flex-direction-heading">
          <h3 id="flex-direction-heading" className="mb-2 text-base font-semibold text-slate-800">Direction</h3>
          <p className="mb-3 leading-6">Use row utilities for horizontal flow and column utilities for vertical flow; reverse variants start at the opposite end.</p>
          <div className="space-y-4">
            <div><h4 className="mb-2 font-medium text-slate-700">flex-row</h4>{items("flex-row")}</div>
            <div><h4 className="mb-2 font-medium text-slate-700">flex-row-reverse</h4>{items("flex-row", true)}</div>
            <div><h4 className="mb-2 font-medium text-slate-700">flex-column</h4>{items("flex-col")}</div>
            <div><h4 className="mb-2 font-medium text-slate-700">flex-column-reverse</h4>{items("flex-col-reverse")}</div>
          </div>
          {code('<div class="d-flex flex-row">Flex item 1 · Flex item 2 · Flex item 3</div>\n<div class="d-flex flex-row-reverse">Flex item 1 · Flex item 2 · Flex item 3</div>\n<div class="d-flex flex-column">Flex item 1 · Flex item 2 · Flex item 3</div>\n<div class="d-flex flex-column-reverse">Flex item 1 · Flex item 2 · Flex item 3</div>')}
        </section>
        <section aria-labelledby="responsive-direction-heading">
          <h3 id="responsive-direction-heading" className="mb-2 text-base font-semibold text-slate-800">Responsive direction utilities</h3>
          <ul className="grid grid-cols-1 gap-x-4 divide-y divide-slate-100 rounded border border-slate-200 sm:grid-cols-2" aria-label="Responsive flex direction utilities">{directionUtilities.map((utility) => <li key={utility} className="min-w-0 px-3 py-2"><code>{utility}</code></li>)}</ul>
        </section>
        <section aria-labelledby="flex-print-heading">
          <h3 id="flex-print-heading" className="mb-2 text-base font-semibold text-slate-800">Print utility examples</h3>
          <p className="mb-3 leading-6">Combine screen and print display classes when content should change on paper.</p>
          <ul className="divide-y divide-slate-100 rounded border border-slate-200" aria-label="Print and flex display utilities">{printUtilities.map((utility) => <li key={utility} className="px-3 py-2"><code>{utility}</code></li>)}</ul>
          {code('<div class="d-print-none">Screen Only (Hide on print only)</div>\n<div class="d-none d-print-block">Print Only (Hide on screen only)</div>\n<div class="d-none d-lg-block d-print-block">Show on print and at large screens</div>')}
        </section>
      </div>
    </Panel>
  </div>;
}

export function BootstrapReferencePage({ page }) {
  const config = pages[page];
  const Sample = { typography: TypographySamples, colors: ColorSamples, display: DisplaySamples, flex: FlexSamples }[page];
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Références HTML</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{config.title}</h1></header>
    {page === "typography" || page === "display" || page === "flex" ? <Sample /> : <Panel title={config.title}><Sample /></Panel>}
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : {config.source} · exemples visuels sans données métier</p>
  </main>;
}
