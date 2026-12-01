import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { readLocal, STUDIO_KEY } from '@/lib/storage';
import { NewsItem, BroadcastState, NewsCategory, NewsPriority, NewsMedia, BroadcastTemplate } from '@/types/news';

interface NewsContextType {
  news: NewsItem[];
  storageError: string | null;
  broadcast: BroadcastState;
  addNews: (headline: string, description?: string, category?: NewsCategory, priority?: NewsPriority, media?: NewsMedia) => void;
  updateNews: (id: string, updates: Partial<NewsItem>) => void;
  deleteNews: (id: string) => void;
  reorderNews: (newOrder: NewsItem[]) => void;
  toggleNewsSelection: (id: string) => void;
  selectNewsForBroadcast: (ids: string[]) => void;
  startBroadcast: () => void;
  stopBroadcast: () => void;
  pauseBroadcast: () => void;
  resumeBroadcast: () => void;
  nextNews: () => void;
  previousNews: () => void;
  restartBroadcast: () => void;
  setYoutubeMode: (enabled: boolean) => void;
  setAspectRatio: (ratio: '16:9' | '9:16') => void;
  setTemplate: (template: BroadcastTemplate) => void;
  reorderBroadcastQueue: (newOrder: NewsItem[]) => void;
}

const NewsContext = createContext<NewsContextType | undefined>(undefined);

