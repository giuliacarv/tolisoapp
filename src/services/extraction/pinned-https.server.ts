import { request } from "node:https";
import { Readable } from "node:stream";
import { isIP } from "node:net";

/** Connect to a validated address while retaining the original hostname for TLS verification. */
export function fetchPinnedHtml(
  url: string,
  addresses: readonly string[],
  signal: AbortSignal,
  headers: Record<string, string>,
): Promise<Response> {
  if (!addresses.length) return Promise.reject(new Error("Nenhum IP aprovado para a conexão."));
  return new Promise((resolve, reject) => {
    const req = request(
      url,
      {
        method: "GET",
        signal,
        headers: { ...headers, "Accept-Encoding": "identity" },
        lookup: (_hostname, options, callback) => {
          const address = addresses[0];
          if (options.all)
            callback(
              null,
              addresses.map((ip) => ({ address: ip, family: isIP(ip) })),
            );
          else callback(null, address, isIP(address));
        },
      },
      (incoming) => {
        const responseHeaders = new Headers();
        for (const [name, value] of Object.entries(incoming.headers)) {
          if (value != null)
            responseHeaders.set(name, Array.isArray(value) ? value.join(", ") : value);
        }
        if (
          incoming.headers["content-encoding"] &&
          incoming.headers["content-encoding"] !== "identity"
        ) {
          incoming.destroy();
          reject(new Error("Resposta comprimida não solicitada; continue manualmente."));
          return;
        }
        resolve(
          new Response(Readable.toWeb(incoming) as ReadableStream<Uint8Array>, {
            status: incoming.statusCode ?? 502,
            headers: responseHeaders,
          }),
        );
      },
    );
    req.on("error", reject);
    req.end();
  });
}
