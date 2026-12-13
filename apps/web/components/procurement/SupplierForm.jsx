"use client";

import { useState } from "react";
import { describeApiError } from "../../lib/api-errors.js";
import { AlertMessage } from "../ui/AlertMessage.jsx";
import { Button } from "../ui/button.jsx";
import { LibraryFormPanel } from "../ui/LibraryFormPanel.jsx";
import { TextField } from "../ui/form-fields.jsx";

function initialValues(supplier) {
  return {
    code: supplier?.code || "",
    name: supplier?.name || "",
    email: supplier?.email || "",
    phone: supplier?.phone || "",
    registrationNumber: supplier?.registrationNumber || "",
    isActive: supplier?.isActive ?? true,
  };
}

export function SupplierForm({ api, supplier = null, onSaved, onCancel }) {
  const [values, setValues] = useState(() => initialValues(supplier));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const editing = Boolean(supplier);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
    setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = editing
        ? {
          expectedVersion: supplier.version,
          name: values.name,
          email: values.email.trim() || null,
          phone: values.phone.trim() || null,
          registrationNumber: values.registrationNumber.trim() || null,
          isActive: values.isActive,
        }
        : {
          code: values.code,
          name: values.name,
          ...(values.email.trim() ? { email: values.email.trim() } : {}),
          ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
          ...(values.registrationNumber.trim()
            ? { registrationNumber: values.registrationNumber.trim() }
            : {}),
        };
      const result = editing
        ? await api.updateSupplier(supplier.id, payload)
        : await api.createSupplier(payload);
      onSaved(result, editing ? "Fournisseur modifié." : "Fournisseur créé.");
    } catch (requestError) {
      setError(describeApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LibraryFormPanel
      id={editing ? "supplier-edit-form" : "supplier-create-form"}
      title={editing ? `Modifier ${supplier.code}` : "Nouveau fournisseur"}
      description={editing
        ? "Le code reste immuable afin de préserver les références historiques."
        : "Le code identifie le fournisseur dans ce tenant; les références existantes restent uniques."}
    >
      <form className="field-stack" onSubmit={submit}>
        {!editing && (
          <TextField
            id="supplier-create-code"
            label="Code fournisseur"
            value={values.code}
            onChange={(event) => update("code", event.target.value)}
            maxLength={80}
            pattern="[A-Za-z0-9._\-]+"
            required
          />
        )}
        {editing && <p className="field-hint"><strong>Code immuable :</strong> {supplier.code}</p>}
        <TextField
          id="supplier-name"
          label="Nom"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          maxLength={180}
          required
        />
        <div className="form-grid form-grid--two">
          <TextField
            id="supplier-email"
            label="E-mail"
            type="email"
            value={values.email}
            onChange={(event) => update("email", event.target.value)}
            maxLength={254}
          />
          <TextField
            id="supplier-phone"
            label="Téléphone"
            value={values.phone}
            onChange={(event) => update("phone", event.target.value)}
            maxLength={40}
          />
        </div>
        <TextField
          id="supplier-registration-number"
          label="N° d’enregistrement"
          value={values.registrationNumber}
          onChange={(event) => update("registrationNumber", event.target.value)}
          maxLength={100}
        />
        {editing && (
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(event) => update("isActive", event.target.checked)}
            />
            Fournisseur actif
          </label>
        )}
        {error && <AlertMessage title="Enregistrement impossible">{error.message}</AlertMessage>}
        <div className="form-actions">
          <Button type="submit" disabled={submitting}>
            {submitting ? "Enregistrement…" : editing ? "Enregistrer" : "Créer le fournisseur"}
          </Button>
          <Button type="button" variant="secondary" disabled={submitting} onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </form>
    </LibraryFormPanel>
  );
}
