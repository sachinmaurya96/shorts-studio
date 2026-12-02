import { renderShorts } from './renderShorts';

export const FACT_FADE_MS = 300;
const MEDIA_WAIT_MS = 1000;
type FrameOptions = Parameters<typeof renderShorts>[1];

/** Blend the last displayed frame into the next fact without replacing the capture canvas. */
export function createFactTransition(ctx: CanvasRenderingContext2D) {
  let factId: string | null = null;
  let width = 0, height = 0;
  let outgoing: HTMLCanvasElement | null = null;
  let waitingSince: number | null = null;
  let startedAt: number | null = null;

  const reset = () => { waitingSince = null; startedAt = null; };
  return {
    draw(options: FrameOptions, time: number, mediaError = false) {
      const canvas = ctx.canvas;
      const resized = width !== canvas.width || height !== canvas.height;
      if (resized) { width = canvas.width; height = canvas.height; reset(); }
      if (factId !== options.fact.id) {
        if (factId !== null && !resized) {
          outgoing ??= document.createElement('canvas');
          outgoing.width = width; outgoing.height = height;
          const snapshot = outgoing.getContext('2d');
          if (snapshot) {
            // A rapid second navigation starts from the current blend, avoiding a flash.
            snapshot.drawImage(canvas, 0, 0);
            waitingSince = time; startedAt = null;
          } else reset();
        }
        factId = options.fact.id;
      }

      if (waitingSince !== null) {
        const media = options.media;
        const ready = options.settings.layout === 'camera' || !options.fact.media.items.length || mediaError || (media && (
          media instanceof HTMLVideoElement ? media.readyState >= 2 : media.complete && media.naturalWidth > 0
        ));
        // Keep the outgoing image while the next source loads, with a bounded fallback.
        if (!ready && time - waitingSince < MEDIA_WAIT_MS) return;
        waitingSince = null; startedAt = time;
      }

      renderShorts(ctx, options);
      if (startedAt === null || !outgoing) return;
      const progress = Math.min(1, Math.max(0, (time - startedAt) / FACT_FADE_MS));
      if (progress === 1) { reset(); return; }
      const eased = progress * progress * (3 - 2 * progress);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1 - eased;
      ctx.drawImage(outgoing, 0, 0);
      ctx.restore();
    },
    dispose() {
      if (outgoing) { outgoing.width = 0; outgoing.height = 0; outgoing = null; }
      reset();
    },
  };
}
