import { PersistentMedia } from '@/components/PersistentMedia';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VideoOff } from 'lucide-react';
import { NewsItem } from '@/types/news';
import { AnimatedBackground } from './AnimatedBackground';
import { BreakingNewsBanner } from './BreakingNewsBanner';
import { LiveIndicator } from './LiveIndicator';
import { LowerThird } from './LowerThird';
import { useCamera } from '@/hooks/useCamera';
import { useTypewriter } from '@/hooks/useTypewriter';
import { cn } from '@/lib/utils';

interface ReporterLayoutProps {
  currentNews: NewsItem;
  currentIndex: number;
  totalItems: number;
  animationKey: number;
  youtubeMode: boolean;
}

export function ReporterLayout({
  currentNews,
  currentIndex,
  totalItems,
  animationKey,
  youtubeMode,
}: ReporterLayoutProps) {
  const hasMedia = !!currentNews.media && currentNews.media.items.length > 0;
  const { videoRef, isActive, error, startCamera } = useCamera();
  const { displayText: descText, isComplete: descComplete } = useTypewriter({
    text: currentNews.description || '',
    speed: 30,
    delay: 800,
  });

  useEffect(() => {
    startCamera();
  }, [startCamera]);

  return (
    <>
      <AnimatedBackground animationKey={0} />
      <LiveIndicator />

      {/* Main content area */}
      <div className="absolute inset-0 flex z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={`reporter-${animationKey}`}
            className="flex w-full h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Left side: Media or headline (60%) */}
            <motion.div
              className="w-[60%] h-full relative flex items-center justify-center p-6"
              initial={{ x: -40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              {hasMedia ? (
                <div className="relative w-full h-[65%] border-4 border-white/90 shadow-2xl overflow-hidden">
                  {currentNews.media!.items.map((item, index) => (
                    <motion.div
                      key={`reporter-media-${animationKey}-${index}`}
                      className="absolute inset-0"
                      initial={{ opacity: 0, scale: 1.05 }}
                      animate={{ opacity: index === 0 ? 1 : 0, scale: 1 }}
                      transition={{ duration: 0.8 }}
                    >
                      {item.type === 'image' ? (
                        <PersistentMedia type="image" src={item.url} alt="News media" className="w-full h-full object-cover" />
                      ) : (
                        <PersistentMedia type="video" src={item.url} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <motion.div
                  className="relative bg-[hsl(220,80%,10%)]/80 backdrop-blur-sm px-8 py-6 border-l-4 border-primary w-full"
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl leading-tight text-foreground">
                    {currentNews.headline}
                  </h1>
                </motion.div>
              )}
            </motion.div>

            {/* Right side: Camera feed (40%) */}
            <motion.div
              className="w-[40%] h-full relative flex items-center justify-center p-6"
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <div className="relative w-full h-[70%] border-4 border-white/90 shadow-2xl overflow-hidden">
                {isActive && !error ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <VideoOff className="h-10 w-10 text-muted-foreground" />
                  </div>
                )}

                {/* Reporter name overlay at bottom of camera */}
                <motion.div
                  className="absolute bottom-0 left-0 right-0 z-10"
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.6 }}
                >
                  <div className="bg-[hsl(220,80%,10%)]/90 backdrop-blur-sm px-4 py-2 text-center">
                    <p className="text-foreground font-display font-bold text-sm sm:text-base tracking-wide uppercase">
                      Reporter
                    </p>
                    <p className="text-primary text-xs sm:text-sm font-semibold uppercase tracking-wider">
                      Couture News
                    </p>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Breaking News Banner - overlaid at bottom of media area */}
      <div className="absolute left-0 right-0 z-20" style={{ bottom: '22%' }}>
        <BreakingNewsBanner
          category={currentNews.category}
          animationKey={0}
        />

        {/* Description ticker below the banner */}
        {currentNews.description && (
          <motion.div
            className="bg-[hsl(220,80%,8%)]/90 backdrop-blur-sm py-3 px-6 mt-0"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              {descText}
              {!descComplete && (
                <motion.span
                  className="inline-block w-0.5 h-4 ml-1 bg-muted-foreground align-middle"
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                />
              )}
            </p>
          </motion.div>
        )}
      </div>

      <LowerThird
        currentIndex={currentIndex}
        totalItems={totalItems}
        animationKey={0}
      />
    </>
  );
}
