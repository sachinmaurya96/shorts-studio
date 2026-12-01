import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FactsProvider } from '@/features/shorts/state/FactsProvider';
import { useFacts } from '@/features/shorts/state/facts-context';
import { FACTS_KEY, emptyDraft } from '@/features/shorts/lib/factLibrary';
import { useLocalState } from '@/hooks/useLocalState';

beforeEach(() => { localStorage.clear(); vi.restoreAllMocks(); });
const draft = (headline: string) => ({ ...emptyDraft, headline, description: 'On-screen explanation', notes: 'Private talking points' });

describe('single-page studio persistence', () => {
  it('migrates legacy facts in queue order without losing unqueued facts or changing the old data', () => {
    const legacy = { news: [{ id: 'a', headline: 'Fact A', createdAt: '2026-11-30T10:00:00Z' }, { id: 'b', headline: 'Fact B' }, { id: 'c', headline: 'Fact C' }], queue: ['b', 'a'] };
    localStorage.setItem('couture-studio:v1', JSON.stringify(legacy));
    const { result } = renderHook(() => useFacts(), { wrapper: FactsProvider });
    expect(result.current.facts.map(fact => fact.id)).toEqual(['b', 'a', 'c']);
    expect(JSON.parse(localStorage.getItem('couture-studio:v1')!)).toEqual(legacy);
    expect(result.current.facts[1].createdAt).toBe('2026-11-30T10:00:00Z');
  });
  it('persists additions, private notes, and reordered facts after a remount', () => {
    const first = renderHook(() => useFacts(), { wrapper: FactsProvider });
    let b = '';
    act(() => { first.result.current.addFact(draft('Fact A')); b = first.result.current.addFact(draft('Fact B')); });
    act(() => first.result.current.moveFact(b, -1));
    first.unmount();
    const restored = renderHook(() => useFacts(), { wrapper: FactsProvider });
    expect(restored.result.current.facts.map(fact => fact.headline)).toEqual(['Fact B', 'Fact A']);
    expect(restored.result.current.facts[0].notes).toBe('Private talking points');
    expect(restored.result.current.facts[0].description).toBe('On-screen explanation');
  });
  it('edits, duplicates, removes and restores a fact at its original position', () => {
    const { result } = renderHook(() => useFacts(), { wrapper: FactsProvider });
    let id = '';
    act(() => { id = result.current.addFact(draft('Original')); });
    act(() => result.current.updateFact(id, draft('Improved')));
    act(() => result.current.duplicateFact(id));
    expect(result.current.facts.map(fact => fact.headline)).toEqual(['Improved', 'Improved']);
    const removed = result.current.facts[0];
    act(() => result.current.removeFact(id));
    act(() => result.current.restoreFact(removed, 0));
    expect(result.current.facts[0]).toEqual(removed);
    expect(result.current.facts).toHaveLength(2);
  });
  it('saves framing independently for each visual and restores it after reload', () => {
    const first = renderHook(() => useFacts(), { wrapper: FactsProvider });
    let id = '';
    act(() => { id = first.result.current.addFact({ ...draft('Two visuals'), media: { items: [{ type: 'image', url: 'media:first' }, { type: 'video', url: 'media:second' }] } }); });
    act(() => first.result.current.updateMedia(id, 0, { zoom: 2, panX: -70, rotation: 90 }));
    act(() => first.result.current.updateMedia(id, 1, { fit: 'contain', playbackRate: .5, loop: false }));
    first.unmount();
    const restored = renderHook(() => useFacts(), { wrapper: FactsProvider });
    expect(restored.result.current.facts[0].media.items[0].presentation).toEqual({ zoom: 2, panX: -70, rotation: 90 });
    expect(restored.result.current.facts[0].media.items[1].presentation).toEqual({ fit: 'contain', playbackRate: .5, loop: false });
  });
  it('preserves an intentionally empty library instead of restoring legacy facts again', () => {
    localStorage.setItem(FACTS_KEY, JSON.stringify({ version: 2, facts: [] }));
    localStorage.setItem('couture-studio:v1', JSON.stringify({ news: [{ id: 'a', headline: 'Old fact' }] }));
    const { result } = renderHook(() => useFacts(), { wrapper: FactsProvider });
    expect(result.current.facts).toEqual([]);
  });
  it('merges imported facts without overwriting or duplicating existing facts', () => {
    const { result } = renderHook(() => useFacts(), { wrapper: FactsProvider });
    let id = '';
    act(() => { id = result.current.addFact(draft('Keep me')); });
    act(() => result.current.mergeFacts([{ ...result.current.facts[0], headline: 'Overwrite attempt' }, { ...result.current.facts[0], id: 'imported' }]));
    expect(result.current.facts.find(fact => fact.id === id)?.headline).toBe('Keep me');
    expect(result.current.facts).toHaveLength(2);
  });
  it('recovers from malformed saved JSON', () => {
    localStorage.setItem(FACTS_KEY, '{broken json');
    const { result } = renderHook(() => useFacts(), { wrapper: FactsProvider });
    expect(result.current.facts).toEqual([]);
  });
  it('exposes storage failures to the interface', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError'); });
    const { result } = renderHook(() => useFacts(), { wrapper: FactsProvider });
    await waitFor(() => expect(result.current.storageError).toContain('could not be saved'));
  });
  it('retains unfinished editor drafts and merges new setting defaults', () => {
    const first = renderHook(() => useLocalState('draft-test', { headline: '', theme: 'midnight' }));
    act(() => first.result.current[1]({ headline: 'My unfinished fact', theme: 'paper' }));
    first.unmount();
    const restored = renderHook(() => useLocalState('draft-test', { headline: '', theme: 'midnight', cameraZoom: 1 }));
    expect(restored.result.current[0]).toEqual({ headline: 'My unfinished fact', theme: 'paper', cameraZoom: 1 });
  });
});
