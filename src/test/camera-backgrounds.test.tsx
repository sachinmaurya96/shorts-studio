import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CameraPanel } from '@/features/shorts/components/CameraPanel';
import { useStudioSettings } from '@/features/shorts/hooks/useStudioSettings';
import { cameraBackgroundPreset } from '@/features/shorts/lib/cameraBackgrounds';
import type { useCamera } from '@/features/shorts/hooks/useCamera';

const camera = { isActive: false, isStarting: false, error: null, startCamera: vi.fn(), stopCamera: vi.fn() } as unknown as ReturnType<typeof useCamera>;
function StudioCamera() {
  const { settings, setSettings } = useStudioSettings();
  return <CameraPanel camera={camera} settings={settings} onChange={patch => setSettings(prev => ({ ...prev, ...patch }))} locked={false} recording={false} muted={false} onMute={() => {}} effectStatus="waiting" effectError={null} />;
}
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('professional camera backgrounds', () => {
  it('selects and restores a studio scene without losing a custom background', () => {
    localStorage.setItem('couture-shorts:v1', JSON.stringify({ cameraBackground: 'image', cameraBackgroundImage: 'media:my-custom-room' }));
    const view = render(<StudioCamera />);
    fireEvent.click(screen.getByRole('button', { name: /Studio backgrounds/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Use Podcast Studio background' }));
    expect(screen.getByRole('button', { name: 'Use Podcast Studio background' })).toHaveAttribute('aria-pressed', 'true');
    const stored = JSON.parse(localStorage.getItem('couture-shorts:v1')!);
    expect(stored.cameraBackground).toBe('preset');
    expect(stored.cameraBackgroundPreset).toBe('podcast-studio');
    expect(stored.cameraBackgroundImage).toBe('media:my-custom-room');
    view.unmount();
    render(<StudioCamera />);
    expect(screen.getByRole('button', { name: 'Use Podcast Studio background' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Original' }));
    expect(JSON.parse(localStorage.getItem('couture-shorts:v1')!).cameraBackground).toBe('none');
  });
  it('falls back to a bundled scene if a saved preset ID is no longer available', () => {
    expect(cameraBackgroundPreset('unavailable-preset').id).toBe('modern-office');
  });
});