export function NewsProvider({ children }: { children: React.ReactNode }) {
  const [restored] = useState(() => {
    const saved = readLocal<{ news?: NewsItem[]; queue?: string[]; settings?: Partial<BroadcastState> }>(STUDIO_KEY, {});
    const items: NewsItem[] = Array.isArray(saved.news) ? saved.news.filter(item =>
      item && typeof item.id === 'string' && typeof item.headline === 'string'
    ).map(item => ({ ...item, createdAt: new Date(item.createdAt) })) : [{
      id: uuidv4(), headline: 'Your next great fact starts here',
      description: 'Write a hook, add your visuals, and bring your story to life in Shorts Studio.',
      category: 'custom', priority: 'normal', status: 'draft', createdAt: new Date(),
    }];
    const queue = Array.isArray(saved.queue) ? saved.queue : [];
    const templates = ['standard', 'camera', 'educational', 'shorts-facts', 'reporter'];
    return { items, broadcast: {
      isLive: false, isPaused: false, youtubeMode: false,
      currentIndex: Math.max(0, Math.min(Number(saved.settings?.currentIndex) || 0, queue.length - 1)),
      selectedNews: queue.map(id => items.find(item => item.id === id)).filter((item): item is NewsItem => !!item),
      aspectRatio: saved.settings?.aspectRatio === '16:9' ? '16:9' : '9:16',
      template: templates.includes(saved.settings?.template ?? '') ? saved.settings!.template! : 'shorts-facts',
    } as BroadcastState };
  });
  const [news, setNews] = useState<NewsItem[]>(restored.items);
  const [broadcast, setBroadcast] = useState<BroadcastState>(restored.broadcast);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_KEY, JSON.stringify({
        news, queue: broadcast.selectedNews.map(item => item.id),
        settings: { template: broadcast.template, aspectRatio: broadcast.aspectRatio, currentIndex: broadcast.currentIndex },
      }));
      setStorageError(null);
    } catch {
      setStorageError('Changes could not be saved. Browser storage is full or disabled.');
    }
  }, [news, broadcast.selectedNews, broadcast.template, broadcast.aspectRatio, broadcast.currentIndex]);

  const addNews = useCallback((
    headline: string,
    description?: string,
    category: NewsCategory = 'world',
    priority: NewsPriority = 'normal',
    media?: NewsMedia
  ) => {
    const newItem: NewsItem = {
      id: uuidv4(),
      headline,
      description,
      category,
      priority,
      status: 'draft',
      createdAt: new Date(),
      media,
    };
    setNews(prev => [newItem, ...prev]);
  }, []);

  const updateNews = useCallback((id: string, updates: Partial<NewsItem>) => {
    setNews(prev => prev.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ));
    setBroadcast(prev => ({ ...prev, selectedNews: prev.selectedNews.map(item => item.id === id ? { ...item, ...updates } : item) }));
  }, []);

  const deleteNews = useCallback((id: string) => {
    setNews(prev => prev.filter(item => item.id !== id));
    setBroadcast(prev => ({
      ...prev,
      selectedNews: prev.selectedNews.filter(item => item.id !== id),
      currentIndex: Math.max(0, Math.min(prev.currentIndex, prev.selectedNews.length - 2)),
    }));
  }, []);

  const reorderNews = useCallback((newOrder: NewsItem[]) => {
    setNews(newOrder);
  }, []);

  const toggleNewsSelection = useCallback((id: string) => {
    const selected = broadcast.selectedNews.some(item => item.id === id);
    const item = news.find(item => item.id === id);
    if (!item) return;
    setNews(prev => prev.map(item => item.id === id ? { ...item, status: selected ? 'draft' : 'selected' } : item));
    setBroadcast(prev => ({ ...prev, currentIndex: 0, selectedNews: selected
      ? prev.selectedNews.filter(item => item.id !== id)
      : [...prev.selectedNews, { ...item, status: 'selected' }] }));
  }, [news, broadcast.selectedNews]);

  const selectNewsForBroadcast = useCallback((ids: string[]) => {
    const selectedItems = ids.map(id => news.find(item => item.id === id)).filter((item): item is NewsItem => !!item);
    setBroadcast(prev => ({
      ...prev,
      selectedNews: selectedItems.map((item, index) => ({
        ...item,
        broadcastOrder: index,
      })),
    }));
    setNews(prev => prev.map(item => ({
      ...item,
      status: ids.includes(item.id) ? 'selected' : item.status === 'selected' ? 'draft' : item.status,
    })));
  }, [news]);

  const reorderBroadcastQueue = useCallback((newOrder: NewsItem[]) => {
    setBroadcast(prev => ({
      ...prev,
      selectedNews: newOrder.map((item, index) => ({
        ...item,
        broadcastOrder: index,
      })),
    }));
  }, []);

  const startBroadcast = useCallback(() => {
    if (broadcast.selectedNews.length > 0) {
      setBroadcast(prev => ({
        ...prev,
        isLive: true,
        isPaused: false,
        currentIndex: 0,
      }));
      // Mark first item as broadcasted
      if (broadcast.selectedNews[0]) {
        updateNews(broadcast.selectedNews[0].id, { status: 'broadcasted' });
      }
    }
  }, [broadcast.selectedNews, updateNews]);

  const stopBroadcast = useCallback(() => {
    setBroadcast(prev => ({
      ...prev,
      isLive: false,
      isPaused: false,
      currentIndex: 0,
    }));
  }, []);

  const pauseBroadcast = useCallback(() => {
    setBroadcast(prev => ({ ...prev, isPaused: true }));
  }, []);

  const resumeBroadcast = useCallback(() => {
    setBroadcast(prev => ({ ...prev, isPaused: false }));
  }, []);

  const nextNews = useCallback(() => {
    setBroadcast(prev => ({ ...prev, currentIndex: Math.max(0, Math.min(prev.currentIndex + 1, prev.selectedNews.length - 1)) }));
  }, []);

  const previousNews = useCallback(() => {
    setBroadcast(prev => ({
      ...prev,
      currentIndex: Math.max(prev.currentIndex - 1, 0),
    }));
  }, []);

  const restartBroadcast = useCallback(() => {
    setBroadcast(prev => ({
      ...prev,
      currentIndex: 0,
      isPaused: false,
    }));
  }, []);

  const setYoutubeMode = useCallback((enabled: boolean) => {
    setBroadcast(prev => ({ ...prev, youtubeMode: enabled }));
  }, []);

  const setAspectRatio = useCallback((ratio: '16:9' | '9:16') => {
    setBroadcast(prev => ({ ...prev, aspectRatio: ratio }));
  }, []);

  const setTemplate = useCallback((template: BroadcastTemplate) => {
    setBroadcast(prev => ({ ...prev, template }));
  }, []);

  return (
    <NewsContext.Provider value={{
      news,
      storageError,
      broadcast,
      addNews,
      updateNews,
      deleteNews,
      reorderNews,
      toggleNewsSelection,
      selectNewsForBroadcast,
      startBroadcast,
      stopBroadcast,
      pauseBroadcast,
      resumeBroadcast,
      nextNews,
      previousNews,
      restartBroadcast,
      setYoutubeMode,
      setAspectRatio,
      setTemplate,
      reorderBroadcastQueue,
    }}>
      {children}
    </NewsContext.Provider>
  );
}

export function useNews() {
  const context = useContext(NewsContext);
  if (!context) {
    throw new Error('useNews must be used within a NewsProvider');
  }
  return context;
}
