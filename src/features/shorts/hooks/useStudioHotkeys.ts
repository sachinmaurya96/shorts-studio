import { useEffect } from 'react';
import type { CameraLayout } from '../types';
interface Options {
  onLayout: (layout: CameraLayout) => void; onPrevious: () => void; onNext: () => void;
  onPreviousMedia: () => void; onNextMedia: () => void;
  onVideoToggle?: () => void; onRecord: () => void; onPause: () => void; onFullscreen: () => void;
}
export function useStudioHotkeys(options: Options) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || target.closest('input, textarea, select, [contenteditable="true"], [role="switch"], [role="dialog"]')) return;
      if (['1', '2', '3', '4'].includes(event.key)) { options.onLayout(({ '1': 'split', '2': 'camera', '3': 'pip', '4': 'post' } as const)[event.key as '1' | '2' | '3' | '4']); return; }
      switch (event.key.toLowerCase()) {
        case 'arrowright': event.preventDefault(); options.onNext(); break;
        case 'arrowleft': event.preventDefault(); options.onPrevious(); break;
        case 'arrowup': event.preventDefault(); options.onPreviousMedia(); break;
        case 'arrowdown': event.preventDefault(); options.onNextMedia(); break;
        case 'v': options.onVideoToggle?.(); break;
        case 'r': options.onRecord(); break;
        case ' ': if (target.closest('button, a')) return; event.preventDefault(); options.onPause(); break;
        case 'f': options.onFullscreen(); break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [options]);
}
