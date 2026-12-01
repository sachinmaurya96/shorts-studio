import { useRef, useCallback, useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export type DrawingTool = 'pen' | 'square' | 'circle' | 'arrow' | 'eraser';
export type PenColor = 'red' | 'green' | 'yellow';

interface DrawingCanvasProps {
  isActive: boolean;
  penColor: PenColor;
  tool: DrawingTool;
}

const COLORS: Record<PenColor, string> = {
  red: '#ef4444',
  green: '#22c55e',
  yellow: '#eab308',
};

export function DrawingCanvas({ isActive, penColor, tool }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const startPos = useRef<{ x: number; y: number } | null>(null);
  const snapshot = useRef<ImageData | null>(null);

  // Ctrl straight-line drawing (no click needed)
  const ctrlDrawing = useRef(false);
  const mousePos = useRef<{ x: number; y: number } | null>(null);
  const penColorRef = useRef(penColor);
  const [ctrlActive, setCtrlActive] = useState(false);

  // Keep ref in sync with prop
  useEffect(() => {
    penColorRef.current = penColor;
  }, [penColor]);

  // Resize canvas to match parent
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver(() => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      tempCtx?.drawImage(canvas, 0, 0);

      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
      }
    });

    const parent = canvas.parentElement;
    if (parent) {
      resizeObserver.observe(parent);
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    return () => resizeObserver.disconnect();
  }, []);

  // Ctrl hold-to-draw: global listeners for keyboard + mouse tracking
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getCanvasPos = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const applyStrokeNative = (ctx: CanvasRenderingContext2D) => {
      const color = COLORS[penColorRef.current];
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
    };

    const onMouseMove = (e: MouseEvent) => {
      mousePos.current = getCanvasPos(e);

      if (!ctrlDrawing.current || !snapshot.current || !startPos.current) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Restore snapshot and redraw straight line preview
      ctx.putImageData(snapshot.current, 0, 0);

      const pos = mousePos.current;
      const start = startPos.current;
      const dx = Math.abs(pos.x - start.x);
      const dy = Math.abs(pos.y - start.y);

      // Lock to horizontal or vertical
      const endPos = dx > dy
        ? { x: pos.x, y: start.y }
        : { x: start.x, y: pos.y };

      applyStrokeNative(ctx);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(endPos.x, endPos.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isActive || e.key !== 'Control' || ctrlDrawing.current) return;
      if (!mousePos.current) return;

      ctrlDrawing.current = true;
      setCtrlActive(true);
      startPos.current = { ...mousePos.current };

      const ctx = canvas.getContext('2d');
      if (ctx) {
        snapshot.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== 'Control') return;
      ctrlDrawing.current = false;
      setCtrlActive(false);
      snapshot.current = null;
      startPos.current = null;
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isActive]);

  const getPosition = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e) {
      const touch = e.touches[0];
      return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
    }
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }, []);

  const applyStroke = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = COLORS[penColor];
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = COLORS[penColor];
    ctx.shadowBlur = 6;
  }, [penColor]);

  const drawArrow = useCallback((ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }) => {
    const headLen = 16;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);

    applyStroke(ctx);
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - headLen * Math.cos(angle - Math.PI / 6), to.y - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - headLen * Math.cos(angle + Math.PI / 6), to.y - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
    ctx.shadowBlur = 0;
  }, [applyStroke]);

  const drawShape = useCallback((ctx: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }) => {
    applyStroke(ctx);

    if (tool === 'square') {
      const x = Math.min(from.x, to.x);
      const y = Math.min(from.y, to.y);
      const w = Math.abs(to.x - from.x);
      const h = Math.abs(to.y - from.y);
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.stroke();
    } else if (tool === 'circle') {
      const cx = (from.x + to.x) / 2;
      const cy = (from.y + to.y) / 2;
      const rx = Math.abs(to.x - from.x) / 2;
      const ry = Math.abs(to.y - from.y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tool === 'arrow') {
      drawArrow(ctx, from, to);
    }

    ctx.shadowBlur = 0;
  }, [tool, applyStroke, drawArrow]);

  // Click-based drawing (pen tool + shapes)
  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isActive || ctrlDrawing.current) return;
    e.preventDefault();
    isDrawing.current = true;
    const pos = getPosition(e);
    lastPos.current = pos;
    startPos.current = pos;

    if (tool !== 'pen') {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && canvas) {
        snapshot.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      }
    }
  }, [isActive, getPosition, tool]);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing.current || !isActive || ctrlDrawing.current) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    const pos = getPosition(e);
    if (!pos || !startPos.current) return;

    if (tool === 'eraser') {
      if (!lastPos.current) return;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      lastPos.current = pos;
      return;
    }

    if (tool !== 'pen') {
      if (snapshot.current) {
        ctx.putImageData(snapshot.current, 0, 0);
      }
      drawShape(ctx, startPos.current, pos);
      return;
    }

    if (!lastPos.current) return;

    applyStroke(ctx);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ctx.shadowBlur = 0;

    lastPos.current = pos;
  }, [isActive, getPosition, tool, drawShape, applyStroke]);

  const stopDrawing = useCallback(() => {
    if (ctrlDrawing.current) return;
    isDrawing.current = false;
    lastPos.current = null;
    snapshot.current = null;
  }, []);

  // Enable pointer events when drawing mode is active OR Ctrl is held
  const enablePointerEvents = isActive || ctrlActive;

  return (
    <canvas
      data-drawing-canvas
      ref={canvasRef}
      className={cn(
        'absolute inset-0 z-[25]',
        !enablePointerEvents ? 'pointer-events-none' : tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'
      )}
      onMouseDown={startDrawing}
      onMouseMove={draw}
      onMouseUp={stopDrawing}
      onMouseLeave={stopDrawing}
      onTouchStart={startDrawing}
      onTouchMove={draw}
      onTouchEnd={stopDrawing}
    />
  );
}
