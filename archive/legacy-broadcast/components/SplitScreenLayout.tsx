import { motion, AnimatePresence } from 'framer-motion';
import { NewsItem } from '@/types/news';
import { AnimatedBackground } from './AnimatedBackground';
import { BreakingNewsBanner } from './BreakingNewsBanner';
import { HeadlineDisplay } from './HeadlineDisplay';
import { MediaDisplay } from './MediaDisplay';
import { LiveIndicator } from './LiveIndicator';
import { LowerThird } from './LowerThird';
import { cn } from '@/lib/utils';

interface SplitScreenLayoutProps {
  currentNews: NewsItem;
  currentIndex: number;
  totalItems: number;
  animationKey: number;
  youtubeMode: boolean;
}

export function SplitScreenLayout({
  currentNews,
  currentIndex,
  totalItems,
  animationKey,
  youtubeMode,
}: SplitScreenLayoutProps) {
  const hasMedia = !!currentNews.media && currentNews.media.items.length > 0;

  return (
    <>
      {/* 3D Animated Background - Static, no animation key */}
      <AnimatedBackground animationKey={0} />

      {/* Live Indicator - Static */}
      <LiveIndicator />

      {/* Fixed Top Banner - Static, only category changes */}
      <div className="absolute top-0 left-0 right-0 z-20 pt-6 px-8">
        <BreakingNewsBanner 
          category={currentNews.category} 
          animationKey={0}
        />
      </div>

      {/* Content Area - This animates on navigation */}
      <div className="absolute inset-0 flex">
        <AnimatePresence mode="wait">
          {hasMedia ? (
            // Split Screen Layout
            <motion.div
              key={`split-${animationKey}`}
              className="flex w-full h-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* Left Side - Text Content */}
              <motion.div
                className="w-1/2 h-full flex flex-col items-center justify-center p-8 sm:p-10 lg:p-12 relative z-10"
                initial={{ x: -50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                {/* Headline with Typing Animation - Centered */}
                <HeadlineDisplay
                  headline={currentNews.headline}
                  description={currentNews.description}
                  animationKey={animationKey}
                  isUrgent={currentNews.priority === 'urgent'}
                  className="w-full"
                />
              </motion.div>

              {/* Right Side - Media */}
              <motion.div
                className="w-1/2 h-full relative"
                initial={{ x: 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <MediaDisplay
                  media={currentNews.media!}
                  animationKey={animationKey}
                />
              </motion.div>
            </motion.div>
          ) : (
            // Full Width Layout (No Media) - Centered
            <motion.div
              key={`full-${animationKey}`}
              className="flex flex-col items-center justify-center w-full h-full p-8 sm:p-12 lg:p-16"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
            >
              {/* Headline with Typing Animation - Centered */}
              <HeadlineDisplay
                headline={currentNews.headline}
                description={currentNews.description}
                animationKey={animationKey}
                isUrgent={currentNews.priority === 'urgent'}
                className="max-w-4xl text-center"
                centered
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Lower Third Ticker - Static */}
      <LowerThird
        currentIndex={currentIndex}
        totalItems={totalItems}
        animationKey={0}
      />
    </>
  );
}
