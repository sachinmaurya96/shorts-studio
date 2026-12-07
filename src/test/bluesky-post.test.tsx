import { beforeEach, describe, expect, it, vi } from 'vitest';
import { storeMedia } from '@/lib/storage';
import { importPost, platformName } from '@/features/shorts/lib/postImport';
import { parseBlueskyLink } from '@/features/shorts/lib/blueskyPost';
import { parseXLink } from '@/features/shorts/lib/xPost';
import { normalizeFact } from '@/features/shorts/lib/factLibrary';

vi.mock('@/lib/storage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/storage')>(), storeMedia: vi.fn(), deleteMedia: vi.fn(async () => {}) }));

const APPVIEW = 'https://public.api.bsky.app/xrpc';
const DID = 'did:plc:alice';
const RESOLVE = `${APPVIEW}/com.atproto.identity.resolveHandle?handle=alice.bsky.social`;
const POSTS = `${APPVIEW}/app.bsky.feed.getPosts?uris=${encodeURIComponent(`at://${DID}/app.bsky.feed.post/3kabc`)}`;
const PLC = `https://plc.directory/${DID}`;
const PDS = 'https://pds.example.com';
const blob = (cid: string) => `${PDS}/xrpc/com.atproto.sync.getBlob?did=${encodeURIComponent(DID)}&cid=${cid}`;
const LINK = 'https://bsky.app/profile/alice.bsky.social/post/3kabc';
const didDocument = { service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: PDS }] };
const post = (embed: unknown, author: Record<string, string> = { handle: 'alice.bsky.social', displayName: 'Alice Lee' }) =>
  ({ posts: [{ author, record: { text: 'A robot folds laundry https://example.com/robot', embed } }] });
const video = { $type: 'app.bsky.embed.video', video: { $type: 'blob', ref: { $link: 'bafkvideo' }, mimeType: 'video/mp4' } };

function respond(responses: Record<string, { status?: number; json?: unknown; type?: string }>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const reply = responses[String(input)];
    if (!reply) throw new TypeError('Failed to fetch');
    const status = reply.status ?? 200;
    return { ok: status < 400, status, body: null, headers: new Headers({ 'content-length': '4', 'content-type': reply.type ?? 'video/mp4' }),
      json: async () => reply.json, blob: async () => new Blob(['data'], { type: reply.type ?? 'video/mp4' }) } as unknown as Response;
  });
}
const standard = (embed: unknown = video) => ({ [RESOLVE]: { json: { did: DID } }, [POSTS]: { json: post(embed) }, [PLC]: { json: didDocument } });

beforeEach(() => {
  vi.restoreAllMocks();
  let stored = 0;
  vi.mocked(storeMedia).mockReset().mockImplementation(async () => `media:stored-${++stored}`);
});

describe('Bluesky post links', () => {
  it.each([
    [LINK, 'alice.bsky.social'],
    ['bsky.app/profile/alice.bsky.social/post/3kabc?ref_src=share', 'alice.bsky.social'],
    ['Look https://bsky.app/profile/did:plc:alice/post/3kabc', DID],
    ['https://bsky.app/profile/did%3Aplc%3Aalice/post/3kabc', DID],
    [`at://${DID}/app.bsky.feed.post/3kabc`, DID],
  ])('reads %s', (link, actor) => {
    expect(parseBlueskyLink(link)).toEqual({ actor, rkey: '3kabc' });
    expect(parseXLink(link)).toBeNull();
  });

  it.each(['https://bsky.app/profile/alice.bsky.social', 'https://notbsky.app/profile/a/post/b', 'https://x.com/elonmusk/status/1', ''])('rejects %s', link => {
    expect(parseBlueskyLink(link)).toBeNull();
  });
});

