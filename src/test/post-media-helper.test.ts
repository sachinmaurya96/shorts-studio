// @vitest-environment node
// The helpers run on Node or Vercel, where Request, AbortController, and streams are Node's own.
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { handlePostMedia } from '../../server/postMediaHelper';
import { POST_MEDIA_PATH, postMediaSource } from '../../server/postMedia';
import { GET } from '../../api/post-media';

const VIDEO = 'https://video.twimg.com/ext_tw_video/1/pu/vid/1280x720/clip.mp4';
let server: Server | undefined;
afterEach(() => new Promise<void>(resolve => { if (server) server.close(() => resolve()); else resolve(); server = undefined; }));

async function helper(load: typeof fetch) {
  server = createServer((req, res) => { void handlePostMedia(req, res, load); });
  await new Promise<void>(resolve => server!.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return (url: string, init?: RequestInit) => fetch(`http://127.0.0.1:${port}${POST_MEDIA_PATH}?url=${encodeURIComponent(url)}`, init);
}
const upstream = (body: BodyInit | null, init: ResponseInit = {}) => vi.fn(async () => new Response(body, init)) as unknown as typeof fetch & ReturnType<typeof vi.fn>;

describe('local X media helper', () => {
  it.each(['https://example.com/clip.mp4', 'http://video.twimg.com/clip.mp4', 'https://video.twimg.com.example.com/clip.mp4', 'https://video.twimg.com:8443/clip.mp4', 'https://user@pbs.twimg.com/a.jpg', 'file:///etc/passwd', ''])('refuses %s', async url => {
    expect(postMediaSource(url)).toBeNull();
    const load = upstream('never');
    const response = await (await helper(load))(url);
    expect(response.status).toBe(400);
    expect(response.headers.get('x-post-media-helper')).toBe('1');
    expect(load).not.toHaveBeenCalled();
  });

  it('streams an X video without following redirects', async () => {
    const load = upstream('video-bytes', { headers: { 'content-type': 'video/mp4', 'content-length': '11' } });
    const response = await (await helper(load))(VIDEO);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('video/mp4');
    expect(response.headers.get('content-length')).toBe('11');
    expect(response.headers.get('x-post-media-helper')).toBe('1');
    expect(await response.text()).toBe('video-bytes');
    expect(String(load.mock.calls[0][0])).toBe(VIDEO);
    expect(load.mock.calls[0][1]).toMatchObject({ redirect: 'error' });
  });

  it.each([
    ['a refusal from X', () => upstream(null, { status: 403 }), 502],
    ['a reply that is not media', () => upstream('<html>', { headers: { 'content-type': 'text/html' } }), 502],
    ['a file over 100 MB', () => upstream('x', { headers: { 'content-type': 'video/mp4', 'content-length': String(101 * 1024 * 1024) } }), 413],
    ['a network failure', () => vi.fn(async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch, 502],
  ])('reports %s', async (_case, load, status) => {
    const response = await (await helper(load()))(VIDEO);
    expect(response.status).toBe(status);
    expect(response.headers.get('x-post-media-helper')).toBe('1');
  });

  it('only answers GET requests from the studio itself', async () => {
    const load = upstream('never');
    const request = await helper(load);
    expect((await request(VIDEO, { method: 'POST' })).status).toBe(405);
    expect((await request(VIDEO, { headers: { 'sec-fetch-site': 'cross-site' } })).status).toBe(403);
    expect((await request(VIDEO, { headers: { 'sec-fetch-site': 'same-site' } })).status).toBe(403);
    expect(load).not.toHaveBeenCalled();
  });
});

describe('deployed X media helper', () => {
  it('streams an X video from the Vercel function at the same path', async () => {
    const load = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('video-bytes', { headers: { 'content-type': 'video/mp4', 'content-length': '11' } }));
    const response = await GET(new Request(`https://studio.example${POST_MEDIA_PATH}?url=${encodeURIComponent(VIDEO)}`, { headers: { 'sec-fetch-site': 'same-origin' } }));
    expect(response.status).toBe(200);
    expect(response.headers.get('x-post-media-helper')).toBe('1');
    expect(response.body).toBeInstanceOf(ReadableStream);
    expect(await response.text()).toBe('video-bytes');
    expect(load).toHaveBeenCalledWith(new URL(VIDEO), expect.objectContaining({ redirect: 'error' }));
    load.mockRestore();
    expect((await GET(new Request(`https://studio.example${POST_MEDIA_PATH}?url=${encodeURIComponent('https://example.com/a.mp4')}`))).status).toBe(400);
  });
});
