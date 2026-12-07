import type { PostSource } from './postImport';

/** FxTwitter's public API allows browser requests; X's own endpoints do not. */
const POST_API = 'https://api.fxtwitter.com';
const POST_LINK = /(?:^|[\s(<])(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x|twitter|fxtwitter|vxtwitter|fixupx|fixvx)\.com\/(?:i\/(?:web\/)?|([A-Za-z0-9_]{1,15})\/)status(?:es)?\/(\d{1,20})/i;

interface ApiMedia { type: 'photo' | 'video' | 'gif'; url?: string; formats?: { url?: string; container?: string; bitrate?: number }[] }
interface ApiPost { text?: string; author?: { name?: string; screen_name?: string }; media?: { all?: ApiMedia[] } | null }
export interface XLink { id: string; username?: string }

export function parseXLink(input: string): XLink | null {
  const match = input.trim().match(POST_LINK);
  return match ? { id: match[2], username: match[1] } : null;
}

/** Best quality first (FxTwitter's `url` is the top variant); smaller MP4s are tried when a file is over the upload limit. */
function videoSources(item: ApiMedia) {
  const formats = (item.formats || []).filter(format => format.url && format.container === 'mp4').sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
  return [...new Set([item.url, ...formats.map(format => format.url)].filter((url): url is string => !!url && !/\.m3u8(\?|$)/.test(url)))];
}

export async function readXPost(link: XLink, signal?: AbortSignal): Promise<PostSource> {
  let response: Response;
  try { response = await fetch(`${POST_API}/${link.username || 'i'}/status/${link.id}`, { signal }); }
  catch (error) { if (signal?.aborted) throw error; throw new Error('Could not reach the post service. Check your connection and try again.'); }
  const body = await response.json().catch(() => null) as { tweet?: ApiPost } | null;
  const post = body?.tweet;
  const username = post?.author?.screen_name;
  if (!response.ok || !post || !username) {
    throw new Error(response.status === 404 ? 'That post was not found. It may be deleted, private, or age-restricted.' : 'The post could not be read right now. Try again in a moment.');
  }
  const media = (post.media?.all || []).filter(item => item.url && ['photo', 'video', 'gif'].includes(item.type))
    .map(item => item.type === 'photo' ? { kind: 'image' as const, sources: [item.url!] } : { kind: 'video' as const, sources: videoSources(item) });
  return {
    post: { url: `https://x.com/${username}/status/${link.id}`, name: post.author?.name?.trim() || username, username },
    text: post.text || '', media,
  };
}
