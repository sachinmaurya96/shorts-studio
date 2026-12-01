import { motion } from 'framer-motion';
import { useTypewriter } from '@/hooks/useTypewriter';
import { cn } from '@/lib/utils';

interface HeadlineDisplayProps {
  headline: string;
  description?: string;
  animationKey: number;
  isUrgent?: boolean;
  className?: string;
  centered?: boolean;
}

export function HeadlineDisplay({ 
  headline, 
  description, 
  animationKey,
  isUrgent,
  className,
  centered = false
}: HeadlineDisplayProps) {
  const { displayText: descText, isComplete: descComplete } = useTypewriter({
    text: description || '',
    speed: 30,
    delay: 800,
  });

  return (
    <motion.div
      key={`headline-${animationKey}`}
      className={cn("relative", className)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Main headline container */}
      <motion.div
        className={cn(
          "relative bg-[hsl(220,80%,10%)]/80 backdrop-blur-sm px-8 py-6",
          centered ? "border-b-4 border-primary" : "border-l-4 border-primary"
        )}
        initial={{ y: centered ? 30 : 0, x: centered ? 0 : 100, opacity: 0 }}
        animate={{ y: 0, x: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Headline text - no typing animation */}
        <motion.h1 
          className={cn(
            "font-display font-bold leading-tight text-foreground",
            centered 
              ? "text-3xl sm:text-4xl lg:text-5xl xl:text-6xl text-center" 
              : "text-2xl sm:text-3xl lg:text-4xl",
            isUrgent && "text-primary"
          )}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          {headline}
        </motion.h1>

        {/* Description with typing effect */}
        {description && (
          <motion.p
            className={cn(
              "mt-4 text-muted-foreground leading-relaxed",
              centered 
                ? "text-xl sm:text-2xl lg:text-3xl text-center" 
                : "text-lg sm:text-xl"
            )}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3, delay: 0.6 }}
          >
            {descText}
            {!descComplete && (
              <motion.span
                className={cn(
                  "inline-block w-0.5 ml-1 bg-muted-foreground align-middle",
                  centered ? "h-7" : "h-5"
                )}
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity }}
              />
            )}
          </motion.p>
        )}
      </motion.div>

      {/* Decorative corner accents */}
      {!centered && (
        <>
          <motion.div
            className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-primary"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6 }}
          />
          <motion.div
            className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-secondary"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.7 }}
          />
        </>
      )}
      
      {/* Centered mode decorative elements */}
      {centered && (
        <>
          <motion.div
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-transparent via-primary to-transparent"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.8, duration: 0.5 }}
          />
        </>
      )}
    </motion.div>
  );
}
