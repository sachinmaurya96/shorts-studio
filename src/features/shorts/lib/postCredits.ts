import type { Fact, FactPost } from '../types';
import { platformName } from './postImport';

/** Who made footage in a take: an imported post's creator, or just a source link for a hand-uploaded visual. */
export interface PostCredit { url: string; platform?: FactPost['platform']; name?: string; username?: string }

export function factCredit(fact: Pick<Fact, 'post' | 'source'>): PostCredit | null {
  if (fact.post) return { url: fact.post.url, ...(fact.post.platform ? { platform: fact.post.platform } : {}), name: fact.post.name, username: fact.post.username };
  const source = fact.source.trim();
  return /^https:\/\/\S+$/.test(source) ? { url: source } : null;
}

/** Saved takes come from browser storage, so credits are checked before they are shown. */
function cleanCredit(value: unknown): PostCredit | null {
  if (!value || typeof value !== 'object') return null;
  const credit = value as Record<string, unknown>;
  if (typeof credit.url !== 'string' || !/^https:\/\/\S+$/.test(credit.url)) return null;
  const text = (key: 'name' | 'username') => typeof credit[key] === 'string' && credit[key].trim() ? credit[key].trim().slice(0, 100) : undefined;
  return { url: credit.url.slice(0, 500), platform: credit.platform === 'bluesky' ? 'bluesky' : undefined, name: text('name'), username: text('username') };
}

/** Plain text that pastes cleanly into a YouTube, TikTok, Instagram, or X description. */
export function creditText(credits: readonly unknown[] = []) {
  const valid = credits.map(cleanCredit).filter((credit): credit is PostCredit => !!credit);
  if (!valid.length) return '';
  const creator = (credit: PostCredit) => credit.username
    ? `${credit.name && credit.name !== credit.username ? `${credit.name} (@${credit.username})` : `@${credit.username}`} on ${platformName(credit)}`
    : '';
  if (valid.length === 1) {
    const [credit] = valid;
    return [credit.username ? `Original video: ${creator(credit)}\n${credit.url}` : `Original video: ${credit.url}`, 'All rights to the original video belong to its creator.'].join('\n');
  }
  return ['Original videos:', ...valid.map(credit => `• ${credit.username ? `${creator(credit)}: ${credit.url}` : credit.url}`), 'All rights to the original videos belong to their creators.'].join('\n');
}
