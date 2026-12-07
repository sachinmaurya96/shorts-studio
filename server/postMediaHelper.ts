import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import type { Connect, Plugin } from 'vite';
import { POST_MEDIA_PATH, postMediaResponse } from './postMedia';

/** Serves the X media helper from Vite's Node server by adapting its request and response. */
export async function handlePostMedia(req: IncomingMessage, res: ServerResponse, load: typeof fetch = fetch) {
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  let response: Response;
  try {
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) if (typeof value === 'string') headers.set(name, value);
    response = await postMediaResponse(new Request(new URL(req.url ?? '', 'http://localhost'), { method: req.method, headers, signal: controller.signal }), load);
  } catch {
    // Never leave the studio waiting on a request the helper could not read.
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8', 'x-post-media-helper': '1' }).end('The helper could not read this request.');
    return;
  }
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (!response.body) { res.end(); return; }
  try { await pipeline(Readable.fromWeb(response.body as unknown as WebReadableStream), res); }
  catch { res.destroy(); }
}

/** Adds the helper to `npm run dev` and `npm run preview`. */
export function postMediaHelper(): Plugin {
  const mount = (server: { middlewares: Connect.Server }) => { server.middlewares.use(POST_MEDIA_PATH, (req, res) => { void handlePostMedia(req, res); }); };
  return { name: 'couture-post-media', configureServer: mount, configurePreviewServer: mount };
}
