/**
 * X refuses video downloads requested by other websites, so the studio retries them through this helper.
 * It runs inside `npm run dev`/`npm run preview` (server/postMediaHelper.ts) and as a Vercel Function (api/post-media.ts).
 */
export const POST_MEDIA_PATH = '/api/post-media';
const MAX_BYTES = 100 * 1024 * 1024;
/** Only X's media hosts, so the helper cannot fetch arbitrary addresses. */
const MEDIA_HOSTS = new Set(['video.twimg.com', 'pbs.twimg.com']);

export function postMediaSource(value: string | null) {
  try {
    const url = new URL(value ?? '');
    return url.protocol === 'https:' && MEDIA_HOSTS.has(url.hostname) && !url.port && !url.username && !url.password ? url : null;
  } catch { return null; }
}

/** Every helper response carries `x-post-media-helper`, so the studio can tell it apart from a page fallback. */
function reply(status: number, message: string) {
  return new Response(message, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-post-media-helper': '1' } });
}

export async function postMediaResponse(request: Request, load: typeof fetch = fetch): Promise<Response> {
  if (request.method !== 'GET') return reply(405, 'Use GET.');
  // Browsers mark cross-site requests, so other websites cannot use a deployment as their X media proxy.
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return reply(403, 'Only the studio can use this helper.');
  const source = postMediaSource(new URL(request.url).searchParams.get('url'));
  if (!source) return reply(400, 'Only X media links are allowed.');
  try {
    // Redirects could leave X's hosts, so they are refused rather than followed.
    const upstream = await load(source, { signal: request.signal, redirect: 'error' });
    const type = upstream.headers.get('content-type') || '';
    const size = Number(upstream.headers.get('content-length')) || 0;
    if (!upstream.ok || !upstream.body) return reply(502, `X refused the download (${upstream.status}).`);
    if (!/^(video|image)\//.test(type)) return reply(502, 'X did not return a video or image.');
    if (size > MAX_BYTES) return reply(413, 'The file is larger than 100 MB.');
    let loaded = 0;
    const limit = new TransformStream<Uint8Array, Uint8Array>({ transform(chunk, controller) {
      loaded += chunk.byteLength;
      if (loaded > MAX_BYTES) controller.error(new Error('The file is larger than 100 MB.'));
      else controller.enqueue(chunk);
    } });
    // A streamed body also avoids Vercel's 4.5 MB cap on buffered function responses.
    return new Response(upstream.body.pipeThrough(limit), { status: 200, headers: {
      'content-type': type, ...(size ? { 'content-length': String(size) } : {}), 'cache-control': 'no-store', 'x-post-media-helper': '1',
    } });
  } catch {
    return reply(502, 'Could not download from X.');
  }
}
