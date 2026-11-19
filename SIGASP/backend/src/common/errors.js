/**
 * Module utilitaire partagé : errors.js.
 *
 * Gère la normalisation des erreurs applicatives et la transformation
 * des exceptions en payloads HTTP standardisés.
 */

class AppError extends Error {
  /**
   * Exception applicative enrichie avec un code HTTP et des détails.
   */
  constructor(message, statusCode = 400, details = null, code = null) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
  }
}

/**
 * Crée une instance d'erreur applicative `AppError`.
 *
 * Accepte soit un message avec un code de statut HTTP, soit l'inverse.
 */
function createError(messageOrStatusCode, statusCodeOrMessage = 400, details = null, code = null) {
  if (typeof messageOrStatusCode === "number") {
    return new AppError(statusCodeOrMessage, messageOrStatusCode, details, code);
  }

  return new AppError(messageOrStatusCode, statusCodeOrMessage, details, code);
}

function sanitizeErrorDetails(details, nodeEnv = process.env.NODE_ENV) {
  if (!details || nodeEnv === "production") {
    return null;
  }

  return details;
}

function buildErrorPayload(error, nodeEnv = process.env.NODE_ENV) {
  if (error instanceof AppError) {
    return {
      error: error.message,
      code: error.code || undefined,
      details: sanitizeErrorDetails(error.details, nodeEnv) || undefined
    };
  }

  if (error.code === "23505") {
    return {
      error: "Conflit de cle unique",
      code: "UNIQUE_CONSTRAINT"
    };
  }

  return {
    error: "Erreur interne du serveur",
    code: "INTERNAL_SERVER_ERROR"
  };
}

function getErrorStatusCode(error) {
  if (error instanceof AppError) {
    return error.statusCode;
  }

  if (error.code === "23505") {
    return 409;
  }

  return 500;
}

function registerErrorHandler(app) {
  app.setErrorHandler((error, request, reply) => {
    const statusCode = getErrorStatusCode(error);

    request.log.error(
      {
        err: error,
        method: request.method,
        url: request.url,
        userId: request.user?.sub || null,
        requestId: request.id,
        statusCode
      },
      error.message
    );

    return reply.code(statusCode).send(buildErrorPayload(error));
  });
}

module.exports = {
  AppError,
  buildErrorPayload,
  createError,
  getErrorStatusCode,
  registerErrorHandler
};
