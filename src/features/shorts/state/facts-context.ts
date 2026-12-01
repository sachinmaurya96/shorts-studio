import { createContext, useContext } from 'react';
import type { Fact, FactDraft, MediaPresentation } from '../types';
export interface FactsState {
  facts: Fact[];
  storageError: string | null;
  addFact: (draft: FactDraft) => string;
  updateFact: (id: string, draft: FactDraft) => void;
  updateMedia: (factId: string, index: number, patch: Partial<MediaPresentation>) => void;
  removeFact: (id: string) => void;
  restoreFact: (fact: Fact, index: number) => void;
  moveFact: (id: string, direction: -1 | 1) => void;
  duplicateFact: (id: string) => string | undefined;
  mergeFacts: (facts: Fact[]) => void;
}
export const FactsContext = createContext<FactsState | null>(null);
export function useFacts() {
  const context = useContext(FactsContext);
  if (!context) throw new Error('useFacts must be used within FactsProvider');
  return context;
}
