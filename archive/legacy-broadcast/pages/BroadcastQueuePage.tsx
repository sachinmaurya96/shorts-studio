import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Play, ArrowRight, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NewsItemCard } from '@/components/news/NewsItemCard';
import { useNews } from '@/contexts/NewsContext';

export default function BroadcastQueuePage() {
  const navigate = useNavigate();
  const { broadcast, selectNewsForBroadcast, reorderBroadcastQueue } = useNews();

  const selectedNews = broadcast.selectedNews;

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      const oldIndex = broadcast.selectedNews.findIndex(item => item.id === active.id);
      const newIndex = broadcast.selectedNews.findIndex(item => item.id === over.id);
      
      const newOrder = [...broadcast.selectedNews];
      const [removed] = newOrder.splice(oldIndex, 1);
      newOrder.splice(newIndex, 0, removed);
      
      reorderBroadcastQueue(newOrder);
    }
  };

  const handleStartBroadcast = () => {
    if (selectedNews.length > 0) {
      selectNewsForBroadcast(selectedNews.map(n => n.id));
      navigate('/template-select');
    }
  };

  const handleClearQueue = () => {
    selectNewsForBroadcast([]);
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">
          Broadcast Queue
        </h1>
        <p className="text-muted-foreground">
          Arrange the order of your news for broadcasting. Drag to reorder.
        </p>
      </div>

      {selectedNews.length > 0 ? (
        <>
          {/* Action Bar */}
          <div className="glass-card p-4 mb-6 flex items-center justify-between">
            <div>
              <span className="text-sm text-muted-foreground">
                {selectedNews.length} item{selectedNews.length > 1 ? 's' : ''} in queue
              </span>
            </div>
            <div className="flex gap-3">
              <Button
                variant="ghost"
                onClick={handleClearQueue}
                className="text-destructive hover:text-destructive gap-2"
              >
                <Trash2 className="h-4 w-4" />
                Clear Queue
              </Button>
              <Button
                onClick={handleStartBroadcast}
                className="control-btn-primary"
              >
                <Play className="h-4 w-4" />
                Start Broadcast
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Queue List */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={broadcast.selectedNews.length > 0 
                ? broadcast.selectedNews.map(n => n.id)
                : selectedNews.map(n => n.id)
              }
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {(broadcast.selectedNews.length > 0 ? broadcast.selectedNews : selectedNews).map((item, index) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="relative"
                    >
                      <div className="hidden sm:flex absolute -left-10 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                        <span className="text-sm font-semibold text-muted-foreground">
                          {index + 1}
                        </span>
                      </div>
                      <NewsItemCard item={item} showCheckbox={false} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </SortableContext>
          </DndContext>
        </>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <div className="glass-card p-8 inline-block">
            <Play className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-foreground mb-2">
              Queue is Empty
            </h2>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Select news items from the "All News" page to add them to your broadcast queue.
            </p>
            <Button
              onClick={() => navigate('/news-list')}
              className="control-btn-secondary"
            >
              Go to All News
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
