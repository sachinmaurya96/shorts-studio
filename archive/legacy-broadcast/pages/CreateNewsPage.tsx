import { Link } from 'react-router-dom';
import { Smartphone, Check, Sparkles } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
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
import { BroadcastFloatingButton } from '@/components/news/BroadcastFloatingButton';
import { NewsEditor } from '@/components/news/NewsEditor';
import { NewsItemCard } from '@/components/news/NewsItemCard';
import { useNews } from '@/contexts/NewsContext';

export default function CreateNewsPage() {
  const { news, reorderNews } = useNews();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      const oldIndex = news.findIndex(item => item.id === active.id);
      const newIndex = news.findIndex(item => item.id === over.id);
      
      const newOrder = [...news];
      const [removed] = newOrder.splice(oldIndex, 1);
      newOrder.splice(newIndex, 0, removed);
      
      reorderNews(newOrder);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="creator-hero">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-300/5 px-3 py-1.5 text-xs font-medium text-blue-200"><Sparkles className="h-3.5 w-3.5" /> A little curiosity goes a long way</div>
        <h1 className="max-w-lg text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Big ideas.<br /><span className="text-blue-300">Bite-sized stories.</span></h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">Turn your facts into Shorts. Build your lineup, bring your camera, and record everything in one creative space.</p>
        <Link to="/shorts" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-blue-300"><Smartphone className="h-4 w-4" /> Open Shorts Studio</Link>
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"><Check className="h-3.5 w-3.5 text-emerald-400" /> Facts and drafts save automatically in this browser</p>
      </div>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">Your fact library</h2><span className="text-sm text-muted-foreground">{news.length} {news.length === 1 ? 'story' : 'stories'}</span></div>

      <NewsEditor />

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={news.map(n => n.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {news.map((item) => (
                <NewsItemCard key={item.id} item={item} showCheckbox />
              ))}
            </AnimatePresence>
          </div>
        </SortableContext>
      </DndContext>

      {news.length === 0 && (
        <div className="text-center py-16">
          <p className="text-muted-foreground text-lg">
            Your first fact is one idea away. Add a hook above to get started.
          </p>
        </div>
      )}

      <BroadcastFloatingButton />
    </div>
  );
}
