export function getApiErrorMessage(error, fallbackMessage = "Operation impossible.") {
  if (error?.response?.status === 401) {
    return "Session expiree. Veuillez vous reconnecter.";
  }

  const fieldErrors = error?.response?.data?.details?.fieldErrors;
  if (fieldErrors && typeof fieldErrors === "object") {
    const labels = {
      reference: "Reference",
      purchaseId: "Commande",
      amount: "Montant",
      paidAt: "Date de paiement"
    };

    const entries = Object.entries(fieldErrors)
      .flatMap(([field, messages]) =>
        (Array.isArray(messages) ? messages : [messages]).map(
          (message) => `${labels[field] || field}: ${message}`
        )
      )
      .filter(Boolean);

    if (entries.length) {
      return entries.join(" | ");
    }
  }

  return error?.response?.data?.error || error?.message || fallbackMessage;
}
