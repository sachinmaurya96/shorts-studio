import { Badge } from '@/components/ui/badge';
import { NewsCategory, NewsPriority } from '@/types/news';
import { cn } from '@/lib/utils';

interface CategoryBadgeProps {
  category: NewsCategory;
  className?: string;
}

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  const categoryStyles: Record<NewsCategory, string> = {
    breaking: 'badge-breaking',
    tech: 'badge-tech',
    ai: 'badge-ai',
    world: 'badge-world',
    custom: 'bg-muted text-muted-foreground',
  };

  const categoryLabels: Record<NewsCategory, string> = {
    breaking: 'BREAKING',
    tech: 'TECH',
    ai: 'AI',
    world: 'WORLD',
    custom: 'CUSTOM',
  };

  return (
    <Badge 
      className={cn(
        'px-2 py-0.5 text-xs uppercase tracking-wider rounded-md',
        categoryStyles[category],
        className
      )}
    >
      {categoryLabels[category]}
    </Badge>
  );
}

interface PriorityBadgeProps {
  priority: NewsPriority;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const priorityStyles: Record<NewsPriority, string> = {
    normal: 'bg-muted text-muted-foreground',
    important: 'bg-secondary/20 text-secondary border border-secondary/30',
    urgent: 'badge-urgent animate-pulse-glow',
  };

  const priorityLabels: Record<NewsPriority, string> = {
    normal: 'Normal',
    important: 'Important',
    urgent: 'URGENT',
  };

  return (
    <Badge 
      className={cn(
        'px-2 py-0.5 text-xs rounded-md',
        priorityStyles[priority],
        className
      )}
    >
      {priorityLabels[priority]}
    </Badge>
  );
}
