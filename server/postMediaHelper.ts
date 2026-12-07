import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import type { Connect, Plugin } from 'vite';

/**
 * X refuses video downloads requested by other websites, so the studio retries them through this helper.
 * It runs only inside `npm run dev` and `npm run preview`; a static build has no helper.
 */
export const POST_MEDIA_PATH = '/api/post-media';
const MAX_BYTES = 100 * 1024 * 1024;
/** Only X's media hosts, so a page cannot use the helper to fetch arbitrary addresses. */
const MEDIA_HOSTS = new Set(['video.twimg.com', 'pbs.twimg.com']);

export function postMediaSource(value: string | null) {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' && MEDIA_HOSTS.has(url.hostname) && !url.port && !url.username && !url.password ? url : null;
  } catch { return null; }
}

/** Every helper response carries `x-post-media-helper`, so the studio can tell it apart from a page fallback. */
function reply(res: ServerResponse, status: number, message: string) {
  res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-post-media-helper': '1' });
  res.end(message);
}

export async function handlePostMedia(req: IncomingMessage, res: ServerResponse, load: typeof fetch = fetch) {
  if (req.method !== 'GET') return reply(res, 405, 'Use GET.');
  const source = postMediaSource(new URL(req.url ?? '', 'http://localhost').searchParams.get('url'));
  if (!source) return reply(res, 400, 'Only X media links are allowed.');
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  try {
    // Redirects could leave X's hosts, so they are refused rather than followed.
    const upstream = await load(source, { signal: controller.signal, redirect: 'error' });
    const type = upstream.headers.get('content-type') || '';
    const size = Number(upstream.headers.get('content-length')) || 0;
    if (!upstream.ok || !upstream.body) return reply(res, 502, `X refused the download (${upstream.status}).`);
    if (!/^(video|image)\//.test(type)) return reply(res, 502, 'X did not return a video or image.');
    if (size > MAX_BYTES) return reply(res, 413, 'The file is larger than 100 MB.');
    res.writeHead(200, { 'content-type': type, ...(size ? { 'content-length': String(size) } : {}), 'cache-control': 'no-store', 'x-post-media-helper': '1' });
    let loaded = 0;
    const limit = new Transform({ transform(chunk: Buffer, _encoding, done) {
      loaded += chunk.length;
      done(loaded > MAX_BYTES ? new Error('The file is larger than 100 MB.') : null, chunk);
    } });
    await pipeline(Readable.fromWeb(upstream.body as unknown as WebReadableStream), limit, res);
  } catch {
    if (!res.headersSent) reply(res, 502, 'Could not download from X.');
    else res.destroy();
  }
}

/** Adds the helper to `npm run dev` and `npm run preview`. */
export function postMediaHelper(): Plugin {
  const mount = (server: { middlewares: Connect.Server }) => { server.middlewares.use(POST_MEDIA_PATH, (req, res) => { void handlePostMedia(req, res); }); };
  return { name: 'couture-post-media', configureServer: mount, configurePreviewServer: mount };
}
