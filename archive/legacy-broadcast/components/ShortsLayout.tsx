import { motion, AnimatePresence } from 'framer-motion';
import { NewsItem } from '@/types/news';
import { AnimatedBackground } from '../AnimatedBackground';
import { LiveIndicator } from '../LiveIndicator';
import { ShortsBanner } from './ShortsBanner';
import { ShortsLowerThird } from './ShortsLowerThird';
import { ShortsHeadline } from './ShortsHeadline';
import { ShortsMediaDisplay } from './ShortsMediaDisplay';

interface ShortsLayoutProps {
  currentNews: NewsItem;
  currentIndex: number;
  totalItems: number;
  animationKey: number;
}

export function ShortsLayout({
  currentNews,
  currentIndex,
  totalItems,
  animationKey,
}: ShortsLayoutProps) {
  const hasMedia = !!currentNews.media && currentNews.media.items.length > 0;

  return (
    <div className="relative w-full h-full">
      {/* Background - Static */}
      <AnimatedBackground animationKey={0} />

      {/* Live Indicator - Compact, positioned for shorts */}
      <div className="absolute top-3 right-3 z-30 scale-75 origin-top-right">
        <LiveIndicator />
      </div>

      {/* Top Banner - Compact */}
      <div className="absolute top-3 left-3 z-20">
        <ShortsBanner category={currentNews.category} />
      </div>

      {/* Content Area */}
      <div className="absolute inset-0 flex flex-col pt-14 pb-20">
        <AnimatePresence mode="wait">
          {hasMedia ? (
            // Stacked Layout: Media on top, Text below
            <motion.div
              key={`shorts-split-${animationKey}`}
              className="flex flex-col h-full px-3 gap-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Top - Media (60% height) */}
              <motion.div
                className="flex-[3] min-h-0"
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1 }}
              >
                <ShortsMediaDisplay
                  media={currentNews.media!}
                  animationKey={animationKey}
                  className="h-full"
                />
              </motion.div>

              {/* Bottom - Text Content (40% height) */}
              <motion.div
                className="flex-[2] flex items-start"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.2 }}
              >
                <ShortsHeadline
                  headline={currentNews.headline}
                  description={currentNews.description}
                  animationKey={animationKey}
                  isUrgent={currentNews.priority === 'urgent'}
                />
              </motion.div>
            </motion.div>
          ) : (
            // Full Content Layout (No Media) - Centered
            <motion.div
              key={`shorts-full-${animationKey}`}
              className="flex items-center justify-center h-full px-4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              <ShortsHeadline
                headline={currentNews.headline}
                description={currentNews.description}
                animationKey={animationKey}
                isUrgent={currentNews.priority === 'urgent'}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Lower Third - Compact */}
      <ShortsLowerThird
        currentIndex={currentIndex}
        totalItems={totalItems}
      />
    </div>
  );
}
