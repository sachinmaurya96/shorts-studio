import { motion } from 'framer-motion';

interface ShortsLowerThirdProps {
  currentIndex: number;
  totalItems: number;
}

export function ShortsLowerThird({ currentIndex, totalItems }: ShortsLowerThirdProps) {
  return (
    <motion.div
      className="absolute bottom-0 left-0 right-0"
      initial={{ y: 50 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.4, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Progress bar - thin */}
      <div className="h-0.5 bg-muted/30">
        <motion.div
          className="h-full bg-secondary"
          initial={{ width: '0%' }}
          animate={{ width: `${((currentIndex + 1) / totalItems) * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Compact ticker bar */}
      <div className="relative overflow-hidden">
        {/* Red gradient background */}
        <div className="bg-gradient-to-r from-primary via-[hsl(0,84%,45%)] to-primary py-2 px-3">
          {/* Animated shine effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          />
          
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Logo/Brand - compact */}
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 bg-white rounded-sm flex items-center justify-center">
                  <span className="text-primary font-bold text-[8px]">CN</span>
                </div>
                <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                  Couture News
                </span>
              </div>

              {/* Divider */}
              <div className="w-px h-4 bg-white/30" />

              {/* Counter */}
              <span className="text-[10px] font-medium text-white/90">
                {currentIndex + 1}/{totalItems}
              </span>
            </div>
          </div>
        </div>

        {/* Secondary info bar - compact */}
        <div className="bg-[hsl(220,80%,8%)] py-1.5 px-3">
          <div className="flex items-center justify-between">
            <motion.span 
              className="text-[9px] text-muted-foreground uppercase tracking-wide"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              Latest News
            </motion.span>
            
            <div className="flex items-center gap-1.5">
              <span className="bg-primary/20 text-primary text-[9px] px-1.5 py-0.5 rounded font-medium">
                LIVE
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
