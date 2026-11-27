import { ApiError, ApiNetworkError } from "./api-client.js";

const messagesByCode = {
  INVALID_CREDENTIALS: "Le tenant, l’adresse ou le mot de passe est incorrect.",
  MFA_REQUIRED: "Saisissez le code de votre application MFA ou un code de secours.",
  INVALID_MFA_CODE: "Le code MFA n’est pas valide ou a déjà été utilisé.",
  MFA_ENROLLMENT_EXPIRED: "L’enrôlement MFA a expiré. Recommencez la configuration.",
  INSUFFICIENT_PERMISSION: "Votre compte ne dispose pas de la permission requise.",
  MFA_ENROLLMENT_REQUIRED: "Votre compte doit terminer son enrôlement MFA.",
  TOO_MANY_REQUESTS: "Trop de tentatives. Attendez avant de réessayer.",
  SERVICE_UNAVAILABLE: "Le service est temporairement indisponible.",
  CONFLICT: "L’opération entre en conflit avec l’état actuel. Vérifiez les données avant de réessayer.",
  NOT_FOUND: "La ressource demandée n’existe plus ou n’est pas accessible.",
  INVALID_REFRESH_TOKEN: "La session a expiré. Veuillez vous reconnecter.",
  REFRESH_TOKEN_REUSED: "La session a été révoquée après une réutilisation du jeton.",
  SESSION_REVOKED: "La session a été révoquée. Veuillez vous reconnecter.",
};

export function describeApiError(error) {
  let message = "Une erreur inattendue empêche de terminer l’opération.";

  if (error instanceof ApiNetworkError) {
    message = error.message;
  } else if (error instanceof ApiError) {
    message = messagesByCode[error.code]
      || (error.status ? `L’API a refusé la requête (${error.status}).` : error.message);
  } else if (error instanceof Error) {
    message = error.message;
  }

  return {
    message,
    requestId: error instanceof ApiError ? error.requestId : undefined,
    status: error instanceof ApiError ? error.status : undefined,
  };
}
