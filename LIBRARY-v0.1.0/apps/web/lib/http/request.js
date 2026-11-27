const MAX_JSON_BODY_BYTES = 8192;

export async function readJsonBody(request, maxBodyBytes = MAX_JSON_BODY_BYTES) {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return { ok: false, status: 415, message: "Le corps doit être au format JSON." };
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    return { ok: false, status: 413, message: "Le corps de la requête est trop volumineux." };
  }

  const reader = request.body?.getReader();
  if (!reader) return { ok: false, status: 400, message: "Le corps de la requête est manquant." };

  const chunks = [];
  let bodyLength = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bodyLength += value.byteLength;
    if (bodyLength > maxBodyBytes) {
      await reader.cancel();
      return { ok: false, status: 413, message: "Le corps de la requête est trop volumineux." };
    }
    chunks.push(value);
  }

  const body = new Uint8Array(bodyLength);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let data;
  try {
    data = JSON.parse(new TextDecoder().decode(body));
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { ok: false, status: 400, message: "Le corps JSON est invalide." };
    }
    throw error;
  }
  return { ok: true, data };
}

export function hasTrustedOrigin(request) {
  const origin = request.headers.get("origin");
  const appUrl = process.env.APP_URL;
  if (!origin || !appUrl) return false;

  try {
    return new URL(origin).origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
}
