import type { PostSource } from './postImport';

/** Bluesky's public AppView allows browser requests. */
const APPVIEW = 'https://public.api.bsky.app/xrpc';
const POST_LINK = /(?:^|[\s(<])(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/([A-Za-z0-9._:%-]{1,253})\/post\/([A-Za-z0-9._~:-]{1,512})/i;
const POST_URI = /(?:^|[\s(<])at:\/\/([A-Za-z0-9._:%-]{1,253})\/app\.bsky\.feed\.post\/([A-Za-z0-9._~:-]{1,512})/;
const DID = /^did:(?:plc|web):[A-Za-z0-9._:%-]{1,200}$/;
const NOT_FOUND = 'That Bluesky account was not found. Check the link.';

interface BlobRef { ref?: { $link?: string }; cid?: string }
interface RecordEmbed { $type?: string; video?: BlobRef; images?: { image?: BlobRef }[]; media?: RecordEmbed }
interface ApiPost { author?: { handle?: string; displayName?: string }; record?: { text?: string; embed?: RecordEmbed } }
export interface BlueskyLink { actor: string; rkey: string }

export function parseBlueskyLink(input: string): BlueskyLink | null {
  const match = input.trim().match(POST_LINK) || input.trim().match(POST_URI);
  if (!match) return null;
  try { return { actor: decodeURIComponent(match[1]), rkey: match[2] }; } catch { return null; }
}

/** Current blob references carry `ref.$link`; older records carry `cid`. */
const blobCid = (blob?: BlobRef) => blob?.ref?.$link || blob?.cid;

async function read<T>(url: string, signal: AbortSignal | undefined, failure: string): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { signal }); }
  catch (error) { if (signal?.aborted) throw error; throw new Error('Could not reach Bluesky. Check your connection and try again.'); }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(failure);
  return body as T;
}

/** The creator's own server (PDS) holds the original files and allows browser reads; Bluesky's video and image CDNs do not offer them. */
async function personalServer(did: string, signal?: AbortSignal) {
  const document = await read<{ service?: { id?: string; serviceEndpoint?: unknown }[] }>(
    did.startsWith('did:web:') ? `https://${decodeURIComponent(did.slice(8))}/.well-known/did.json` : `https://plc.directory/${did}`,
    signal, "Could not find this creator's server.");
  const endpoint = document.service?.find(service => service.id === '#atproto_pds' || service.id === `${did}#atproto_pds`)?.serviceEndpoint;
  if (typeof endpoint !== 'string' || !/^https:\/\/[^/?#\s]+\/?$/.test(endpoint)) throw new Error("Could not find this creator's server.");
  return endpoint.replace(/\/$/, '');
}

export async function readBlueskyPost(link: BlueskyLink, signal?: AbortSignal): Promise<PostSource> {
  const did = link.actor.startsWith('did:') ? link.actor
    : (await read<{ did?: string }>(`${APPVIEW}/com.atproto.identity.resolveHandle?handle=${encodeURIComponent(link.actor)}`, signal, NOT_FOUND)).did;
  if (!did || !DID.test(did)) throw new Error(NOT_FOUND);
  const uri = `at://${did}/app.bsky.feed.post/${link.rkey}`;
  const { posts } = await read<{ posts?: ApiPost[] }>(`${APPVIEW}/app.bsky.feed.getPosts?uris=${encodeURIComponent(uri)}`, signal, 'The post could not be read right now. Try again in a moment.');
  const post = posts?.[0], handle = post?.author?.handle;
  if (!post || !handle) throw new Error('That post was not found. It may be deleted, or visible only to signed-in users.');

  let server: string | null = null;
  try { server = await personalServer(did, signal); }
  catch (error) { if (signal?.aborted) throw error; /* Its visuals count as unavailable; the credit still imports. */ }
  const blob = (cid: string) => server ? [`${server}/xrpc/com.atproto.sync.getBlob?did=${encodeURIComponent(did)}&cid=${encodeURIComponent(cid)}`] : [];
  const embed = post.record?.embed?.$type === 'app.bsky.embed.recordWithMedia' ? post.record.embed.media : post.record?.embed;
  const cids = embed?.$type === 'app.bsky.embed.video' ? [blobCid(embed.video)] : embed?.$type === 'app.bsky.embed.images' ? (embed.images || []).map(item => blobCid(item.image)) : [];
  const kind = embed?.$type === 'app.bsky.embed.video' ? 'video' as const : 'image' as const;
  const media = cids.filter((cid): cid is string => !!cid).map(cid => ({ kind, sources: blob(cid) }));
  return {
    post: { platform: 'bluesky', url: `https://bsky.app/profile/${handle === 'handle.invalid' ? did : handle}/post/${link.rkey}`, name: post.author?.displayName?.trim() || handle, username: handle },
    text: post.record?.text || '', media,
  };
}
