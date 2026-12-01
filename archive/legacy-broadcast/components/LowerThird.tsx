import { motion } from 'framer-motion';

interface LowerThirdProps {
  currentIndex: number;
  totalItems: number;
  animationKey: number;
}

export function LowerThird({ currentIndex, totalItems, animationKey }: LowerThirdProps) {
  return (
    <motion.div
      key={`lower-${animationKey}`}
      className="absolute bottom-0 left-0 right-0"
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Progress bar */}
      <div className="h-1 bg-muted/30">
        <motion.div
          className="h-full bg-secondary"
          initial={{ width: '0%' }}
          animate={{ width: `${((currentIndex + 1) / totalItems) * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Main ticker bar */}
      <div className="relative overflow-hidden">
        {/* Red gradient background */}
        <div className="bg-gradient-to-r from-primary via-[hsl(0,84%,45%)] to-primary py-3 px-6">
          {/* Animated shine effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
          
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-6">
              {/* Logo/Brand */}
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
                  <span className="text-primary font-bold text-xs">CN</span>
                </div>
                <span className="text-sm font-bold text-white uppercase tracking-wider">
                  Couture News
                </span>
              </div>

              {/* Divider */}
              <div className="w-px h-6 bg-white/30" />

              {/* Counter */}
              <span className="text-sm font-medium text-white/90">
                {currentIndex + 1} of {totalItems}
              </span>
            </div>

            {/* Right side - keyboard hints */}
            <div className="hidden sm:flex items-center gap-4 text-xs text-white/70">
              <span>← → Navigate</span>
              <span>Space Pause</span>
              <span>F Fullscreen</span>
            </div>
          </div>
        </div>

        {/* Secondary info bar */}
        <div className="bg-[hsl(220,80%,8%)] py-2 px-6">
          <div className="flex items-center justify-between">
            <motion.span 
              className="text-xs text-muted-foreground"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              THE LATEST NEWS
            </motion.span>
            
            <div className="flex items-center gap-2">
              <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded font-medium">
                BREAKING
              </span>
              <span className="text-xs text-muted-foreground">
                NEWS
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
