import { resolveMedia, storeMedia } from '@/lib/storage';
import { normalizeFact } from './factLibrary';
import type { Fact } from '../types';

async function portableUrl(url: string) {
  if (!url.startsWith('media:')) return url;
  const response = await fetch(await resolveMedia(url));
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob);
  });
}
export async function exportFacts(facts: Fact[]) {
  const portable = await Promise.all(facts.map(async fact => ({ ...fact, media: { items: await Promise.all(fact.media.items.map(async item => ({ ...item, url: await portableUrl(item.url) }))) } })));
  const blob = new Blob([JSON.stringify({ format: 'couture-facts', version: 1, facts: portable }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = `couture-facts-${new Date().toISOString().slice(0, 10)}.json`; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function importFacts(file: File): Promise<Fact[]> {
  if (file.size > 200 * 1024 * 1024) throw new Error('This backup is larger than 200 MB.');
  const value = JSON.parse(await file.text());
  if (value?.format !== 'couture-facts' || value.version !== 1 || !Array.isArray(value.facts)) throw new Error('Choose a Couture fact library backup (.json).');
  const facts = value.facts.map(normalizeFact).filter((fact: Fact | null): fact is Fact => !!fact);
  if (facts.length !== value.facts.length) throw new Error('This backup contains invalid facts. Your current lineup has not changed.');
  for (const fact of facts) {
    for (const item of fact.media.items) {
      if (item.url.startsWith('media:')) throw new Error('This backup is missing its media. Export a new backup from the original browser.');
      if (item.url.startsWith('data:')) item.url = await storeMedia(await (await fetch(item.url)).blob());
    }
  }
  return facts;
}
