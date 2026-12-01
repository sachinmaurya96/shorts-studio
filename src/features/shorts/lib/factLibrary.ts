import { readLocal } from '@/lib/storage';
import type { Fact, FactDraft } from '../types';

export const FACTS_KEY = 'couture-facts:v2';
export const emptyDraft: FactDraft = { headline: '', description: '', notes: '', source: '', media: { items: [] } };

export function normalizeFact(value: unknown): Fact | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Partial<Fact>;
  if (typeof item.id !== 'string' || typeof item.headline !== 'string' || !item.headline.trim()) return null;
  return {
    id: item.id, headline: item.headline.slice(0, 300),
    description: typeof item.description === 'string' ? item.description.slice(0, 1600) : '',
    notes: typeof item.notes === 'string' ? item.notes.slice(0, 4000) : '',
    source: typeof item.source === 'string' ? item.source.slice(0, 500) : '',
    createdAt: typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt)) ? item.createdAt : new Date().toISOString(),
    media: { items: Array.isArray(item.media?.items) ? item.media.items.filter(media =>
      media && ['image', 'video'].includes(media.type) && typeof media.url === 'string' && /^(media:|data:image\/|data:video\/|https:\/\/)/.test(media.url)
    ) : [] },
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
