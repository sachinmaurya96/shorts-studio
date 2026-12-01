import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNews } from '@/contexts/NewsContext';

export function BroadcastFloatingButton() {
  const navigate = useNavigate();
  const { broadcast, selectNewsForBroadcast } = useNews();
  
  const selectedNews = broadcast.selectedNews;
  const selectedCount = selectedNews.length;

  const handleStartBroadcast = () => {
    if (selectedCount > 0) {
      selectNewsForBroadcast(selectedNews.map(n => n.id));
      navigate('/template-select');
    }
  };

  const handleClearSelection = () => {
    selectNewsForBroadcast([]);
  };

  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
        >
          <div className="glass-card p-2 flex items-center gap-3 shadow-lg border border-primary/20">
            <div className="px-4 py-2">
              <span className="text-sm text-muted-foreground">
                <span className="font-bold text-foreground">{selectedCount}</span> facts selected
              </span>
            </div>
            
            <Button
              aria-label="Clear selection"
              onClick={handleClearSelection}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>

            <Button
              onClick={handleStartBroadcast}
              className="control-btn-primary gap-2"
            >
              <Play className="h-4 w-4" />
              Start Broadcast
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
