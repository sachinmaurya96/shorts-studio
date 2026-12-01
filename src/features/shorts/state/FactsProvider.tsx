import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FactsContext } from './facts-context';
import { FACTS_KEY, loadFacts } from '../lib/factLibrary';
import type { Fact, FactDraft, MediaPresentation } from '../types';

export function FactsProvider({ children }: { children: ReactNode }) {
  const [facts, setFacts] = useState(loadFacts);
  const [storageError, setStorageError] = useState<string | null>(null);
  useEffect(() => {
    try { localStorage.setItem(FACTS_KEY, JSON.stringify({ version: 2, facts })); setStorageError(null); }
    catch { setStorageError('Your latest changes could not be saved. Browser storage may be full or disabled. Export a backup before closing.'); }
  }, [facts]);
  const addFact = useCallback((draft: FactDraft) => {
    const id = crypto.randomUUID();
    setFacts(prev => [...prev, { ...draft, id, createdAt: new Date().toISOString() }]);
    return id;
  }, []);
  const updateFact = useCallback((id: string, draft: FactDraft) => setFacts(prev => prev.map(fact => fact.id === id ? { ...fact, ...draft } : fact)), []);
  const updateMedia = useCallback((factId: string, index: number, patch: Partial<MediaPresentation>) => setFacts(prev => prev.map(fact => fact.id === factId ? {
    ...fact, media: { items: fact.media.items.map((asset, i) => i === index ? { ...asset, presentation: { ...asset.presentation, ...patch } } : asset) },
  } : fact)), []);
  const removeFact = useCallback((id: string) => setFacts(prev => prev.filter(fact => fact.id !== id)), []);
  const restoreFact = useCallback((fact: Fact, index: number) => setFacts(prev => {
    if (prev.some(item => item.id === fact.id)) return prev;
    const next = [...prev]; next.splice(index, 0, fact); return next;
  }), []);
  const moveFact = useCallback((id: string, direction: -1 | 1) => setFacts(prev => {
    const index = prev.findIndex(fact => fact.id === id), target = index + direction;
    if (index < 0 || target < 0 || target >= prev.length) return prev;
    const next = [...prev]; [next[index], next[target]] = [next[target], next[index]]; return next;
  }), []);
  const duplicateFact = useCallback((id: string) => {
    const original = facts.find(fact => fact.id === id);
    if (!original) return;
    const duplicateId = crypto.randomUUID();
    setFacts(prev => { const next = [...prev]; next.splice(next.findIndex(fact => fact.id === id) + 1, 0, { ...original, id: duplicateId, createdAt: new Date().toISOString() }); return next; });
    return duplicateId;
  }, [facts]);
  const mergeFacts = useCallback((incoming: Fact[]) => setFacts(prev => {
    const known = new Set(prev.map(fact => fact.id));
    return [...prev, ...incoming.filter(fact => { if (known.has(fact.id)) return false; known.add(fact.id); return true; })];
  }), []);
  return <FactsContext.Provider value={{ facts, storageError, addFact, updateFact, updateMedia, removeFact, restoreFact, moveFact, duplicateFact, mergeFacts }}>{children}</FactsContext.Provider>;
}
