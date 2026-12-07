export type CameraLayout = 'split' | 'camera' | 'pip' | 'post';
export type OutputFormat = 'vertical' | 'portrait' | 'square' | 'landscape' | 'wide';
export type CameraBackground = 'none' | 'blur' | 'color' | 'image' | 'preset';
export type CameraPresetId = 'modern-office' | 'warm-library' | 'podcast-studio' | 'minimal-studio';
export type VideoTheme = 'midnight' | 'paper' | 'violet' | 'forest' | 'ember';
export interface MediaPresentation {
  fit: 'cover' | 'contain'; zoom: number; panX: number; panY: number;
  rotation: 0 | 90 | 180 | 270; flip: boolean; showText: boolean;
  loop: boolean; playbackRate: number;
  /** Clip sound level from 0 to 1, in the preview and in recordings. */
  volume: number;
  /** Framed post clip size as fractions of the clip area; unset follows the visual's shape. */
  boxWidth?: number; boxHeight?: number;
}
export interface FactMedia { type: 'image' | 'video'; url: string; name?: string; presentation?: Partial<MediaPresentation> }
/**
 * Creator credit for a fact imported from a post. Without `platform`, the post is from X.
 * `avatar` is a media reference kept from earlier imports; the layout shows the platform logo instead.
 */
export interface FactPost { platform?: 'bluesky'; url: string; name: string; username: string; avatar?: string }
export interface Fact {
  id: string;
  headline: string;
  description: string;
  notes: string;
  source: string;
  media: { items: FactMedia[] };
  post?: FactPost;
  createdAt: string;
}
export type FactDraft = Pick<Fact, 'headline' | 'description' | 'notes' | 'source' | 'media' | 'post'>;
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
  /** Social post layout: the clip fills the screen under the creator and title, or sits in a frame below them. */
  postStyle: 'full' | 'framed';
  /** Preferred take container; the recorder falls back to the other when the browser cannot encode it. */
  recordingFormat: 'mp4' | 'webm';
  recordingQuality: 'standard' | 'high' | 'max';
  cameraZoom: number;
  cameraBrightness: number;
  cameraBackground: CameraBackground;
  cameraBackgroundColor: string;
  cameraBackgroundImage: string;
  cameraBackgroundPreset: CameraPresetId;
  blurStrength: number;
}
