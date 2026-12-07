import type { StudioSettings, VideoTheme } from '../types';

export const videoThemes: Record<VideoTheme, { title: string; background: string; surface: string; foreground: string; muted: string; accent: string }> = {
  midnight: { title: 'Midnight', background: '#0b1221', surface: '#192b49', foreground: '#ffffff', muted: '#c7d2e7', accent: '#81aaff' },
  paper: { title: 'Paper', background: '#f8fafc', surface: '#e0e8f5', foreground: '#12213b', muted: '#425575', accent: '#2563eb' },
  violet: { title: 'Violet', background: '#1a102e', surface: '#3b2257', foreground: '#fffaff', muted: '#e4cfee', accent: '#c4a1ff' },
  forest: { title: 'Forest', background: '#081e1c', surface: '#163d35', foreground: '#f0fdf4', muted: '#b9dacf', accent: '#6ee7b7' },
  ember: { title: 'Ember', background: '#271316', surface: '#52262a', foreground: '#fff7ed', muted: '#e9c6be', accent: '#ffb284' },
};
export const defaultSettings: StudioSettings = {
  layout: 'split', outputFormat: 'vertical', previewFocus: false, mirror: true, microphone: true, countIn: true, currentIndex: 0, activeFactId: null,
  textScale: 1, theme: 'midnight', uiTheme: 'dark', accent: '#81aaff', backgroundColor: '#0b1221',
  contentBackground: '', font: 'modern', textAlign: 'left', brand: 'THE FACT FILE',
  showBrand: true, showCounter: true, showDescription: true, mediaFit: 'cover', splitRatio: .5,
  pipSize: 1, postStyle: 'full', recordingFormat: 'mp4', recordingQuality: 'high', cameraZoom: 1, cameraBrightness: 1, cameraBackground: 'none',
  cameraBackgroundColor: '#172b4d', cameraBackgroundImage: '', cameraBackgroundPreset: 'modern-office', blurStrength: 16,
};
export const fontFamilies = {
  modern: 'Inter, system-ui, sans-serif', editorial: 'Georgia, serif', rounded: '"Space Grotesk", sans-serif',
};
