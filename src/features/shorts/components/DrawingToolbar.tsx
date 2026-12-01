import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pen, Eraser, Square, Circle, MoveRight, Trash2, MousePointer2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DrawingTool, PenColor } from './DrawingCanvas';

interface DrawingToolbarProps {
  isDrawing: boolean;
  penColor: PenColor;
  activeTool: DrawingTool;
  onToggleDrawing: () => void;
  onColorChange: (color: PenColor) => void;
  onToolChange: (tool: DrawingTool) => void;
  onClear: () => void;
}

const TOOL_BUTTONS: { tool: DrawingTool; icon: typeof Pen; label: string }[] = [
  { tool: 'pen', icon: Pen, label: 'Freehand Pen' },
  { tool: 'square', icon: Square, label: 'Rectangle' },
  { tool: 'circle', icon: Circle, label: 'Circle' },
  { tool: 'arrow', icon: MoveRight, label: 'Arrow' },
  { tool: 'eraser', icon: Eraser, label: 'Manual Eraser' },
];

const COLOR_BUTTONS: { color: PenColor; tw: string; shadow: string; label: string }[] = [
  { color: 'red', tw: 'bg-red-500', shadow: 'shadow-red-500/40', label: 'Red' },
  { color: 'green', tw: 'bg-green-500', shadow: 'shadow-green-500/40', label: 'Green' },
  { color: 'yellow', tw: 'bg-yellow-500', shadow: 'shadow-yellow-500/40', label: 'Yellow' },
];

export function DrawingToolbar({
  isDrawing,
  penColor,
  activeTool,
  onToggleDrawing,
  onColorChange,
  onToolChange,
  onClear,
}: DrawingToolbarProps) {
  const [expanded, setExpanded] = useState(false);

  const handleToggle = () => {
    if (isDrawing) {
      // If drawing is active, just collapse the dropdown
      setExpanded((v) => !v);
    } else {
      // Enable drawing and expand
      onToggleDrawing();
      setExpanded(true);
    }
  };

  const handleToolChange = (tool: DrawingTool) => {
    onToolChange(tool);
    if (!isDrawing) onToggleDrawing();
    setExpanded(false);
  };

  const handleColorChange = (color: PenColor) => {
    onColorChange(color);
    if (!isDrawing) onToggleDrawing();
    setExpanded(false);
  };

  const handleClear = () => {
    onClear();
    setExpanded(false);
  };

  

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute bottom-4 left-3 z-30 flex flex-col items-center gap-1 bg-background/80 backdrop-blur-md rounded-2xl px-1.5 py-2 border border-border/50 shadow-lg"
      >
        {/* Drawing Toggle */}
        <button
          onClick={handleToggle}
          className={cn(
            'p-2 rounded-full transition-all duration-200',
            isDrawing
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'hover:bg-muted text-muted-foreground'
          )}
          aria-label={expanded ? "Collapse drawing tools" : "Drawing tools"}
          aria-expanded={expanded}
          title={expanded ? 'Collapse tools' : 'Drawing tools'}
        >
          <Pen className="h-3.5 w-3.5" />
        </button>

        {/* Expanded tools */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center gap-1 overflow-hidden"
            >
              <button onClick={() => { if (isDrawing) onToggleDrawing(); setExpanded(false); }} aria-label="Stop drawing" title="Stop drawing" className="rounded-full p-2 text-muted-foreground hover:bg-muted"><MousePointer2 className="h-4 w-4" /></button>
              {/* Tool Selector */}
              {TOOL_BUTTONS.map(({ tool, icon: Icon, label }) => (
                <button
                  key={tool}
                  onClick={() => handleToolChange(tool)}
                  className={cn(
                    'p-2 rounded-full transition-all duration-200',
                    activeTool === tool
                      ? 'bg-accent text-accent-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                  aria-label={label}
                  title={label}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}

              {/* Divider */}
              <div className="h-px w-5 bg-border/50 my-0.5" />

              {/* Color Options */}
              {COLOR_BUTTONS.map(({ color, tw, shadow, label }) => (
                <button
                  key={color}
                  onClick={() => handleColorChange(color)}
                  className={cn(
                    'w-6 h-6 rounded-full border-2 transition-all duration-200',
                    tw,
                    penColor === color
                      ? `border-foreground scale-110 shadow-md ${shadow}`
                      : 'border-transparent opacity-60 hover:opacity-100'
                  )}
                  aria-label={`${label} pen`}
                  title={`${label} Pen`}
                />
              ))}

              {/* Divider */}
              <div className="h-px w-5 bg-border/50 my-0.5" />

              {/* Clear All */}
              <button
                onClick={handleClear}
                className="p-2 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                aria-label="Clear drawings"
                title="Clear All"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}
