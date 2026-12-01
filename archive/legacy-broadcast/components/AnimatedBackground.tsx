import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface AnimatedBackgroundProps {
  animationKey: number;
  className?: string;
}

export function AnimatedBackground({ animationKey, className }: AnimatedBackgroundProps) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden", className)}>
      {/* Deep blue gradient base */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(220,80%,15%)] via-[hsl(230,70%,25%)] to-[hsl(240,60%,20%)]" />
      
      {/* 3D Rotating globe wireframe effect */}
      <motion.div
        key={`globe-${animationKey}`}
        className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/4 w-[800px] h-[800px]"
        initial={{ rotateY: -30, rotateX: 10, scale: 0.9, opacity: 0 }}
        animate={{ rotateY: 30, rotateX: -10, scale: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        style={{ perspective: '1000px', transformStyle: 'preserve-3d' }}
      >
        {/* Globe circles */}
        {[...Array(8)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute inset-0 rounded-full border border-[hsl(210,100%,50%)]/30"
            style={{
              transform: `rotateY(${i * 22.5}deg)`,
              transformStyle: 'preserve-3d',
            }}
            animate={{
              rotateY: [i * 22.5, i * 22.5 + 360],
            }}
            transition={{
              duration: 30,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ))}
        
        {/* Horizontal latitude lines */}
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={`lat-${i}`}
            className="absolute left-1/2 -translate-x-1/2 rounded-full border border-[hsl(210,100%,50%)]/20"
            style={{
              width: `${100 - i * 15}%`,
              height: `${100 - i * 15}%`,
              top: `${i * 7.5}%`,
            }}
          />
        ))}

        {/* Dotted pattern overlay */}
        <div 
          className="absolute inset-0 rounded-full opacity-30"
          style={{
            background: `radial-gradient(circle at 30% 30%, transparent 0%, hsl(220,80%,15%) 70%),
                         repeating-conic-gradient(from 0deg, hsl(210,100%,50%) 0deg 2deg, transparent 2deg 10deg)`,
          }}
        />
      </motion.div>

      {/* Animated light beams */}
      <motion.div
        key={`beam1-${animationKey}`}
        className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-[hsl(210,100%,60%)]/50 to-transparent"
        initial={{ x: '-100%', opacity: 0 }}
        animate={{ x: '100%', opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.5, ease: "easeInOut" }}
      />
      
      <motion.div
        key={`beam2-${animationKey}`}
        className="absolute bottom-32 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/60 to-transparent"
        initial={{ x: '100%', opacity: 0 }}
        animate={{ x: '-100%', opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.2, delay: 0.3, ease: "easeInOut" }}
      />

      {/* Floating particles */}
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={`particle-${animationKey}-${i}`}
          className="absolute w-1 h-1 rounded-full bg-[hsl(210,100%,60%)]/40"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ 
            scale: [0, 1, 0],
            opacity: [0, 0.8, 0],
            y: [-20, -100],
          }}
          transition={{
            duration: 2 + Math.random() * 2,
            delay: Math.random() * 0.5,
            ease: "easeOut",
          }}
        />
      ))}

      {/* 3D perspective grid floor */}
      <motion.div
        key={`grid-${animationKey}`}
        className="absolute bottom-0 left-0 right-0 h-48 overflow-hidden"
        initial={{ opacity: 0, rotateX: 45 }}
        animate={{ opacity: 1, rotateX: 60 }}
        transition={{ duration: 0.8 }}
        style={{ 
          perspective: '500px',
          transformOrigin: 'bottom center',
        }}
      >
        <div 
          className="absolute inset-0"
          style={{
            background: `
              linear-gradient(0deg, hsl(220,80%,15%) 0%, transparent 100%),
              repeating-linear-gradient(90deg, hsl(210,100%,50%)/10 0px, hsl(210,100%,50%)/10 1px, transparent 1px, transparent 60px),
              repeating-linear-gradient(0deg, hsl(210,100%,50%)/10 0px, hsl(210,100%,50%)/10 1px, transparent 1px, transparent 60px)
            `,
            transform: 'perspective(500px) rotateX(60deg)',
            transformOrigin: 'bottom center',
          }}
        />
      </motion.div>

      {/* Diagonal stripes accent */}
      <motion.div
        key={`stripes-${animationKey}`}
        className="absolute bottom-0 left-0 w-48 h-32"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="absolute h-4 bg-primary/80"
              style={{
                width: '200%',
                bottom: `${i * 20}px`,
                left: '-50%',
                transform: 'rotate(-35deg)',
              }}
            />
          ))}
        </div>
      </motion.div>

      {/* Vignette overlay */}
      <div className="absolute inset-0 bg-radial-gradient pointer-events-none" 
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, hsl(220,80%,5%)/50 100%)',
        }}
      />
    </div>
  );
}
