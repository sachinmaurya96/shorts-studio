import { PersistentMedia } from '@/components/PersistentMedia';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { NewsMedia } from '@/types/news';
import { cn } from '@/lib/utils';

interface MediaDisplayProps {
  media: NewsMedia;
  animationKey: number;
  className?: string;
}

export function MediaDisplay({ media, animationKey, className }: MediaDisplayProps) {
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

  const currentItem = items[currentIndex];

  return (
    <motion.div
      key={`media-container-${animationKey}`}
      className={cn("relative h-full w-full overflow-hidden", className)}
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Decorative frame */}
      <div className="absolute inset-4 border-2 border-secondary/30 rounded-lg pointer-events-none z-10" />
      
      {/* Corner accents */}
      <motion.div
        className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-primary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3 }}
      />
      <motion.div
        className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-primary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.4 }}
      />
      <motion.div
        className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-secondary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5 }}
      />
      <motion.div
        className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-secondary z-10"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.6 }}
      />

      {/* Media content with seamless crossfade - both images visible during transition */}
      <div className="absolute inset-0">
        {items.map((item, index) => (
          <motion.div
            key={`media-${animationKey}-${index}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ 
              opacity: index === currentIndex ? 1 : 0,
              scale: index === currentIndex ? 1 : 1.05,
            }}
            transition={{ 
              duration: 1.2, 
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

      {/* Image counter indicator */}
      {hasMultipleImages && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {items.map((_, index) => (
            <motion.div
              key={index}
              className={cn(
                "w-2 h-2 rounded-full transition-colors duration-300",
                index === currentIndex ? "bg-primary" : "bg-muted/60"
              )}
              animate={{
                scale: index === currentIndex ? 1.2 : 1,
              }}
            />
          ))}
        </div>
      )}

      {/* Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-[hsl(220,80%,10%)]/80 pointer-events-none z-[5]" />
      
      {/* Scanlines effect */}
      <div 
        className="absolute inset-0 opacity-10 pointer-events-none z-[5]"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, hsl(220,80%,5%) 2px, hsl(220,80%,5%) 4px)',
        }}
      />
    </motion.div>
  );
}
