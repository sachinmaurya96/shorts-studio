import { PersistentMedia } from '@/components/PersistentMedia';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { NewsMedia } from '@/types/news';
import { cn } from '@/lib/utils';

interface ShortsMediaDisplayProps {
  media: NewsMedia;
  animationKey: number;
  className?: string;
}

export function ShortsMediaDisplay({ media, animationKey, className }: ShortsMediaDisplayProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const items = media.items;
  const hasMultipleImages = items.filter(item => item.type === 'image').length > 1;

  // Reset index when news changes
  useEffect(() => {
    setCurrentIndex(0);
  }, [animationKey]);

  // Manual keyboard control with up/down arrows
  useEffect(() => {
    if (!hasMultipleImages) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCurrentIndex((prev) => (prev + 1) % items.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasMultipleImages, items.length, animationKey]);

  return (
    <motion.div
      key={`shorts-media-${animationKey}`}
      className={cn("relative w-full h-full overflow-hidden rounded-lg", className)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Compact frame */}
      <div className="absolute inset-2 border border-secondary/30 rounded pointer-events-none z-10" />
      
      {/* Corner accents - compact */}
      <motion.div
        className="absolute top-1 left-1 w-3 h-3 border-t border-l border-primary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2 }}
      />
      <motion.div
        className="absolute top-1 right-1 w-3 h-3 border-t border-r border-primary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3 }}
      />
      <motion.div
        className="absolute bottom-1 left-1 w-3 h-3 border-b border-l border-secondary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4 }}
      />
      <motion.div
        className="absolute bottom-1 right-1 w-3 h-3 border-b border-r border-secondary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5 }}
      />

      {/* Media content with crossfade */}
      <div className="absolute inset-0">
        {items.map((item, index) => (
          <motion.div
            key={`shorts-media-item-${animationKey}-${index}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ 
              opacity: index === currentIndex ? 1 : 0,
              scale: index === currentIndex ? 1 : 1.02,
            }}
            transition={{ 
              duration: 1, 
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {item.type === 'image' ? (
              <PersistentMedia type="image"
                src={item.url}
                alt="News media"
                className="w-full h-full object-cover"
              />
            ) : (
              <PersistentMedia type="video"
                src={item.url}
                className="w-full h-full object-cover"
                autoPlay
                loop
                muted
                playsInline
              />
            )}
          </motion.div>
        ))}
      </div>

      {/* Image counter - compact */}
      {hasMultipleImages && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1">
          {items.map((_, index) => (
            <motion.div
              key={index}
              className={cn(
                "w-1.5 h-1.5 rounded-full transition-colors duration-300",
                index === currentIndex ? "bg-primary" : "bg-muted/60"
              )}
              animate={{
                scale: index === currentIndex ? 1.2 : 1,
              }}
            />
          ))}
        </div>
      )}

      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[hsl(220,80%,10%)]/60 via-transparent to-transparent pointer-events-none z-[5]" />
    </motion.div>
  );
}
