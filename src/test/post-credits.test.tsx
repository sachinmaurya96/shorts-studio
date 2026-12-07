import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { creditText, factCredit } from '@/features/shorts/lib/postCredits';
import { CreditCopy } from '@/features/shorts/components/CreditCopy';
import { useStageRecorder } from '@/features/shorts/hooks/useStageRecorder';

vi.mock('@/lib/storage', async importOriginal => ({ ...await importOriginal<typeof import('@/lib/storage')>(), storeMedia: vi.fn(async () => 'media:take') }));
vi.mock('sonner', () => ({ toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() } }));

const x = { url: 'https://x.com/MrDriveUganda/status/1', name: 'Mr Drive', username: 'MrDriveUganda' };
const bluesky = { platform: 'bluesky' as const, url: 'https://bsky.app/profile/bsky.app/post/3n2', name: 'Bluesky', username: 'bsky.app' };

describe('post credits', () => {
  it('credits the imported creator, or a source link for uploaded visuals', () => {
    expect(factCredit({ post: x, source: x.url })).toEqual(x);
    expect(factCredit({ post: { ...bluesky, avatar: 'media:old' }, source: '' })).toEqual(bluesky);
    expect(factCredit({ source: ' https://example.com/clip ' })).toEqual({ url: 'https://example.com/clip' });
    expect(factCredit({ source: 'my notes about the clip' })).toBeNull();
  });

  it('writes a ready-to-paste description credit', () => {
    expect(creditText([x])).toBe('Original video: Mr Drive (@MrDriveUganda) on X\nhttps://x.com/MrDriveUganda/status/1\nAll rights to the original video belong to its creator.');
    expect(creditText([{ ...bluesky, name: 'bsky.app' }])).toBe('Original video: @bsky.app on Bluesky\nhttps://bsky.app/profile/bsky.app/post/3n2\nAll rights to the original video belong to its creator.');
    expect(creditText([x, bluesky, { url: 'https://example.com/clip' }])).toBe([
      'Original videos:',
      '• Mr Drive (@MrDriveUganda) on X: https://x.com/MrDriveUganda/status/1',
      '• Bluesky (@bsky.app) on Bluesky: https://bsky.app/profile/bsky.app/post/3n2',
      '• https://example.com/clip',
      'All rights to the original videos belong to their creators.',
    ].join('\n'));
  });

  it('ignores missing or broken saved credits', () => {
    expect(creditText()).toBe('');
    expect(creditText([null, 'text', { url: 'javascript:alert(1)' }, { url: 'https://x.com/a/status/1', username: 42 }])).toBe('Original video: https://x.com/a/status/1\nAll rights to the original video belong to its creator.');
  });

  it('copies the credit from the side panel', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const view = render(<CreditCopy credits={[x]} label="Credit for your post description" />);
    expect(screen.getByRole('group', { name: 'Credit for your post description' }).querySelector('p')!.textContent).toBe(creditText([x]));
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Credit copied. Paste it into your post description.'));
    expect(writeText).toHaveBeenCalledWith(creditText([x]));
    view.rerender(<CreditCopy credits={[]} label="Credit for your post description" />);
    expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument();
  });
});

describe('credits on saved takes', () => {
  const stage = document.createElement('div'), source = document.createElement('canvas');
  source.dataset.recordingStage = ''; stage.append(source);
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('MediaRecorder', class {
      static isTypeSupported = () => true;
      state = 'inactive'; mimeType = 'video/mp4';
      ondataavailable?: (event: { data: Blob }) => void; onstop?: () => void;
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.ondataavailable?.({ data: new Blob(['take'], { type: 'video/mp4' }) }); this.onstop?.(); }
    });
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D);
    Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', { configurable: true, value: () => ({ getTracks: () => [], addTrack: vi.fn() }) });
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('saves the creators shown during the take, read when it stops', async () => {
    const shown = [x];
    const { result } = renderHook(() => useStageRecorder({ current: stage }));
    await act(async () => result.current.start(false, { format: 'mp4', quality: 'high' }, () => shown));
    shown.push(bluesky);
    await act(async () => result.current.stop());
    await waitFor(() => expect(result.current.status).toBe('idle'));
    expect(result.current.recordings[0].credits).toEqual([x, bluesky]);
    await act(async () => result.current.start(false));
    await act(async () => result.current.stop());
    await waitFor(() => expect(result.current.recordings).toHaveLength(2));
    expect(result.current.recordings[0]).not.toHaveProperty('credits');
  });
});
