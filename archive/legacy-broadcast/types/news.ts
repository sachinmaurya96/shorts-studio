export type NewsCategory = 'breaking' | 'tech' | 'ai' | 'world' | 'custom';
export type NewsPriority = 'normal' | 'important' | 'urgent';
export type NewsStatus = 'draft' | 'selected' | 'broadcasted';
export type MediaType = 'image' | 'video';

export interface NewsMediaItem {
  type: MediaType;
  url: string;
  name?: string;
}

export interface NewsMedia {
  items: NewsMediaItem[];
}

export interface NewsItem {
  id: string;
  headline: string;
  description?: string;
  category: NewsCategory;
  priority: NewsPriority;
  status: NewsStatus;
  createdAt: Date;
  broadcastOrder?: number;
  media?: NewsMedia;
}

export type BroadcastTemplate = 'standard' | 'camera' | 'educational' | 'shorts-facts' | 'reporter';
export type ShortsCameraLayout = 'split' | 'camera' | 'pip';

export interface BroadcastState {
  isLive: boolean;
  isPaused: boolean;
  currentIndex: number;
  selectedNews: NewsItem[];
  youtubeMode: boolean;
  aspectRatio: '16:9' | '9:16';
  template: BroadcastTemplate;
}
