import { useRef } from 'react';
import { mediaGeometry } from '../lib/mediaPresentation';
import { sourceSize } from '../lib/canvas';
import type { Rect } from '../lib/layoutGeometry';
import type { MediaPresentation } from '../types';

/** `region` is the visual's area as fractions of the stage. */
export function MediaReframeOverlay({ element, presentation, onChange, region }: {
  element: HTMLImageElement | HTMLVideoElement | null; presentation: MediaPresentation;
  onChange: (patch: Partial<MediaPresentation>) => void; region: Rect;
}) {
  const gesture = useRef<{ pointerId: number; x: number; y: number; panX: number; panY: number; travelX: number; travelY: number } | null>(null);
  return <div className="media-reframe-overlay" style={{ left: `${region.x * 100}%`, top: `${region.y * 100}%`, width: `${region.width * 100}%`, height: `${region.height * 100}%` }} role="group" aria-label="Drag visual to reposition it" tabIndex={0}
    aria-description="Click and hold, then move your touchpad or mouse to reposition. Double-click or press Home to center. Arrow keys move the visual. Zoom in for more movement."
    onPointerDown={event => {
      if (!element || event.button !== 0 || gesture.current) return;
      const [sw, sh] = sourceSize(element);
      if (!sw || !sh) return;
      event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId);
      const bounds = event.currentTarget.getBoundingClientRect();
      const geometry = mediaGeometry(sw, sh, bounds.width, bounds.height, presentation);
      gesture.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, panX: presentation.panX, panY: presentation.panY, travelX: geometry.travelX, travelY: geometry.travelY };
    }}
    onPointerMove={event => {
      const start = gesture.current; if (!start || start.pointerId !== event.pointerId) return;
      const panX = start.travelX > 1 ? start.panX + (event.clientX - start.x) / start.travelX * 100 : start.panX;
      const panY = start.travelY > 1 ? start.panY + (event.clientY - start.y) / start.travelY * 100 : start.panY;
      onChange({ panX: Math.max(-100, Math.min(100, panX)), panY: Math.max(-100, Math.min(100, panY)) });
    }}
    onPointerUp={event => { if (gesture.current?.pointerId !== event.pointerId) return; gesture.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
    onPointerCancel={() => { gesture.current = null; }}
    onLostPointerCapture={() => { gesture.current = null; }}
    onDoubleClick={() => onChange({ panX: 0, panY: 0 })}
    onKeyDown={event => {
      if (event.key === 'Home') { event.preventDefault(); onChange({ panX: 0, panY: 0 }); return; }
      const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!direction) return;
      event.preventDefault(); event.stopPropagation();
      const step = event.shiftKey ? 10 : 2;
      onChange({ panX: Math.max(-100, Math.min(100, presentation.panX + direction[0] * step)), panY: Math.max(-100, Math.min(100, presentation.panY + direction[1] * step)) });
    }}>
    <span>Hold & drag to move</span>
  </div>;
}
