import { useEffect, useCallback, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, 
  ChevronRight, 
  Pause, 
  Play, 
  RotateCcw, 
  Square, 
  Maximize2,
  Monitor,
  Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNews } from '@/contexts/NewsContext';
import { SplitScreenLayout } from '@/components/broadcast/SplitScreenLayout';
import { CameraSplitScreenLayout } from '@/components/broadcast/CameraSplitScreenLayout';
import { EducationalLayout } from '@/components/broadcast/EducationalLayout';
import { ShortsLayout } from '@/components/broadcast/shorts/ShortsLayout';
import ShortsStudioPage from './ShortsStudioPage';
import { ReporterLayout } from '@/components/broadcast/ReporterLayout';
import { DrawingCanvas } from '@/components/broadcast/DrawingCanvas';
import type { DrawingTool, PenColor } from '@/components/broadcast/DrawingCanvas';
import { DrawingToolbar } from '@/components/broadcast/DrawingToolbar';
import { cn } from '@/lib/utils';

export default function BroadcastPage() {
  const navigate = useNavigate();
  const { 
    broadcast, 
    nextNews, 
    previousNews, 
    pauseBroadcast, 
    resumeBroadcast, 
    stopBroadcast,
    restartBroadcast,
    setYoutubeMode,
    setAspectRatio
  } = useNews();

  // Track animation key for triggering 3D animations on navigation
  const [animationKey, setAnimationKey] = useState(0);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [penColor, setPenColor] = useState<PenColor>('red');
  const [drawTool, setDrawTool] = useState<DrawingTool>('pen');
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const handleClearCanvas = useCallback(() => {
    const container = canvasContainerRef.current;
    if (!container) return;
    const canvas = container.querySelector('canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const currentNews = broadcast.selectedNews[broadcast.currentIndex];
  const isFirst = broadcast.currentIndex === 0;
  const isLast = broadcast.currentIndex === broadcast.selectedNews.length - 1;

  // Update animation key when current index changes
  useEffect(() => {
    setAnimationKey(prev => prev + 1);
    handleClearCanvas();
  }, [broadcast.currentIndex, handleClearCanvas]);

  // Keyboard controls
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowRight':
        if (!isLast) nextNews();
        break;
      case 'ArrowLeft':
        if (!isFirst) previousNews();
        break;
      case 'ArrowUp':
      case 'ArrowDown':
        handleClearCanvas();
        break;
      case ' ':
        e.preventDefault();
        if (broadcast.isPaused) resumeBroadcast(); else pauseBroadcast();
        break;
      case 'Escape':
        if (broadcast.youtubeMode) setYoutubeMode(false);
        break;
      case 'f':
        setYoutubeMode(!broadcast.youtubeMode);
        break;
    }
  }, [isFirst, isLast, broadcast.isPaused, broadcast.youtubeMode, nextNews, previousNews, pauseBroadcast, resumeBroadcast, setYoutubeMode, handleClearCanvas]);

  useEffect(() => {
    if (broadcast.template === 'shorts-facts') return;
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown, broadcast.template]);

  const handleStop = () => {
    stopBroadcast();
    navigate('/broadcast-queue');
  };

  if (broadcast.template === 'shorts-facts') return <ShortsStudioPage />;

  if (!broadcast.isLive || broadcast.selectedNews.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center glass-card p-8"
        >
          <Monitor className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold text-foreground mb-2">
            No Active Broadcast
          </h2>
          <p className="text-muted-foreground mb-6">
            Start a broadcast from the Queue page.
          </p>
          <Button 
            onClick={() => navigate('/broadcast-queue')}
            className="control-btn-secondary"
          >
            Go to Queue
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn(
      'transition-all duration-300',
      broadcast.youtubeMode && 'fixed inset-0 z-50 bg-background'
    )}>
      {/* Broadcast Screen */}
      <div 
        ref={canvasContainerRef}
        className={cn(
          'relative overflow-hidden',
          broadcast.youtubeMode
            ? (broadcast.aspectRatio === '9:16')
              ? 'h-screen aspect-[9/16] mx-auto rounded-none'
              : 'h-screen rounded-none'
            : (broadcast.aspectRatio === '9:16')
              ? 'aspect-[9/16] max-h-[85vh] max-w-sm mx-auto'
              : 'aspect-video max-h-[70vh]'
        )}
      >
        {/* Drawing Toolbar */}
        <DrawingToolbar
          isDrawing={isDrawingMode}
          penColor={penColor}
          activeTool={drawTool}
          onToggleDrawing={() => setIsDrawingMode(prev => !prev)}
          onColorChange={setPenColor}
          onToolChange={setDrawTool}
          onClear={handleClearCanvas}
        />

        {/* Drawing Canvas Overlay */}
        <DrawingCanvas isActive={isDrawingMode} penColor={penColor} tool={drawTool} />
        {/* Layout selection */}
        {currentNews && (
          broadcast.aspectRatio === '9:16' ? (
            <ShortsLayout
              currentNews={currentNews}
              currentIndex={broadcast.currentIndex}
              totalItems={broadcast.selectedNews.length}
              animationKey={animationKey}
            />
          ) : broadcast.template === 'reporter' ? (
            <ReporterLayout
              currentNews={currentNews}
              currentIndex={broadcast.currentIndex}
              totalItems={broadcast.selectedNews.length}
              animationKey={animationKey}
              youtubeMode={broadcast.youtubeMode}
            />
          ) : broadcast.template === 'educational' ? (
            <EducationalLayout
              currentNews={currentNews}
              currentIndex={broadcast.currentIndex}
              totalItems={broadcast.selectedNews.length}
              animationKey={animationKey}
            />
          ) : broadcast.template === 'camera' ? (
            <CameraSplitScreenLayout
              currentNews={currentNews}
              currentIndex={broadcast.currentIndex}
              totalItems={broadcast.selectedNews.length}
              animationKey={animationKey}
              youtubeMode={broadcast.youtubeMode}
            />
          ) : (
            <SplitScreenLayout
              currentNews={currentNews}
              currentIndex={broadcast.currentIndex}
              totalItems={broadcast.selectedNews.length}
              animationKey={animationKey}
              youtubeMode={broadcast.youtubeMode}
            />
          )
        )}

        {/* Pause Overlay */}
        <AnimatePresence>
          {broadcast.isPaused && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center z-20"
            >
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.8 }}
                className="text-center"
              >
                <Pause className="h-16 w-16 text-foreground mx-auto mb-4" />
                <p className="text-xl font-semibold text-foreground">Broadcast Paused</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls (hidden in YouTube mode) */}
      {!broadcast.youtubeMode && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 glass-card p-4"
        >
          <div className="flex items-center justify-between">
            {/* Left Controls */}
            <div className="flex items-center gap-2">
              <Button
                onClick={handleStop}
                variant="ghost"
                className="gap-2 text-destructive hover:text-destructive"
              >
                <Square className="h-4 w-4" />
                Stop
              </Button>
              <Button
                onClick={restartBroadcast}
                variant="ghost"
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Restart
              </Button>
            </div>

            {/* Center Controls */}
            <div className="flex items-center gap-3">
              <Button
                onClick={previousNews}
                disabled={isFirst}
                className="control-btn"
              >
                <ChevronLeft className="h-5 w-5" />
                Previous
              </Button>
              
              <Button
                onClick={broadcast.isPaused ? resumeBroadcast : pauseBroadcast}
                className="control-btn-primary h-14 w-14 rounded-full p-0"
              >
                {broadcast.isPaused ? (
                  <Play className="h-6 w-6" />
                ) : (
                  <Pause className="h-6 w-6" />
                )}
              </Button>

              <Button
                onClick={nextNews}
                disabled={isLast}
                className="control-btn"
              >
                Next
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setAspectRatio(broadcast.aspectRatio === '16:9' ? '9:16' : '16:9')}
                variant="ghost"
                className="gap-2"
              >
                {broadcast.aspectRatio === '16:9' ? (
                  <Smartphone className="h-4 w-4" />
                ) : (
                  <Monitor className="h-4 w-4" />
                )}
                {broadcast.aspectRatio === '16:9' ? 'Shorts' : 'Standard'}
              </Button>
              <Button
                onClick={() => setYoutubeMode(true)}
                className="control-btn-secondary"
              >
                <Maximize2 className="h-4 w-4" />
                YouTube Mode
              </Button>
            </div>
          </div>
        </motion.div>
      )}

      {/* YouTube Mode: Press Escape to exit (no visible button) */}
    </div>
  );
}
