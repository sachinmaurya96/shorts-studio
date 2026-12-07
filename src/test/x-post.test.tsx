import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { deleteMedia, storeMedia } from '@/lib/storage';
import { importPost, postTitle } from '@/features/shorts/lib/postImport';
import { parseXLink } from '@/features/shorts/lib/xPost';
import { FactsProvider } from '@/features/shorts/state/FactsProvider';
import { useFacts } from '@/features/shorts/state/facts-context';
import { FACTS_KEY, emptyDraft, normalizeFact } from '@/features/shorts/lib/factLibrary';
import { importFacts } from '@/features/shorts/lib/backup';

vi.mock('@/lib/storage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/storage')>(), storeMedia: vi.fn(), deleteMedia: vi.fn(async () => {}) }));

const API = 'https://api.fxtwitter.com/elonmusk/status/1585341984679469056';
const BEST = 'https://video.twimg.com/vid/1920x1080/best.mp4';
const SMALL = 'https://video.twimg.com/vid/1280x720/small.mp4';
const AVATAR = 'https://pbs.twimg.com/profile_images/avatar_200x200.jpg';
const post = {
  text: 'Entering Twitter HQ – let that sink in!',
  author: { name: 'Elon Musk', screen_name: 'elonmusk', avatar_url: AVATAR },
  media: { all: [{ type: 'video', url: BEST, formats: [
    { url: 'https://video.twimg.com/pl/list.m3u8', container: 'm3u8' },
    { url: SMALL, container: 'mp4', bitrate: 2176000 }, { url: 'https://video.twimg.com/vid/480x270/tiny.mp4', container: 'mp4', bitrate: 256000 },
  ] }] },
};
const viaHelper = (url: string) => `/api/post-media?url=${encodeURIComponent(url)}`;
function respond(responses: Record<string, { status?: number; json?: unknown; size?: number; type?: string; helper?: boolean }>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const reply = responses[String(input)];
    if (!reply) throw new TypeError('Failed to fetch');
    const status = reply.status ?? 200;
    return { ok: status < 400, status, body: null,
      headers: new Headers({ 'content-length': String(reply.size ?? 4), 'content-type': reply.type ?? 'video/mp4', ...(reply.helper ? { 'x-post-media-helper': '1' } : {}) }),
      json: async () => reply.json, blob: async () => new Blob(['data'], { type: reply.type ?? 'video/mp4' }),
    } as unknown as Response;
  });
}

beforeEach(() => {
  localStorage.clear(); vi.restoreAllMocks(); vi.mocked(deleteMedia).mockClear();
  let stored = 0;
  vi.mocked(storeMedia).mockReset().mockImplementation(async () => `media:stored-${++stored}`);
});

describe('X post links', () => {
  it.each([
    ['https://x.com/elonmusk/status/1585341984679469056', 'elonmusk'],
    ['https://twitter.com/elonmusk/status/1585341984679469056?s=20&t=abc', 'elonmusk'],
    ['https://mobile.twitter.com/elonmusk/status/1585341984679469056/video/1', 'elonmusk'],
    ['  x.com/elonmusk/status/1585341984679469056  ', 'elonmusk'],
    ['Watch this https://fxtwitter.com/elonmusk/status/1585341984679469056', 'elonmusk'],
    ['https://x.com/i/web/status/1585341984679469056', undefined],
    ['https://x.com/i/status/1585341984679469056', undefined],
  ])('reads %s', (link, username) => {
    expect(parseXLink(link)).toEqual({ id: '1585341984679469056', username });
  });

  it.each(['https://x.com/elonmusk', 'https://box.com/elonmusk/status/1', 'https://example.com/status/123', ''])('rejects %s', link => {
    expect(parseXLink(link)).toBeNull();
  });

  it('makes a short title without links', () => {
    expect(postTitle('Big news https://t.co/abc   today')).toBe('Big news today');
    const title = postTitle('word '.repeat(60));
    expect(title.length).toBeLessThanOrEqual(100);
    expect(title.endsWith('word…')).toBe(true);
  });
});

