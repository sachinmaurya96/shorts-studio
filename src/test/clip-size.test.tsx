import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaFramingControls } from '@/features/shorts/components/MediaFramingControls';
import { mediaPresentation } from '@/features/shorts/lib/mediaPresentation';
import type { FactMedia, MediaPresentation } from '@/features/shorts/types';

const asset: FactMedia = { type: 'video', url: 'media:clip', name: '@creator video' };
function controls(presentation: Partial<MediaPresentation>, clipSize: { width: number; height: number } | null, onChange = vi.fn()) {
  return <MediaFramingControls asset={asset} presentation={mediaPresentation({ ...asset, presentation })} onChange={onChange} dragging={false} onDragToggle={vi.fn()} visible clipSize={clipSize} />;
}
const slider = (name: RegExp) => screen.getByLabelText(name) as HTMLInputElement;

describe('X post clip size controls', () => {
  it('starts from the current size and fills the frame on the first resize', () => {
    const onChange = vi.fn();
    const view = render(controls({ fit: 'contain' }, { width: 1, height: .48 }, onChange));
    expect(slider(/Video width/).value).toBe('1');
    expect(slider(/Video height/).value).toBe('0.48');
    expect(screen.queryByRole('button', { name: 'Match video shape' })).not.toBeInTheDocument();
    fireEvent.change(slider(/Video height/), { target: { value: '0.8' } });
    expect(onChange).toHaveBeenLastCalledWith({ boxHeight: .8, fit: 'cover' });

    // After that, a deliberate Fit whole visual is kept while resizing.
    view.rerender(controls({ fit: 'contain', boxHeight: .8 }, { width: 1, height: .8 }, onChange));
    fireEvent.change(slider(/Video width/), { target: { value: '0.6' } });
    expect(onChange).toHaveBeenLastCalledWith({ boxWidth: .6 });
    fireEvent.click(screen.getByRole('button', { name: 'Match video shape' }));
    expect(onChange).toHaveBeenLastCalledWith({ boxWidth: undefined, boxHeight: undefined });
    fireEvent.click(screen.getByRole('button', { name: 'Reset framing' }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ boxWidth: undefined, boxHeight: undefined }));
  });

  it('only appears in the X post layout', () => {
    render(controls({}, null));
    expect(screen.queryByLabelText(/Video width/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Video height/)).not.toBeInTheDocument();
  });
});
