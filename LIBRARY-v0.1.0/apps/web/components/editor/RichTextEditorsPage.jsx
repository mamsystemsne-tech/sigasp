"use client";

import { useRef } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Code, Heading1, Heading2, IndentDecrease, IndentIncrease, Italic, List, ListOrdered, Quote, RemoveFormatting, Strikethrough, Subscript, Superscript, Underline } from "lucide-react";

const toolbarSets = {
  snow: [
    ["bold", Bold, "Gras"], ["italic", Italic, "Italique"], ["underline", Underline, "Souligné"], ["strikeThrough", Strikethrough, "Barré"],
    ["formatBlock", Heading1, "Titre 1", "h2"], ["formatBlock", Heading2, "Titre 2", "h3"],
    ["insertUnorderedList", List, "Liste à puces"], ["insertOrderedList", ListOrdered, "Liste numérotée"],
  ],
  bubble: [["bold", Bold, "Gras"], ["italic", Italic, "Italique"], ["underline", Underline, "Souligné"]],
  full: [
    ["bold", Bold, "Gras"], ["italic", Italic, "Italique"], ["underline", Underline, "Souligné"], ["strikeThrough", Strikethrough, "Barré"],
    ["superscript", Superscript, "Exposant"], ["subscript", Subscript, "Indice"],
    ["formatBlock", Heading1, "Titre", "h2"], ["formatBlock", Code, "Bloc de code", "pre"], ["formatBlock", Quote, "Citation", "blockquote"],
    ["insertUnorderedList", List, "Liste à puces"], ["insertOrderedList", ListOrdered, "Liste numérotée"],
    ["outdent", IndentDecrease, "Diminuer le retrait"], ["indent", IndentIncrease, "Augmenter le retrait"],
    ["justifyLeft", AlignLeft, "Aligner à gauche"], ["justifyCenter", AlignCenter, "Centrer"], ["justifyRight", AlignRight, "Aligner à droite"],
    ["removeFormat", RemoveFormatting, "Effacer le format"],
  ],
};

function EditorCard({ id, title, description, variant }) {
  const editorRef = useRef(null);
  const savedRange = useRef(null);
  const commands = toolbarSets[variant];

  function preserveSelection() {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode)) {
      savedRange.current = selection.getRangeAt(0).cloneRange();
    }
  }

  function runCommand(command, value) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (savedRange.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
    document.execCommand(command, false, value);
    savedRange.current = null;
  }

  function pastePlainText(event) {
    event.preventDefault();
    const plainText = event.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, plainText);
  }

  return (
    <section aria-labelledby={`${id}-title`} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 id={`${id}-title`} className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </header>
      <div role="toolbar" aria-label={`Mise en forme — ${title}`} className="flex flex-wrap gap-1 border-b border-slate-100 bg-slate-50 p-2">
        {commands.map(([command, Icon, label, value]) => (
          <button key={`${command}-${value ?? "default"}`} type="button" onMouseDown={preserveSelection} onClick={() => runCommand(command, value)} aria-label={label} title={label} className="inline-flex size-9 items-center justify-center rounded-md text-slate-600 hover:bg-white hover:text-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-700"><Icon size={17} aria-hidden="true" /></button>
        ))}
      </div>
      <div ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label={`Zone de texte — ${title}`} aria-multiline="true" data-placeholder="Commencez à écrire…" onPaste={pastePlainText} className="min-h-52 px-5 py-4 text-sm leading-7 text-slate-800 outline-none empty:before:pointer-events-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300" />
    </section>
  );
}

export function RichTextEditorsPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Composants / Éditeur</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Éditeurs de texte enrichi</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Trois variantes de mise en forme. Le contenu reste dans la page et n’est ni enregistré ni envoyé.</p>
      </header>
      <div className="space-y-5">
        <EditorCard id="editor-snow" title="Éditeur Snow" description="Barre compacte pour le formatage courant." variant="snow" />
        <EditorCard id="editor-bubble" title="Éditeur Bubble" description="Outils de base pour mettre le texte en forme." variant="bubble" />
        <EditorCard id="editor-full" title="Éditeur complet" description="Titres, citations, blocs de code, listes, alignement et retrait du format." variant="full" />
      </div>
      <p className="text-xs leading-5 text-slate-500">Le collage conserve le texte brut. Les images, vidéos, formules, liens externes, sauvegarde et synchronisation ne sont pas activés.</p>
    </main>
  );
}
