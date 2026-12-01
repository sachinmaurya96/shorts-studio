import { motion } from 'framer-motion';
import { useTypewriter } from '@/hooks/useTypewriter';
import { cn } from '@/lib/utils';

interface ShortsHeadlineProps {
  headline: string;
  description?: string;
  animationKey: number;
  isUrgent?: boolean;
}

export function ShortsHeadline({ 
  headline, 
  description, 
  animationKey,
  isUrgent
}: ShortsHeadlineProps) {
  const { displayText: descText, isComplete: descComplete } = useTypewriter({
    text: description || '',
    speed: 25,
    delay: 600,
  });

  return (
    <motion.div
      key={`shorts-headline-${animationKey}`}
      className="relative w-full"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Main headline container - compact */}
      <motion.div
        className="relative bg-[hsl(220,80%,10%)]/90 backdrop-blur-sm px-4 py-3 border-l-2 border-primary"
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Headline text - compact */}
        <motion.h1 
          className={cn(
            "font-display font-bold leading-tight text-foreground text-base",
            isUrgent && "text-primary"
          )}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.3 }}
        >
          {headline}
        </motion.h1>

        {/* Description with typing effect - compact */}
        {description && (
          <motion.p
            className="mt-2 text-muted-foreground leading-relaxed text-xs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.4 }}
          >
            {descText}
            {!descComplete && (
              <motion.span
                className="inline-block w-0.5 h-3 ml-0.5 bg-muted-foreground align-middle"
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
            )}
          </motion.p>
        )}
      </motion.div>

      {/* Decorative corner accents - smaller */}
      <motion.div
        className="absolute -top-0.5 -left-0.5 w-2 h-2 border-t border-l border-primary"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5 }}
      />
      <motion.div
        className="absolute -bottom-0.5 -right-0.5 w-2 h-2 border-b border-r border-secondary"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.6 }}
      />
    </motion.div>
  );
}