describe('Bluesky post import', () => {
  it("saves the original video from the creator's own server, without the profile picture", async () => {
    const fetch = respond({ ...standard(), [blob('bafkvideo')]: {} });
    const statuses: string[] = [];
    const result = await importPost(LINK, { onStatus: status => statuses.push(status) });
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([RESOLVE, POSTS, PLC, blob('bafkvideo')]);
    expect(result.post).toEqual({ platform: 'bluesky', url: LINK, name: 'Alice Lee', username: 'alice.bsky.social' });
    expect(result.media).toEqual([{ type: 'video', url: 'media:stored-1', name: '@alice.bsky.social video', presentation: { fit: 'contain' } }]);
    expect(result).toMatchObject({ text: 'A robot folds laundry https://example.com/robot', unavailable: 0 });
    expect(statuses).toEqual(['Reading the post…', 'Downloading video…']);
    expect(platformName(result.post)).toBe('Bluesky');
  });

  it('imports photos and the video in a quote post', async () => {
    const images = { $type: 'app.bsky.embed.images', images: [{ image: { ref: { $link: 'bafkone' } } }, { image: { cid: 'bafktwo' } }] };
    respond({ ...standard(images), [blob('bafkone')]: { type: 'image/jpeg' }, [blob('bafktwo')]: { type: 'image/png' } });
    expect((await importPost(LINK)).media.map(item => [item.type, item.name])).toEqual([['image', '@alice.bsky.social image 1'], ['image', '@alice.bsky.social image 2']]);
    const quote = { $type: 'app.bsky.embed.recordWithMedia', record: { record: { uri: 'at://did:plc:bob/app.bsky.feed.post/1' } }, media: video };
    respond({ ...standard(quote), [blob('bafkvideo')]: {} });
    expect((await importPost(LINK)).media).toMatchObject([{ type: 'video' }]);
  });

  it('reads did: links and did:web servers without resolving a handle', async () => {
    const web = 'did:web:alice.example.com';
    const posts = `${APPVIEW}/app.bsky.feed.getPosts?uris=${encodeURIComponent(`at://${web}/app.bsky.feed.post/3kabc`)}`;
    const webBlob = `${PDS}/xrpc/com.atproto.sync.getBlob?did=${encodeURIComponent(web)}&cid=bafkvideo`;
    const fetch = respond({ [posts]: { json: post(video, { handle: 'alice.example.com', displayName: ' ' }) }, 'https://alice.example.com/.well-known/did.json': { json: didDocument }, [webBlob]: {} });
    const result = await importPost(`https://bsky.app/profile/${web}/post/3kabc`);
    expect(fetch.mock.calls.map(([url]) => String(url))).not.toContain(RESOLVE);
    expect(result.post).toEqual({ platform: 'bluesky', url: 'https://bsky.app/profile/alice.example.com/post/3kabc', name: 'alice.example.com', username: 'alice.example.com' });
    expect(result.media).toHaveLength(1);
  });

  it("keeps the credit when the creator's server cannot be found", async () => {
    respond({ [RESOLVE]: { json: { did: DID } }, [POSTS]: { json: post(video) }, [PLC]: { status: 404, json: { message: 'DID not registered' } } });
    expect(await importPost(LINK)).toMatchObject({ post: { username: 'alice.bsky.social' }, media: [], unavailable: 1 });
    expect(storeMedia).not.toHaveBeenCalled();
  });

  it('explains unknown accounts, missing posts and network failures', async () => {
    respond({ [RESOLVE]: { status: 400, json: { error: 'InvalidRequest' } } });
    await expect(importPost(LINK)).rejects.toThrow('That Bluesky account was not found');
    respond({ [RESOLVE]: { json: { did: DID } }, [POSTS]: { json: { posts: [] } } });
    await expect(importPost(LINK)).rejects.toThrow('That post was not found');
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(importPost(LINK)).rejects.toThrow('Could not reach Bluesky');
  });
});

describe('Bluesky creator credit', () => {
  const credit = { platform: 'bluesky', url: LINK, name: 'Alice Lee', username: 'alice.bsky.social', avatar: 'media:avatar' };
  it('keeps dotted handles for Bluesky only', () => {
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: credit })?.post).toEqual(credit);
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: { ...credit, username: 'bad handle!' } })).not.toHaveProperty('post');
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: { ...credit, platform: undefined } })).not.toHaveProperty('post');
    expect(normalizeFact({ id: 'a', headline: 'Fact', post: { ...credit, platform: 'myspace' } })).not.toHaveProperty('post');
  });
});
