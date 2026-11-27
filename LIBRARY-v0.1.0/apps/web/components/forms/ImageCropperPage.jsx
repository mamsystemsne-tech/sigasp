"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, RotateCcw, RotateCw, Trash2 } from "lucide-react";
import { drawCropImage, drawCropPreview, getCropPositionAfterDrag, getCropPreviewTransform } from "../../lib/forms/image-crop.js";

export function ImageCropperPage() {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [croppedUrl, setCroppedUrl] = useState("");
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [cropX, setCropX] = useState(50);
  const [cropY, setCropY] = useState(50);
  const [cropSize, setCropSize] = useState(100);
  const [previewReady, setPreviewReady] = useState(false);
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const inputRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const previewImageRef = useRef(null);
  const dragRef = useRef(null);
  const frameResizeRef = useRef(null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl("");
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!croppedUrl) return undefined;
    return () => URL.revokeObjectURL(croppedUrl);
  }, [croppedUrl]);

  useEffect(() => {
    if (!previewUrl) {
      previewImageRef.current = null;
      setPreviewReady(false);
      return undefined;
    }

    let cancelled = false;
    setPreviewReady(false);
    const image = new window.Image();
    image.src = previewUrl;
    image.decode().then(() => {
      if (cancelled) return;
      previewImageRef.current = image;
      setPreviewReady(true);
    }).catch((cause) => {
      if (cancelled) return;
      if (!(cause instanceof Error)) throw cause;
      setError(`L’aperçu de l’image n’a pas pu être chargé : ${cause.message}`);
    });

    return () => {
      cancelled = true;
      previewImageRef.current = null;
    };
  }, [previewUrl]);

  useEffect(() => {
    const image = previewImageRef.current;
    const canvas = previewCanvasRef.current;
    const context = canvas?.getContext("2d");
    if (!previewReady || !image || !canvas || !context) return;
    drawCropPreview(context, image, canvas.width, cropSize, zoom, rotation, cropX, cropY);
  }, [previewUrl, previewReady, cropSize, zoom, rotation, cropX, cropY]);

  function handleFileChange(event) {
    const selectedFile = event.target.files?.[0];
    setError("");
    setCroppedUrl("");
    setZoom(100);
    setRotation(0);
    setCropX(50);
    setCropY(50);
    setCropSize(100);
    if (selectedFile && !selectedFile.type.startsWith("image/")) {
      setFile(null);
      setError("Sélectionnez un fichier image.");
      event.target.value = "";
      return;
    }
    setFile(selectedFile || null);
  }

  async function generateCrop() {
    if (!previewUrl) return;
    setIsGenerating(true);
    setError("");

    try {
      const image = new window.Image();
      image.src = previewUrl;
      await image.decode();

      const size = 100;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Le navigateur ne peut pas créer un canevas.");

      drawCropImage(context, image, size, zoom, rotation, cropX, cropY, cropSize / 100);

      const croppedBlob = await new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Le navigateur n’a pas produit le fichier recadré."));
        }, "image/png");
      });
      setCroppedUrl(URL.createObjectURL(croppedBlob));
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      setError(`Le recadrage n’a pas pu être généré : ${error.message}`);
    } finally {
      setIsGenerating(false);
    }
  }

  function handlePointerDown(event) {
    const image = previewImageRef.current;
    const canvas = previewCanvasRef.current;
    if (!image || !canvas) return;

    dragRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      cropX,
      cropY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    const drag = dragRef.current;
    const image = previewImageRef.current;
    const canvas = previewCanvasRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !image || !canvas) return;

    const bounds = canvas.getBoundingClientRect();
    const transform = getCropPreviewTransform(image.naturalWidth, image.naturalHeight, canvas.width, zoom, rotation, cropX, cropY, cropSize / 100);
    const scaleX = canvas.width / bounds.width;
    const scaleY = canvas.height / bounds.height;
    setCropX(getCropPositionAfterDrag(drag.cropX, (event.clientX - drag.clientX) * scaleX, transform.horizontalRange));
    setCropY(getCropPositionAfterDrag(drag.cropY, (event.clientY - drag.clientY) * scaleY, transform.verticalRange));
    setCroppedUrl("");
  }

  function handlePointerEnd(event) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function updateCropSize(value) {
    setCropSize(Math.min(100, Math.max(40, Number(value))));
    setCroppedUrl("");
  }

  function handleFrameResizePointerDown(event) {
    const canvas = previewCanvasRef.current;
    const bounds = canvas?.getBoundingClientRect();
    if (!file || !bounds || (event.pointerType === "mouse" && event.button !== 0)) return;

    frameResizeRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      cropSize,
      canvasWidth: bounds.width,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleFrameResizePointerMove(event) {
    const drag = frameResizeRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    const averageDelta = ((event.clientX - drag.clientX) + (event.clientY - drag.clientY)) / 2;
    const requestedSize = drag.cropSize + (averageDelta / drag.canvasWidth) * 100;
    updateCropSize(Math.round(requestedSize / 5) * 5);
  }

  function handleFrameResizePointerEnd(event) {
    if (frameResizeRef.current?.pointerId === event.pointerId) frameResizeRef.current = null;
  }

  function handleFrameResizeKeyDown(event) {
    const increments = { ArrowRight: 5, ArrowDown: 5, ArrowLeft: -5, ArrowUp: -5 };
    const increment = increments[event.key];
    if (event.key === "Home") {
      event.preventDefault();
      updateCropSize(40);
    } else if (event.key === "End") {
      event.preventDefault();
      updateCropSize(100);
    } else if (increment !== undefined) {
      event.preventDefault();
      updateCropSize(cropSize + increment);
    }
  }

  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Recadrage d’image</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Traitement local uniquement : l’image ne quitte pas votre navigateur. Ajustez et redimensionnez le cadre, puis générez un PNG carré de 100 × 100 pixels.
      </aside>

      <section className="grid min-w-0 gap-5 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div>
          <label htmlFor="local-image" className={`inline-flex min-h-11 items-center gap-2 rounded-md bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition focus-within:ring-2 focus-within:ring-violet-300 focus-within:ring-offset-2 ${isGenerating ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-violet-700"}`}>
            <ImagePlus size={17} aria-hidden="true" />
            Choisir une image
          </label>
          <input ref={inputRef} id="local-image" type="file" accept="image/*" disabled={isGenerating} onChange={handleFileChange} className="sr-only" />
          {error ? <p role="alert" className="mt-2 text-sm text-rose-700">{error}</p> : null}
        </div>

        <div role="region" aria-label={previewUrl ? "Zone d’aperçu et de cadrage de l’image" : "Aperçu d’image"} className="flex min-h-56 max-w-2xl items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
          {previewUrl ? (
            <div className="w-full">
              <div className="relative mx-auto aspect-square w-full max-w-[320px]">
                <canvas
                  ref={previewCanvasRef}
                  width={320}
                  height={320}
                  aria-hidden="true"
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  className="block h-full w-full touch-none cursor-grab rounded border border-slate-300 bg-slate-100 active:cursor-grabbing"
                />
                <button
                  type="button"
                  disabled={!file}
                  aria-label={`Redimensionner le cadre de recadrage : ${cropSize} %`}
                  onPointerDown={handleFrameResizePointerDown}
                  onPointerMove={handleFrameResizePointerMove}
                  onPointerUp={handleFrameResizePointerEnd}
                  onPointerCancel={handleFrameResizePointerEnd}
                  onKeyDown={handleFrameResizeKeyDown}
                  style={{ left: `${50 + cropSize / 2}%`, top: `${50 + cropSize / 2}%` }}
                  className="absolute z-10 size-5 -translate-x-1/2 -translate-y-1/2 touch-none cursor-nwse-resize rounded-full border-2 border-white bg-violet-700 shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed"
                />
              </div>
              <p className="mt-2 text-center text-sm text-slate-500">Faites glisser l’image pour la déplacer et la poignée diagonale pour redimensionner le cadre. Le curseur « Taille du cadre » est aussi réglable au clavier.</p>
            </div>
          ) : (
            <div className="text-center text-sm text-slate-500">
              <ImagePlus className="mx-auto text-slate-300" size={28} aria-hidden="true" />
              <p className="mt-2">Choisissez une image pour afficher son aperçu.</p>
            </div>
          )}
        </div>

        <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="image-zoom" className="mb-2 block text-sm font-medium text-slate-600">Zoom : {zoom}%</label>
            <input id="image-zoom" type="range" min="60" max="150" step="5" value={zoom} disabled={!file} onChange={(event) => { setZoom(Number(event.target.value)); setCroppedUrl(""); }} className="w-full accent-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
          <div>
            <label htmlFor="image-rotation" className="mb-2 block text-sm font-medium text-slate-600">Rotation : {rotation}°</label>
            <div className="flex items-center gap-3">
              <input id="image-rotation" type="range" min="-180" max="180" step="5" value={rotation} disabled={!file} onChange={(event) => { setRotation(Number(event.target.value)); setCroppedUrl(""); }} className="min-w-0 flex-1 accent-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50" />
              <RotateCw size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
            </div>
          </div>
          <div>
            <label htmlFor="crop-position-x" className="mb-2 block text-sm font-medium text-slate-600">Position horizontale : {cropX}%</label>
            <input id="crop-position-x" type="range" min="0" max="100" step="1" value={cropX} disabled={!file} onChange={(event) => { setCropX(Number(event.target.value)); setCroppedUrl(""); }} className="w-full accent-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
          <div>
            <label htmlFor="crop-position-y" className="mb-2 block text-sm font-medium text-slate-600">Position verticale : {cropY}%</label>
            <input id="crop-position-y" type="range" min="0" max="100" step="1" value={cropY} disabled={!file} onChange={(event) => { setCropY(Number(event.target.value)); setCroppedUrl(""); }} className="w-full accent-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="crop-frame-size" className="mb-2 block text-sm font-medium text-slate-600">Taille du cadre : {cropSize}%</label>
            <input id="crop-frame-size" type="range" min="40" max="100" step="5" value={cropSize} disabled={!file} onChange={(event) => updateCropSize(event.target.value)} aria-describedby="crop-frame-size-help" className="w-full accent-violet-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50" />
            <p id="crop-frame-size-help" className="mt-1 text-xs text-slate-500">Utilisez les flèches du clavier pour régler le cadre de 40 à 100 %.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!file || !previewUrl || isGenerating}
            aria-busy={isGenerating}
            onClick={generateCrop}
            className="inline-flex min-h-10 items-center gap-2 rounded-md bg-violet-700 px-3 py-2 text-sm font-medium text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? "Génération du recadrage…" : "Générer le recadrage carré"}
          </button>
          <button
            type="button"
            disabled={!file || (zoom === 100 && rotation === 0 && cropX === 50 && cropY === 50 && cropSize === 100)}
            onClick={() => { setZoom(100); setRotation(0); setCropX(50); setCropY(50); setCropSize(100); setCroppedUrl(""); }}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Réinitialiser le cadrage
          </button>
          <button
            type="button"
            disabled={!file}
            onClick={() => {
              setFile(null);
              setZoom(100);
              setRotation(0);
              setCropX(50);
              setCropY(50);
              setCropSize(100);
              setCroppedUrl("");
              setError("");
              if (inputRef.current) inputRef.current.value = "";
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={15} aria-hidden="true" />
            Effacer l’image
          </button>
        </div>

        {croppedUrl ? (
          <section aria-label="Résultat du recadrage" aria-live="polite" className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-5">
            <Image src={croppedUrl} alt="Recadrage carré de 100 par 100 pixels" width={100} height={100} unoptimized className="rounded-md border border-slate-200" />
            <a
              href={croppedUrl}
              download="library-crop.png"
              className="inline-flex min-h-10 items-center rounded-md border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
              Télécharger le recadrage PNG
            </a>
          </section>
        ) : null}
      </section>
    </main>
  );
}
