import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaReframeOverlay } from '@/features/shorts/components/MediaReframeOverlay';
import { mediaPresentation } from '@/features/shorts/lib/mediaPresentation';

afterEach(cleanup);

function setup() {
  const element = new Image();
  Object.defineProperties(element, { naturalWidth: { value: 1600 }, naturalHeight: { value: 900 } });
  const onChange = vi.fn();
  render(<MediaReframeOverlay element={element} presentation={mediaPresentation({ type: 'image', url: 'test', presentation: { fit: 'cover', zoom: 2 } })} region={{ x: 0, y: 0, width: 1, height: .5 }} onChange={onChange} />);
  const surface = screen.getByRole('group', { name: 'Drag visual to reposition it' });
  surface.getBoundingClientRect = () => ({ width: 200, height: 200, x: 0, y: 0, top: 0, left: 0, right: 200, bottom: 200, toJSON: () => ({}) });
  surface.setPointerCapture = vi.fn();
  surface.hasPointerCapture = () => true;
  surface.releasePointerCapture = vi.fn();
  function pointer(type: string, x: number, y: number, pointerId = 1, button = 0) {
    const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    fireEvent(surface, event);
  }
  return { surface, onChange, pointer };
}

describe('direct preview positioning', () => {
  it('follows a held pointer, clamps to the crop bounds, and stops on release', () => {
    const { surface, onChange, pointer } = setup();
    pointer('pointerdown', 100, 100);
    expect(surface.setPointerCapture).toHaveBeenCalledWith(1);
    pointer('pointermove', 150, 125);
    expect(onChange).toHaveBeenLastCalledWith({ panX: 50 / (2300 / 9) * 100, panY: 25 });
    pointer('pointermove', 2000, -2000);
    expect(onChange).toHaveBeenLastCalledWith({ panX: 100, panY: -100 });
    pointer('pointerup', 2000, -2000);
    expect(surface.releasePointerCapture).toHaveBeenCalledWith(1);
    onChange.mockClear();
    pointer('pointermove', 0, 0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ignores secondary clicks and unrelated pointers, and cancels cleanly', () => {
    const { onChange, pointer } = setup();
    pointer('pointerdown', 100, 100, 1, 2);
    pointer('pointermove', 150, 125);
    expect(onChange).not.toHaveBeenCalled();
    pointer('pointerdown', 100, 100);
    pointer('pointermove', 150, 125, 2);
    expect(onChange).not.toHaveBeenCalled();
    pointer('pointercancel', 100, 100);
    pointer('pointermove', 150, 125);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('supports precise keyboard adjustments and centering', () => {
    const { surface, onChange } = setup();
    fireEvent.keyDown(surface, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ panX: 2, panY: 0 });
    fireEvent.keyDown(surface, { key: 'ArrowUp', shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith({ panX: 0, panY: -10 });
    fireEvent.keyDown(surface, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith({ panX: 0, panY: 0 });
    fireEvent.doubleClick(surface);
    expect(onChange).toHaveBeenLastCalledWith({ panX: 0, panY: 0 });
  });
});
