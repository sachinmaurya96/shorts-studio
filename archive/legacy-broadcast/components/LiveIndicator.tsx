import { motion } from 'framer-motion';

export function LiveIndicator() {
  return (
    <motion.div
      className="absolute top-6 right-6 z-10"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.5 }}
    >
      <div className="flex items-center gap-2 bg-primary px-4 py-2 rounded-sm shadow-lg">
        <motion.div
          className="w-3 h-3 rounded-full bg-white"
          animate={{ opacity: [1, 0.4, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
        />
        <span className="text-sm font-bold text-primary-foreground tracking-wider">LIVE</span>
      </div>
    </motion.div>
  );
}
