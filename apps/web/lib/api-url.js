export function getApiBaseUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SIGASP_API_URL
    || (process.env.NODE_ENV === "development"
      ? "http://localhost:3000/api/v1"
      : "");
  if (!configuredUrl) {
    throw new Error(
      "NEXT_PUBLIC_SIGASP_API_URL n’est pas configurée. Définissez-la avant le build ou le démarrage hors développement.",
    );
  }

  let url;
  try {
    url = new URL(configuredUrl);
  } catch {
    throw new Error("NEXT_PUBLIC_SIGASP_API_URL doit être une URL absolue.");
  }

  if (!["http:", "https:"].includes(url.protocol)
    || url.username
    || url.password
    || url.search
    || url.hash) {
    throw new Error("NEXT_PUBLIC_SIGASP_API_URL doit être une URL HTTP(S) sans identifiants.");
  }

  return url.href.replace(/\/+$/, "");
}
