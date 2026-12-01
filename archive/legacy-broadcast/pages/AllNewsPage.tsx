import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Clock, AlertTriangle, Tag, CheckSquare, Square } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NewsItemCard } from '@/components/news/NewsItemCard';
import { BroadcastFloatingButton } from '@/components/news/BroadcastFloatingButton';
import { useNews } from '@/contexts/NewsContext';
import { NewsCategory, NewsPriority } from '@/types/news';

type SortOption = 'latest' | 'priority' | 'category';
type FilterStatus = 'all' | 'draft' | 'selected' | 'broadcasted';

const priorityOrder: Record<NewsPriority, number> = {
    urgent: 0,
    important: 1,
    normal: 2,
  };

const categoryOrder: Record<NewsCategory, number> = {
    breaking: 0,
    tech: 1,
    ai: 2,
    world: 3,
    custom: 4,
  };

export default function AllNewsPage() {
  const { news, broadcast, toggleNewsSelection } = useNews();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');

  const selectedIds = useMemo(() => new Set(broadcast.selectedNews.map(item => item.id)), [broadcast.selectedNews]);

  const filteredAndSortedNews = useMemo(() => {
    let result = [...news];

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        item =>
          item.headline.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query)
      );
    }

    // Filter by status
    if (filterStatus !== 'all') {
      result = result.filter(item => filterStatus === 'selected' ? selectedIds.has(item.id) : item.status === filterStatus);
    }

    // Sort
    switch (sortBy) {
      case 'latest':
        result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        break;
      case 'priority':
        result.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
        break;
      case 'category':
        result.sort((a, b) => categoryOrder[a.category] - categoryOrder[b.category]);
        break;
    }

    return result;
  }, [news, searchQuery, sortBy, filterStatus, selectedIds]);

  const statusCounts = useMemo(() => ({
    all: news.length,
    draft: news.filter(n => n.status === 'draft').length,
    selected: selectedIds.size,
    broadcasted: news.filter(n => n.status === 'broadcasted').length,
  }), [news, selectedIds]);

  const allFilteredSelected = filteredAndSortedNews.length > 0 && 
    filteredAndSortedNews.every(item => selectedIds.has(item.id));

  const handleSelectAll = () => {
    filteredAndSortedNews.forEach(item => {
      if (!selectedIds.has(item.id)) {
        toggleNewsSelection(item.id);
      }
    });
  };

  const handleDeselectAll = () => {
    filteredAndSortedNews.forEach(item => {
      if (selectedIds.has(item.id)) {
        toggleNewsSelection(item.id);
      }
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">
            All News
          </h1>
          <p className="text-muted-foreground">
            Manage all your news items. Filter, sort, and select for broadcasting.
          </p>
        </div>
        
        <Button
          onClick={allFilteredSelected ? handleDeselectAll : handleSelectAll}
          variant="outline"
          className="gap-2 shrink-0"
          disabled={filteredAndSortedNews.length === 0}
        >
          {allFilteredSelected ? (
            <>
              <Square className="h-4 w-4" />
              Deselect All
            </>
          ) : (
            <>
              <CheckSquare className="h-4 w-4" />
              Select All
            </>
          )}
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="glass-card p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search news..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-input border-border"
            />
          </div>
          
          <div className="flex gap-2">
            <Button
              variant={sortBy === 'latest' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setSortBy('latest')}
              className="gap-2"
            >
              <Clock className="h-4 w-4" /> Latest
            </Button>
            <Button
              variant={sortBy === 'priority' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setSortBy('priority')}
              className="gap-2"
            >
              <AlertTriangle className="h-4 w-4" /> Priority
            </Button>
            <Button
              variant={sortBy === 'category' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setSortBy('category')}
              className="gap-2"
            >
              <Tag className="h-4 w-4" /> Category
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <Tabs value={filterStatus} onValueChange={(v) => setFilterStatus(v as FilterStatus)}>
            <TabsList className="bg-muted/50">
              <TabsTrigger value="all" className="gap-2">
                All <span className="text-xs opacity-60">({statusCounts.all})</span>
              </TabsTrigger>
              <TabsTrigger value="draft" className="gap-2">
                Draft <span className="text-xs opacity-60">({statusCounts.draft})</span>
              </TabsTrigger>
              <TabsTrigger value="selected" className="gap-2">
                Selected <span className="text-xs opacity-60">({statusCounts.selected})</span>
              </TabsTrigger>
              <TabsTrigger value="broadcasted" className="gap-2">
                Broadcasted <span className="text-xs opacity-60">({statusCounts.broadcasted})</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* News List */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredAndSortedNews.map((item) => (
            <NewsItemCard 
              key={item.id} 
              item={item} 
              showCheckbox 
              showDragHandle={false}
            />
          ))}
        </AnimatePresence>
      </div>

      {filteredAndSortedNews.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <p className="text-muted-foreground text-lg">
            {searchQuery 
              ? 'No news items match your search.' 
              : 'No news items in this category.'}
          </p>
        </motion.div>
      )}

      <BroadcastFloatingButton />
    </div>
  );
}
