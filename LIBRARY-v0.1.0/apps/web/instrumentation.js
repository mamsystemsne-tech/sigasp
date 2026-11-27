function safeLabel(value, fallback) {
  return typeof value === "string" && /^[A-Za-z0-9_./:[\]-]{1,120}$/.test(value)
    ? value
    : fallback;
}

export async function onRequestError(error, request, context) {
  const record = {
    event: "next_request_error",
    timestamp: new Date().toISOString(),
    method: safeLabel(request?.method, "UNKNOWN"),
    route: safeLabel(context?.routePath, "unknown"),
    routeType: safeLabel(context?.routeType, "unknown"),
    errorName: safeLabel(error?.name, "Error"),
  };

  console.error(JSON.stringify(record));
}
