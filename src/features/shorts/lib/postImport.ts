import { deleteMedia, storeMedia } from '@/lib/storage';
import type { FactMedia, FactPost } from '../types';
import { parseXLink, readXPost } from './xPost';
import { parseBlueskyLink, readBlueskyPost } from './blueskyPost';

export const MAX_POST_MEDIA_BYTES = 100 * 1024 * 1024;
/** `unavailable` counts post visuals that could not be saved, for example when X refuses the download. */
export interface ImportedPost { post: FactPost; text: string; media: FactMedia[]; unavailable: number }
/** What a platform reader finds: the credit, the post text, and download addresses for each visual, best first. */
export interface PostSource { post: Omit<FactPost, 'avatar'>; text: string; media: { kind: 'image' | 'video'; sources: string[] }[] }

export const platformName = (post: Pick<FactPost, 'platform'>) => post.platform === 'bluesky' ? 'Bluesky' : 'X';

/** A short starting title from the post text, without links. */
export function postTitle(text: string, max = 100) {
  const clean = text.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1), space = cut.lastIndexOf(' ');
  return `${(space > max * .6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

/** Served by server/postMediaHelper.ts while the studio runs on this computer. */
const MEDIA_HELPER = '/api/post-media';

class TooLargeError extends Error {}
/** Asks the host first, then the local helper, because X refuses most video downloads requested by a web page. */
async function request(url: string, signal?: AbortSignal) {
  let refused = 'Download refused.';
  try {
    const response = await fetch(url, { signal });
    if (response.ok) return response;
    refused = `Download refused (${response.status}).`;
  } catch (error) { if (signal?.aborted) throw error; }
  const helper = await fetch(`${MEDIA_HELPER}?url=${encodeURIComponent(url)}`, { signal }).catch(error => { if (signal?.aborted) throw error; return null; });
  // A hosted build answers with its page or a 404 instead of the helper.
  if (!helper?.headers.get('x-post-media-helper')) throw new Error(refused);
  if (helper.status === 413) throw new TooLargeError();
  if (!helper.ok) throw new Error(`Download refused (${helper.status}).`);
  return helper;
}

async function download(url: string, fallbackType: string, signal?: AbortSignal, onProgress?: (ratio: number) => void) {
  const response = await request(url, signal);
  const total = Number(response.headers.get('content-length')) || 0;
  if (total > MAX_POST_MEDIA_BYTES) throw new TooLargeError();
  const type = response.headers.get('content-type') || fallbackType;
  if (!response.body) return new Blob([await response.blob()], { type });
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value); loaded += value.byteLength;
    if (loaded > MAX_POST_MEDIA_BYTES) { await reader.cancel(); throw new TooLargeError(); }
    if (total) onProgress?.(loaded / total);
  }
  return new Blob(chunks as BlobPart[], { type });
}

/** Reads a public X or Bluesky post and saves its creator credit and whichever visuals the studio can download. */
export async function importPost(input: string, options: { signal?: AbortSignal; onStatus?: (status: string) => void } = {}): Promise<ImportedPost> {
  const { signal, onStatus } = options;
  const x = parseXLink(input), bluesky = x ? null : parseBlueskyLink(input);
  if (!x && !bluesky) throw new Error('Paste a link to an X or Bluesky post, like https://x.com/name/status/123 or https://bsky.app/profile/name/post/abc.');
  onStatus?.('Reading the post…');
  const source = x ? await readXPost(x, signal) : await readBlueskyPost(bluesky!, signal);
  const { username } = source.post, items = source.media;

  const stored: string[] = [];
  const save = (blob: Blob) => storeMedia(blob).catch(() => { throw new Error('Could not save the post media. Check your browser storage and try again.'); });
  try {
    const media: FactMedia[] = [];
    let unavailable = 0;
    for (const [index, item] of items.entries()) {
      const label = `${item.kind} ${items.length > 1 ? `${index + 1} of ${items.length} ` : ''}`;
      const progress = (ratio: number) => onStatus?.(`Downloading ${label}· ${Math.round(ratio * 100)}%`);
      onStatus?.(`Downloading ${label.trimEnd()}…`);
      let blob: Blob | null = null;
      try {
        for (const url of item.sources) {
          try { blob = await download(url, item.kind === 'image' ? 'image/jpeg' : 'video/mp4', signal, progress); break; }
          catch (error) { if (!(error instanceof TooLargeError)) throw error; }
        }
      } catch (error) { if (signal?.aborted) throw error; /* Counted below; the creator credit is still useful. */ }
      if (!blob) { unavailable += 1; continue; }
      const url = await save(blob);
      stored.push(url);
      media.push({ type: item.kind, url, name: `@${username} ${item.kind}${items.length > 1 ? ` ${index + 1}` : ''}`, presentation: { fit: 'contain' } });
    }
    // A cancel during the last save still discards the import.
    if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
    return { post: source.post, text: source.text, media, unavailable };
  } catch (error) {
    await Promise.allSettled(stored.map(url => deleteMedia(url)));
    throw error;
  }
}