describe('X post import', () => {
  it('saves the best video under the size limit in browser storage, without the profile picture', async () => {
    const fetch = respond({ [API]: { json: { code: 200, tweet: post } }, [BEST]: { size: 150 * 1024 * 1024 }, [SMALL]: {}, [AVATAR]: { type: 'image/jpeg' } });
    const statuses: string[] = [];
    const result = await importPost('https://x.com/elonmusk/status/1585341984679469056?s=20', { onStatus: status => statuses.push(status) });
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([API, BEST, SMALL]);
    expect(result.post).toEqual({ url: 'https://x.com/elonmusk/status/1585341984679469056', name: 'Elon Musk', username: 'elonmusk' });
    expect(result.media).toEqual([{ type: 'video', url: 'media:stored-1', name: '@elonmusk video', presentation: { fit: 'contain' } }]);
    expect(result.text).toBe(post.text);
    expect(vi.mocked(storeMedia).mock.calls[0][0].type).toBe('video/mp4');
    expect(statuses).toEqual(['Reading the post…', 'Downloading video…']);
  });

  it('uses the creator handle when the name is blank', async () => {
    respond({ [API]: { json: { tweet: { ...post, author: { ...post.author, name: ' ' } } } }, [BEST]: {} });
    const result = await importPost('https://x.com/elonmusk/status/1585341984679469056');
    expect(result.post).toEqual({ url: 'https://x.com/elonmusk/status/1585341984679469056', name: 'elonmusk', username: 'elonmusk' });
  });

  it('keeps the creator credit and saved visuals when X refuses a download', async () => {
    const photo = 'https://pbs.twimg.com/media/photo.jpg';
    respond({ [API]: { json: { tweet: { ...post, media: { all: [{ type: 'photo', url: photo }, post.media.all[0]] } } } }, [photo]: { type: 'image/jpeg' }, [BEST]: { status: 403 }, [AVATAR]: { type: 'image/jpeg' } });
    const result = await importPost('https://x.com/elonmusk/status/1585341984679469056');
    expect(result.media).toEqual([{ type: 'image', url: 'media:stored-1', name: '@elonmusk image 1', presentation: { fit: 'contain' } }]);
    expect(result.unavailable).toBe(1);
    expect(result.post).not.toHaveProperty('avatar');
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('downloads a refused video through the local helper', async () => {
    const fetch = respond({ [API]: { json: { tweet: post } }, [BEST]: { status: 403 }, [viaHelper(BEST)]: { helper: true } });
    const result = await importPost('https://x.com/elonmusk/status/1585341984679469056');
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([API, BEST, viaHelper(BEST)]);
    expect(result).toMatchObject({ media: [{ type: 'video', url: 'media:stored-1' }], unavailable: 0 });
  });

  it('tries a smaller clip when the helper finds one too large, and ignores a hosted page in its place', async () => {
    respond({ [API]: { json: { tweet: post } }, [BEST]: { status: 403 }, [viaHelper(BEST)]: { status: 413, helper: true }, [SMALL]: { status: 403 }, [viaHelper(SMALL)]: { helper: true } });
    expect(await importPost('https://x.com/elonmusk/status/1585341984679469056')).toMatchObject({ media: [{ url: 'media:stored-1' }], unavailable: 0 });
    respond({ [API]: { json: { tweet: post } }, [BEST]: { status: 403 }, [viaHelper(BEST)]: { type: 'text/html' } });
    expect(await importPost('https://x.com/elonmusk/status/1585341984679469056')).toMatchObject({ media: [], unavailable: 1 });
    expect(storeMedia).toHaveBeenCalledTimes(1);
  });

  it('counts posts without media and clips over the size limit without failing the import', async () => {
    respond({ [API]: { json: { tweet: { ...post, media: null } } } });
    expect(await importPost('https://x.com/elonmusk/status/1585341984679469056')).toMatchObject({ media: [], unavailable: 0 });
    const huge = 101 * 1024 * 1024;
    respond({ [API]: { json: { tweet: post } }, [BEST]: { size: huge }, [SMALL]: { size: huge }, 'https://video.twimg.com/vid/480x270/tiny.mp4': { size: huge } });
    expect(await importPost('https://x.com/elonmusk/status/1585341984679469056')).toMatchObject({ media: [], unavailable: 1 });
    expect(storeMedia).not.toHaveBeenCalled();
  });

  it('removes already saved media when the import is cancelled or storage fails', async () => {
    const controller = new AbortController();
    const fetch = respond({ [API]: { json: { tweet: post } }, [BEST]: {} });
    vi.mocked(storeMedia).mockImplementationOnce(async () => { controller.abort(); return 'media:stored-video'; });
    fetch.mockImplementation(async (input, init) => {
      if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      return { ok: true, status: 200, body: null, headers: new Headers(), json: async () => ({ tweet: post }), blob: async () => new Blob(['v']) } as unknown as Response;
    });
    await expect(importPost('https://x.com/elonmusk/status/1585341984679469056', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
    expect(deleteMedia).toHaveBeenCalledWith('media:stored-video');
    respond({ [API]: { json: { tweet: post } }, [BEST]: {} });
    vi.mocked(storeMedia).mockRejectedValueOnce(new DOMException('Full', 'QuotaExceededError'));
    await expect(importPost('https://x.com/elonmusk/status/1585341984679469056')).rejects.toThrow('Check your browser storage');
  });

  it('explains missing posts and bad links', async () => {
    await expect(importPost('https://x.com/elonmusk')).rejects.toThrow('Paste a link to an X or Bluesky post');
    respond({ [API]: { status: 404, json: { code: 404, message: 'NOT_FOUND' } } });
    await expect(importPost('https://x.com/elonmusk/status/1585341984679469056')).rejects.toThrow('not found');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(importPost('https://x.com/elonmusk/status/1585341984679469056')).rejects.toThrow('Could not reach the post service');
  });
});

describe('creator credit persistence', () => {
  const credit = { url: 'https://x.com/elonmusk/status/1', name: 'Elon Musk', username: 'elonmusk', avatar: 'media:avatar' };
  it('keeps the credit after reload and clears it when removed in the editor', () => {
    const first = renderHook(() => useFacts(), { wrapper: FactsProvider });
    let id = '';
    act(() => { id = first.result.current.addFact({ ...emptyDraft, headline: 'Let that sink in', post: credit }); });
    first.unmount();
    const restored = renderHook(() => useFacts(), { wrapper: FactsProvider });
    expect(restored.result.current.facts[0].post).toEqual(credit);
    act(() => restored.result.current.updateFact(id, { ...emptyDraft, headline: 'Let that sink in', post: undefined }));
    expect(JSON.parse(localStorage.getItem(FACTS_KEY)!).facts[0]).not.toHaveProperty('post');
  });

  it('drops invalid credit without losing the fact', () => {
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: { username: 'not a handle!', url: 'https://x.com' } })).not.toHaveProperty('post');
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: { ...credit, url: 'javascript:alert(1)' } })).not.toHaveProperty('post');
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: { ...credit, avatar: 'blob:session' } })?.post).toEqual({ url: credit.url, name: credit.name, username: credit.username });
  });

  it('restores an embedded avatar from a backup', async () => {
    const backup = { format: 'couture-facts', version: 1, facts: [{ id: 'a', headline: 'Fact', media: { items: [] }, post: { ...credit, avatar: 'data:image/png;base64,AA==' } }] };
    const file = new File([JSON.stringify(backup)], 'backup.json');
    Object.defineProperty(file, 'text', { value: async () => JSON.stringify(backup) });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ blob: async () => new Blob(['A'], { type: 'image/png' }) } as Response);
    const [fact] = await importFacts(file);
    expect(fact.post?.avatar).toMatch(/^media:stored-/);
  });
});
