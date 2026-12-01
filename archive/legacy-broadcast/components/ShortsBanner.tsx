import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { NewsCategory } from '@/types/news';

interface ShortsBannerProps {
  category: NewsCategory;
  className?: string;
}

export function ShortsBanner({ category, className }: ShortsBannerProps) {
  const bannerText: Record<NewsCategory, string> = {
    breaking: 'BREAKING',
    tech: 'TECH',
    ai: 'AI',
    world: 'WORLD',
    custom: 'NEWS',
  };

  return (
    <motion.div
      className={cn("relative", className)}
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-center">
        {/* Red accent block - compact */}
        <motion.div
          className="relative"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          style={{ transformOrigin: 'left' }}
        >
          <div className="bg-primary px-3 py-1.5 skew-x-[-12deg] shadow-lg">
            <span className="block skew-x-[12deg] text-lg font-display font-black text-primary-foreground tracking-tight">
              {bannerText[category]}
            </span>
          </div>
        </motion.div>
        
        {/* White NEWS text - compact */}
        <motion.div
          className="relative -ml-1"
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          style={{ transformOrigin: 'left' }}
        >
          <div className="bg-white px-3 py-1.5 skew-x-[-12deg] shadow-lg">
            <span className="block skew-x-[12deg] text-lg font-display font-black text-[hsl(220,80%,15%)] tracking-tight">
              NEWS
            </span>
          </div>
        </motion.div>
      </div>

      {/* Underline accent - compact */}
      <motion.div
        className="absolute -bottom-1 left-0 w-32 h-0.5 bg-gradient-to-r from-primary via-primary to-transparent"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.4, delay: 0.3 }}
        style={{ transformOrigin: 'left' }}
      />
    </motion.div>
  );
}
