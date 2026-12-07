import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FactEditor } from '@/features/shorts/components/FactEditor';
import { FactsProvider } from '@/features/shorts/state/FactsProvider';
import { importPost } from '@/features/shorts/lib/postImport';
import { FACTS_KEY } from '@/features/shorts/lib/factLibrary';

vi.mock('@/features/shorts/lib/postImport', async importOriginal => ({ ...await importOriginal<typeof import('@/features/shorts/lib/postImport')>(), importPost: vi.fn() }));
vi.mock('@/hooks/useMediaUrl', () => ({ useMediaUrl: () => ({ url: '', error: false }) }));

beforeEach(() => { localStorage.clear(); vi.mocked(importPost).mockReset(); });
function ClosingEditor({ onSaved }: { onSaved: (id: string, imported: boolean) => void }) {
  const [open, setOpen] = useState(true);
  return <FactsProvider>{open && <FactEditor fact={null} onClose={() => setOpen(false)} onSaved={onSaved} />}</FactsProvider>;
}
const credit = { url: 'https://x.com/elonmusk/status/1585341984679469056', name: 'Elon Musk', username: 'elonmusk', avatar: 'media:avatar' };

describe('fact editor', () => {
  it('starts the next new fact empty after adding one', async () => {
    const onSaved = vi.fn();
    const first = render(<ClosingEditor onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText(/The hook/), { target: { value: 'First fact' } });
    await waitFor(() => expect(localStorage.getItem('couture-fact-draft:new')).toContain('First fact'));
    fireEvent.click(screen.getByRole('button', { name: 'Add to lineup' }));
    expect(onSaved).toHaveBeenCalledWith(expect.any(String), false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(localStorage.getItem('couture-fact-draft:new')).toBeNull();
    first.unmount();
    render(<FactsProvider><FactEditor fact={null} onClose={vi.fn()} onSaved={vi.fn()} /></FactsProvider>);
    expect(screen.getByLabelText(/The hook/)).toHaveValue('');
  });

  it('imports the creator and title from a post link and explains a refused video', async () => {
    vi.mocked(importPost).mockResolvedValue({ post: credit, text: 'Entering Twitter HQ – let that sink in! https://t.co/x', media: [], unavailable: 1 });
    const onSaved = vi.fn();
    render(<FactsProvider><FactEditor fact={null} fromPost onClose={vi.fn()} onSaved={onSaved} /></FactsProvider>);
    const link = screen.getByLabelText(/Start from an X or Bluesky post/);
    expect(link).toHaveFocus();
    fireEvent.change(link, { target: { value: credit.url } });
    fireEvent.keyDown(link, { key: 'Enter' });
    expect(await screen.findByText('@elonmusk')).toHaveAttribute('href', credit.url);
    expect(importPost).toHaveBeenCalledWith(credit.url, expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(screen.getByText(/X didn't allow this post's media to download/)).toBeInTheDocument();
    expect(screen.getByLabelText(/The hook/)).toHaveValue('Entering Twitter HQ – let that sink in!');
    fireEvent.click(screen.getByRole('button', { name: 'Add to lineup' }));
    expect(onSaved).toHaveBeenCalledWith(expect.any(String), true);
    await waitFor(() => expect(JSON.parse(localStorage.getItem(FACTS_KEY)!).facts[0]).toMatchObject({ post: credit, source: credit.url }));
  });

  it('removes the creator credit from a draft', async () => {
    vi.mocked(importPost).mockResolvedValue({ post: credit, text: 'Post', media: [], unavailable: 0 });
    render(<FactsProvider><FactEditor fact={null} onClose={vi.fn()} onSaved={vi.fn()} /></FactsProvider>);
    fireEvent.change(screen.getByLabelText(/Start from an X or Bluesky post/), { target: { value: credit.url } });
    fireEvent.click(screen.getByRole('button', { name: 'Import' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove creator credit' }));
    expect(screen.queryByText('@elonmusk')).not.toBeInTheDocument();
    expect(screen.getByText(/This post has no video or image/)).toBeInTheDocument();
  });
});
