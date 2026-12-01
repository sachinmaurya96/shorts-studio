import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, Trash2, Check, X, Eye } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CategoryBadge, PriorityBadge } from './NewsBadges';
import { useNews } from '@/contexts/NewsContext';
import { NewsItem } from '@/types/news';
import { cn } from '@/lib/utils';

interface NewsItemCardProps {
  item: NewsItem;
  showCheckbox?: boolean;
  showDragHandle?: boolean;
  onPreview?: (item: NewsItem) => void;
}

export function NewsItemCard({ 
  item, 
  showCheckbox = false, 
  showDragHandle = true,
  onPreview 
}: NewsItemCardProps) {
  const { broadcast, updateNews, deleteNews, toggleNewsSelection } = useNews();
  const [isEditing, setIsEditing] = useState(false);
  const [editHeadline, setEditHeadline] = useState(item.headline);
  const [editDescription, setEditDescription] = useState(item.description || '');

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleSave = () => {
    updateNews(item.id, {
      headline: editHeadline,
      description: editDescription || undefined,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditHeadline(item.headline);
    setEditDescription(item.description || '');
    setIsEditing(false);
  };

  const statusColors = {
    draft: 'status-draft',
    selected: 'status-selected',
    broadcasted: 'status-broadcasted',
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -100 }}
      className={cn(
        'glass-card p-4 group',
        isDragging && 'opacity-50 z-50',
        broadcast.selectedNews.some(selected => selected.id === item.id) && 'ring-1 ring-secondary/50',
        item.priority === 'urgent' && 'ring-1 ring-primary/30'
      )}
    >
      <div className="flex gap-3">
        {showDragHandle && (
          <button
            {...attributes}
            {...listeners}
            className="opacity-30 hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing self-center"
          >
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </button>
        )}

        {showCheckbox && (
          <Checkbox
            checked={broadcast.selectedNews.some(selected => selected.id === item.id)}
            onCheckedChange={() => toggleNewsSelection(item.id)}
            className="mt-1 border-border data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
          />
        )}

        <div className="flex-1 min-w-0">
          {isEditing ? (
            <div className="space-y-3">
              <Input
                value={editHeadline}
                onChange={(e) => setEditHeadline(e.target.value)}
                className="bg-input border-border"
                autoFocus
              />
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Description (optional)"
                rows={2}
                className="bg-input border-border resize-none"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSave} className="bg-secondary hover:bg-secondary/90">
                  <Check className="h-4 w-4 mr-1" /> Save
                </Button>
                <Button size="sm" variant="ghost" onClick={handleCancel}>
                  <X className="h-4 w-4 mr-1" /> Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3 mb-2">
                <div className={cn('status-dot mt-2', statusColors[item.status])} />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground leading-snug truncate">
                    {item.headline}
                  </h3>
                  {item.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2 mt-3">
                <CategoryBadge category={item.category} />
                <PriorityBadge priority={item.priority} />
                
                <div className="ml-auto flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {onPreview && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => onPreview(item)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => setIsEditing(true)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => deleteNews(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
