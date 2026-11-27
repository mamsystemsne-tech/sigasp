"use client";

import { useState } from "react";
import { Button } from "./button.jsx";

export function UIPlayground() {
  const [message, setMessage] = useState("");

  return (
    <>
      <div className="button-row">
        <Button onClick={() => setMessage("Aperçu local activé. Aucune requête envoyée.")}>
          Primaire
        </Button>
        <Button variant="secondary" onClick={() => setMessage("Aperçu local activé. Aucune requête envoyée.")}>
          Secondaire
        </Button>
        <Button variant="quiet" onClick={() => setMessage("Aperçu local activé. Aucune requête envoyée.")}>
          Discret
        </Button>
      </div>
      <p className="sr-only" aria-live="polite">{message}</p>
    </>
  );
}
