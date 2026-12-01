import { PersistentMedia } from '@/components/PersistentMedia';
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Send, Image, Video, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalState } from '@/hooks/useLocalState';
import { storeMedia } from '@/lib/storage';
import { toast } from 'sonner';
import { useNews } from '@/contexts/NewsContext';
import { NewsCategory, NewsPriority, NewsMedia, NewsMediaItem } from '@/types/news';

export function NewsEditor() {
  const { addNews } = useNews();
  const [draft, setDraft] = useLocalState('couture-editor:v1', {
    headline: '', description: '', category: 'custom' as NewsCategory,
    priority: 'normal' as NewsPriority, mediaItems: [] as NewsMediaItem[],
  });
  const { headline, description, category, priority, mediaItems } = draft;
  const setHeadline = (headline: string) => setDraft(prev => ({ ...prev, headline }));
  const setDescription = (description: string) => setDraft(prev => ({ ...prev, description }));
  const setCategory = (category: NewsCategory) => setDraft(prev => ({ ...prev, category }));
  const setPriority = (priority: NewsPriority) => setDraft(prev => ({ ...prev, priority }));
  const setMediaItems = (update: NewsMediaItem[] | ((prev: NewsMediaItem[]) => NewsMediaItem[])) =>
    setDraft(prev => ({ ...prev, mediaItems: typeof update === 'function' ? update(prev.mediaItems) : update }));
  const [isExpanded, setIsExpanded] = useState(!!description || mediaItems.length > 0);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    if (!headline.trim() || isUploading) return;

    const media: NewsMedia | undefined = mediaItems.length > 0 
      ? { items: mediaItems } 
      : undefined;

    addNews(headline.trim(), description.trim() || undefined, category, priority, media);
    setHeadline('');
    setDescription('');
    setCategory('world');
    setPriority('normal');
    setMediaItems([]);
    setIsExpanded(false);
  };

  const handleQuickAdd = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isExpanded) {
      e.preventDefault();
      if (headline.trim()) handleSubmit(e);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const newItems: NewsMediaItem[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) continue;
        newItems.push({ type: file.type.startsWith('video/') ? 'video' : 'image', url: await storeMedia(file), name: file.name });
      }
      setMediaItems(prev => [...prev, ...newItems]);
    } catch {
      toast.error('Upload could not be saved. Check available browser storage and try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeMediaItem = (index: number) => {
    setMediaItems(prev => prev.filter((_, i) => i !== index));
  };

  const clearAllMedia = () => {
    setMediaItems([]);
  };

  return (
    <motion.div
      layout
      className="glass-card p-4 mb-6"
    >
      <form onSubmit={handleSubmit}>
        <div className="flex gap-3 items-start">
          <div className="flex-1">
            <Input
              placeholder="What’s the fact? Write a scroll-stopping hook…"
              aria-label="Fact headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              onKeyDown={handleQuickAdd}
              className="bg-input border-border text-foreground placeholder:text-muted-foreground h-12 text-base"
            />
          </div>
          
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={isExpanded ? "Collapse fact details" : "Add details and media"}
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-12 w-12 shrink-0"
          >
            <Plus className={`h-5 w-5 transition-transform ${isExpanded ? 'rotate-45' : ''}`} />
          </Button>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="pt-4 space-y-4">
                <Textarea
                  aria-label="Fact explanation"
                  placeholder="The story behind your fact. Keep it clear and easy to say aloud…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="bg-input border-border text-foreground placeholder:text-muted-foreground resize-none"
                />

                {/* Media Upload Section */}
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-2"
                    >
                      <Image className="h-4 w-4" />
                      {isUploading ? 'Saving media…' : 'Add images or videos'}
                    </Button>
                    
                    {mediaItems.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearAllMedia}
                        className="gap-2 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                        Clear All ({mediaItems.length})
                      </Button>
                    )}
                  </div>

                  {/* Media Preview Grid */}
                  {mediaItems.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {mediaItems.map((item, index) => (
                        <div 
                          key={index} 
                          className="relative group rounded-lg overflow-hidden border border-border aspect-square"
                        >
                          {item.type === 'image' ? (
                            <img 
                              src={item.url} 
                              alt={`Preview ${index + 1}`} 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="relative w-full h-full">
                              <video 
                                src={item.url} 
                                className="w-full h-full object-cover"
                                muted
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-background/40">
                                <Video className="h-6 w-6 text-primary" />
                              </div>
                            </div>
                          )}
                          
                          {/* Remove button */}
                          <button
                            type="button"
                            aria-label={`Remove ${item.name || "media"}`}
                            onClick={() => removeMediaItem(index)}
                            className="absolute top-1 right-1 p-1 rounded-full bg-background/80 opacity-100 transition-opacity hover:bg-destructive hover:text-destructive-foreground"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          
                          {/* Index badge */}
                          <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-xs bg-background/80 text-foreground">
                            {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <Select value={category} onValueChange={(v) => setCategory(v as NewsCategory)}>
                    <SelectTrigger className="w-36 bg-input border-border">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      <SelectItem value="breaking">Breaking</SelectItem>
                      <SelectItem value="tech">Tech</SelectItem>
                      <SelectItem value="ai">AI</SelectItem>
                      <SelectItem value="world">World</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={priority} onValueChange={(v) => setPriority(v as NewsPriority)}>
                    <SelectTrigger className="w-36 bg-input border-border">
                      <SelectValue placeholder="Priority" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border">
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="important">Important</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>

                  <Button
                    type="submit"
                    className="ml-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                    disabled={!headline.trim() || isUploading}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Save fact
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>
    </motion.div>
  );
}
