export type CameraLayout = 'split' | 'camera' | 'pip';
export type OutputFormat = 'vertical' | 'portrait' | 'square' | 'landscape' | 'wide';
export type CameraBackground = 'none' | 'blur' | 'color' | 'image' | 'preset';
export type CameraPresetId = 'modern-office' | 'warm-library' | 'podcast-studio' | 'minimal-studio';
export type VideoTheme = 'midnight' | 'paper' | 'violet' | 'forest' | 'ember';
export interface MediaPresentation {
  fit: 'cover' | 'contain'; zoom: number; panX: number; panY: number;
  rotation: 0 | 90 | 180 | 270; flip: boolean; showText: boolean;
  loop: boolean; playbackRate: number;
}
export interface FactMedia { type: 'image' | 'video'; url: string; name?: string; presentation?: Partial<MediaPresentation> }
export interface Fact {
  id: string;
  headline: string;
  description: string;
  notes: string;
  source: string;
  media: { items: FactMedia[] };
  createdAt: string;
}
export type FactDraft = Pick<Fact, 'headline' | 'description' | 'notes' | 'source' | 'media'>;
export interface StudioSettings {
  layout: CameraLayout;
  outputFormat: OutputFormat;
  previewFocus: boolean;
  mirror: boolean;
  microphone: boolean;
  countIn: boolean;
  currentIndex: number;
  activeFactId: string | null;
  textScale: number;
  theme: VideoTheme;
  uiTheme: 'dark' | 'light';
  accent: string;
  backgroundColor: string;
  contentBackground: string;
  font: 'modern' | 'editorial' | 'rounded';
  textAlign: 'left' | 'center';
  brand: string;
  showBrand: boolean;
  showCounter: boolean;
  showDescription: boolean;
  mediaFit: 'cover' | 'contain';
  splitRatio: number;
  pipSize: number;
  cameraZoom: number;
  cameraBrightness: number;
  cameraBackground: CameraBackground;
  cameraBackgroundColor: string;
  cameraBackgroundImage: string;
  cameraBackgroundPreset: CameraPresetId;
  blurStrength: number;
}
