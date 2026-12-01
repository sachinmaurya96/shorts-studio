import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VideoOff, Maximize2, Minimize2 } from 'lucide-react';
import { useCamera } from '@/hooks/useCamera';
import { NewsItem } from '@/types/news';
import { HeadlineDisplay } from './HeadlineDisplay';
import { MediaDisplay } from './MediaDisplay';


interface EducationalLayoutProps {
  currentNews: NewsItem;
  currentIndex: number;
  totalItems: number;
  animationKey: number;
}

export function EducationalLayout({
  currentNews,
  currentIndex,
  totalItems,
  animationKey,
}: EducationalLayoutProps) {
  const { isActive, error, startCamera, attachVideo } = useCamera();
  const [cameraExpanded, setCameraExpanded] = useState(false);
  const [showExpandIcon, setShowExpandIcon] = useState(false);

  const hasMedia = !!currentNews.media && currentNews.media.items.length > 0;

  useEffect(() => {
    startCamera();
  }, [startCamera]);

  return (
    <div className="absolute inset-0 bg-background">
      {/* Page counter */}
      <div className="absolute top-3 right-4 z-20 bg-muted/80 backdrop-blur-sm px-3 py-1 rounded-full">
        <span className="text-xs font-mono text-muted-foreground">
          {currentIndex + 1} / {totalItems}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {cameraExpanded ? (
          /* Expanded: Left camera, Right content */
          <motion.div
            key="expanded"
            className="absolute inset-0 flex gap-2 z-[5]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Left: Camera */}
            <motion.div
              className="w-1/2 h-full relative overflow-hidden bg-muted"
              initial={{ x: -30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              {isActive && !error ? (
                <video
                  ref={attachVideo}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <VideoOff className="h-12 w-12 text-muted-foreground" />
                </div>
              )}

              {/* Minimize button */}
              <button
                onClick={() => setCameraExpanded(false)}
                className="absolute top-3 right-3 p-2 rounded-full bg-background/70 backdrop-blur-sm hover:bg-background/90 transition-colors z-20 border border-border/50"
                title="Minimize camera"
              >
                <Minimize2 className="h-4 w-4 text-foreground" />
              </button>

              {/* Live dot */}
              <motion.div
                className="absolute top-3 left-3 flex items-center gap-1.5 bg-destructive/90 backdrop-blur-sm px-2 py-0.5 rounded-full"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                <span className="text-[10px] font-bold text-white uppercase tracking-wider">Live</span>
              </motion.div>
            </motion.div>

            {/* Right: Content */}
            <motion.div
              className="w-1/2 h-full relative overflow-hidden"
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.2 }}
            >
              {hasMedia ? (
                <MediaDisplay
                  media={currentNews.media!}
                  animationKey={animationKey}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6">
                  <HeadlineDisplay
                    headline={currentNews.headline}
                    description={currentNews.description}
                    animationKey={animationKey}
                    isUrgent={currentNews.priority === 'urgent'}
                    className="max-w-md text-center"
                    centered
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : (
          /* Collapsed: Content area with small camera PiP */
          <motion.div
            key="collapsed"
            className="absolute inset-0 z-[5]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {/* Main content area - blank whiteboard / content */}
            {hasMedia ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-full h-full overflow-hidden">
                  <MediaDisplay
                    media={currentNews.media!}
                    animationKey={animationKey}
                  />
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8">
                <HeadlineDisplay
                  headline={currentNews.headline}
                  description={currentNews.description}
                  animationKey={animationKey}
                  isUrgent={currentNews.priority === 'urgent'}
                  className="max-w-3xl text-center"
                  centered
                />
              </div>
            )}

            {/* Small Camera PiP - bottom left */}
            <motion.div
              className="absolute bottom-4 left-4 z-20"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 20 }}
              onMouseEnter={() => setShowExpandIcon(true)}
              onMouseLeave={() => setShowExpandIcon(false)}
            >
              <div className="relative w-28 h-28 rounded-full overflow-hidden cursor-pointer group"
                   onClick={() => setCameraExpanded(true)}
              >

                {isActive && !error ? (
                  <video
                    ref={attachVideo}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <VideoOff className="h-5 w-5 text-muted-foreground" />
                  </div>
                )}


                {/* Live dot */}
                <motion.div
                  className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-destructive"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />

                {/* Expand icon on hover */}
                <AnimatePresence>
                  {showExpandIcon && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="absolute inset-0 bg-background/50 backdrop-blur-[2px] flex items-center justify-center rounded-full"
                    >
                      <Maximize2 className="h-6 w-6 text-foreground" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}