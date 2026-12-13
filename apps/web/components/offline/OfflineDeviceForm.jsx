"use client";

import { useState } from "react";
import { Button } from "../ui/button.jsx";
import { TextField } from "../ui/form-fields.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";

function newUuid() {
  return globalThis.crypto?.randomUUID?.() || "";
}

export function OfflineDeviceForm({ onSubmit, busy }) {
  const [deviceId, setDeviceId] = useState(newUuid);
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("");
  const [clientVersion, setClientVersion] = useState("");

  async function submit(event) {
    event.preventDefault();
    const saved = await onSubmit({ deviceId, name, platform, clientVersion });
    if (saved) {
      setDeviceId(newUuid());
      setName("");
      setPlatform("");
      setClientVersion("");
    }
  }

  return (
    <LibraryFormPanel id="offline-device-form" title="Enregistrer un terminal"
      description="Réservé aux administrateurs d’organisation. Le terminal devient lié à votre compte; l’identifiant est généré côté navigateur.">
      <form id="offline-device-create" className="form-stack" onSubmit={submit}>
        <TextField id="offline-device-name" label="Nom du terminal" maxLength={120}
          value={name} onChange={(event) => setName(event.target.value)} required />
        <TextField id="offline-device-platform" label="Plateforme" maxLength={60}
          placeholder="Android, iOS, Windows…" value={platform}
          onChange={(event) => setPlatform(event.target.value)} required />
        <TextField id="offline-device-version" label="Version du client" maxLength={50}
          value={clientVersion} onChange={(event) => setClientVersion(event.target.value)} required />
        <Button type="submit" disabled={busy || !deviceId}>{busy ? "Enregistrement…" : "Enregistrer le terminal"}</Button>
      </form>
    </LibraryFormPanel>
  );
}
