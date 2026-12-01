import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { NewsCategory } from '@/types/news';

interface BreakingNewsBannerProps {
  category: NewsCategory;
  animationKey: number;
  className?: string;
}

export function BreakingNewsBanner({ category, animationKey, className }: BreakingNewsBannerProps) {
  const bannerText: Record<NewsCategory, string> = {
    breaking: 'BREAKING',
    tech: 'TECH',
    ai: 'AI',
    world: 'WORLD',
    custom: 'NEWS',
  };

  return (
    <motion.div
      key={`banner-${animationKey}`}
      className={cn("relative", className)}
      initial={{ x: -200, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-center">
        {/* Red accent block */}
        <motion.div
          className="relative"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          style={{ transformOrigin: 'left' }}
        >
          <div className="bg-primary px-6 py-3 skew-x-[-12deg] shadow-lg">
            <span className="block skew-x-[12deg] text-4xl sm:text-5xl lg:text-6xl font-display font-black text-primary-foreground tracking-tight">
              {bannerText[category]}
            </span>
          </div>
        </motion.div>
        
        {/* White NEWS text */}
        <motion.div
          className="relative -ml-2"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          style={{ transformOrigin: 'left' }}
        >
          <div className="bg-white px-6 py-3 skew-x-[-12deg] shadow-lg">
            <span className="block skew-x-[12deg] text-4xl sm:text-5xl lg:text-6xl font-display font-black text-[hsl(220,80%,15%)] tracking-tight">
              NEWS
            </span>
          </div>
        </motion.div>
      </div>

      {/* Underline accent - only under the banner */}
      <motion.div
        className="absolute -bottom-2 left-0 w-80 h-1 bg-gradient-to-r from-primary via-primary to-transparent"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        style={{ transformOrigin: 'left' }}
      />
    </motion.div>
  );
}
