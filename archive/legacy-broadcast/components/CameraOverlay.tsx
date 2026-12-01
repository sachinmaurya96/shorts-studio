import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { VideoOff } from 'lucide-react';
import { useCamera } from '@/hooks/useCamera';
import { cn } from '@/lib/utils';

interface CameraOverlayProps {
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const positionClasses = {
  'bottom-right': 'bottom-20 right-6',
  'bottom-left': 'bottom-20 left-6',
  'top-right': 'top-20 right-6',
  'top-left': 'top-20 left-6',
};

const sizeClasses = {
  sm: 'w-24 h-24',
  md: 'w-36 h-36',
  lg: 'w-48 h-48',
};

export function CameraOverlay({
  position = 'bottom-right',
  size = 'md',
  className,
}: CameraOverlayProps) {
  const { videoRef, isActive, error, startCamera } = useCamera();

  useEffect(() => {
    startCamera();
  }, [startCamera]);

  return (
    <motion.div
      className={cn(
        'absolute z-30 rounded-full overflow-hidden shadow-2xl',
        'border-2 border-primary/60',
        positionClasses[position],
        sizeClasses[size],
        className
      )}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.5, type: 'spring', stiffness: 200, damping: 20 }}
    >
      {/* Glow ring */}
      <div className="absolute -inset-1 rounded-full bg-primary/20 blur-md pointer-events-none" />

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
          <VideoOff className="h-6 w-6 text-muted-foreground" />
        </div>
      )}

      {/* Inner ring accent */}
      <div className="absolute inset-0 rounded-full border border-background/30 pointer-events-none" />
      
      {/* Live dot */}
      <motion.div
        className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-destructive"
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      />
    </motion.div>
  );
}
