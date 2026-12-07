import { readLocal } from '@/lib/storage';
import type { Fact, FactDraft, FactPost } from '../types';

export const FACTS_KEY = 'couture-facts:v2';
export const emptyDraft: FactDraft = { headline: '', description: '', notes: '', source: '', media: { items: [] } };

const MEDIA_URL = /^(media:|data:image\/|data:video\/|https:\/\/)/;
const X_HANDLE = /^[A-Za-z0-9_]{1,50}$/;
const BLUESKY_HANDLE = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$/;
function normalizePost(value: unknown): FactPost | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const post = value as Partial<FactPost>;
  const bluesky = post.platform === 'bluesky';
  if (typeof post.username !== 'string' || !(bluesky ? BLUESKY_HANDLE : X_HANDLE).test(post.username) || typeof post.url !== 'string' || !post.url.startsWith('https://')) return undefined;
  return {
    ...(bluesky ? { platform: 'bluesky' as const } : {}), url: post.url.slice(0, 500), username: post.username,
    name: typeof post.name === 'string' && post.name.trim() ? post.name.slice(0, 100) : post.username,
    ...(typeof post.avatar === 'string' && /^(media:|data:image\/|https:\/\/)/.test(post.avatar) ? { avatar: post.avatar } : {}),
  };
}

export function normalizeFact(value: unknown): Fact | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<Fact>;
  if (typeof item.id !== 'string' || typeof item.headline !== 'string' || !item.headline.trim()) return null;
  const post = normalizePost(item.post);
  return {
    id: item.id, headline: item.headline.slice(0, 300),
    description: typeof item.description === 'string' ? item.description.slice(0, 1600) : '',
    notes: typeof item.notes === 'string' ? item.notes.slice(0, 4000) : '',
    source: typeof item.source === 'string' ? item.source.slice(0, 500) : '',
    createdAt: typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt)) ? item.createdAt : new Date().toISOString(),
    media: { items: Array.isArray(item.media?.items) ? item.media.items.filter(media =>
      media && ['image', 'video'].includes(media.type) && typeof media.url === 'string' && MEDIA_URL.test(media.url)
    ) : [] },
    ...(post ? { post } : {}),
  };
}

export function loadFacts(): Fact[] {
  const saved = readLocal<{ facts?: unknown[] }>(FACTS_KEY, {});
  if (Array.isArray(saved.facts)) return saved.facts.map(normalizeFact).filter((fact): fact is Fact => !!fact);
  const legacy = readLocal<{ news?: unknown[]; queue?: string[] }>('couture-studio:v1', {});
  if (Array.isArray(legacy.news)) {
    const facts = legacy.news.map(normalizeFact).filter((fact): fact is Fact => !!fact);
    const queue = Array.isArray(legacy.queue) ? legacy.queue : [];
    return [...queue.map(id => facts.find(fact => fact.id === id)).filter((fact): fact is Fact => !!fact), ...facts.filter(fact => !queue.includes(fact.id))];
  }
  return [];
}
