"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { TextField } from "../ui/form-fields.jsx";

export function MfaRecoveryStepUpForm({ api, targetUser, request, onCancel, onCompleted }) {
  const approving = Boolean(request);
  const [currentPassword, setCurrentPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [caseReference, setCaseReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (approving && !window.confirm(
      `Confirmer la réinitialisation MFA de ${request.target_display_name} ? Le facteur sera supprimé et ses sessions et clés API révoquées.`,
    )) return;

    setBusy(true);
    setError(null);
    const payload = {
      currentPassword,
      mfaCode: mfaCode.trim(),
      caseReference: caseReference.trim(),
    };
    try {
      const result = approving
        ? await api.approveMfaRecoveryRequest(request.id, payload)
        : await api.requestUserMfaRecovery(targetUser.id, payload);
      setCurrentPassword("");
      setMfaCode("");
      setCaseReference("");
      onCompleted(result);
    } catch (failure) {
      setError(describeApiError(failure));
    } finally {
      setBusy(false);
    }
  }

  const id = approving ? "mfa-recovery-approval" : "mfa-recovery-request";
  const title = approving ? "Approuver la récupération MFA" : "Demander une récupération MFA";
  return (
    <LibraryFormPanel
      id={`${id}-panel`}
      title={title}
      description={approving
        ? `Cible : ${request.target_display_name}. Saisissez la référence ${request.case_reference} confirmée hors bande. Un administrateur distinct doit approuver chaque demande.`
        : `Cible : ${targetUser.display_name}. Vérifiez son identité hors bande et ouvrez un dossier avant de soumettre. Un second administrateur MFA devra approuver dans les 30 minutes.`}
    >
      <form id={`${id}-form`} className="field-stack" onSubmit={submit}>
        <TextField
          id={`${id}-password`}
          label="Votre mot de passe actuel"
          type="password"
          autoComplete="current-password"
          minLength={12}
          maxLength={1024}
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
        <TextField
          id={`${id}-code`}
          label="Code MFA à usage unique ou code de secours"
          type="password"
          autoComplete="one-time-code"
          inputMode="text"
          pattern="(?:[0-9]{6}|(?:[A-Fa-f0-9]{4}-){4}[A-Fa-f0-9]{4})"
          maxLength={24}
          value={mfaCode}
          onChange={(event) => setMfaCode(event.target.value)}
          required
        />
        <TextField
          id={`${id}-reference`}
          label="Référence du dossier"
          hint={approving
            ? `Doit correspondre à ${request.case_reference}.`
            : "Cette référence sert à la traçabilité; elle ne prouve pas l’identité."}
          pattern="[A-Za-z0-9][A-Za-z0-9._:/-]{0,99}"
          maxLength={100}
          value={caseReference}
          onChange={(event) => setCaseReference(event.target.value)}
          required
        />
        <AlertMessage variant="warning" title="Vérification hors bande requise">
          La référence de dossier ne prouve pas l’identité. Le serveur contrôle la cible, la politique MFA, le second administrateur et la concordance de référence.
        </AlertMessage>
        {error && <AlertMessage title={approving ? "Approbation refusée" : "Demande refusée"} requestId={error.requestId}>{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={busy || currentPassword.length < 12 || !mfaCode.trim() || !caseReference.trim()}>
            {busy ? "Vérification…" : approving ? "Confirmer la réinitialisation MFA" : "Soumettre la demande"}
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
