import type { CameraPresetId } from '../types';

const root = `${import.meta.env.BASE_URL}camera-backgrounds`;

export const cameraBackgrounds: readonly {
  id: CameraPresetId; name: string; mood: string; image: string; thumbnail: string; alt: string;
}[] = [
  { id: 'modern-office', name: 'Modern Office', mood: 'Clean · daylight', image: `${root}/modern-office.webp`, thumbnail: `${root}/modern-office-thumb.webp`, alt: 'Modern office with a slate wall, oak slats, and daylight' },
  { id: 'warm-library', name: 'Warm Library', mood: 'Warm · thoughtful', image: `${root}/warm-library.webp`, thumbnail: `${root}/warm-library-thumb.webp`, alt: 'Warm walnut bookshelves framing a calm study wall' },
  { id: 'podcast-studio', name: 'Podcast Studio', mood: 'Dark · cinematic', image: `${root}/podcast-studio.webp`, thumbnail: `${root}/podcast-studio-thumb.webp`, alt: 'Dark professional studio with subtle blue and amber lighting' },
  { id: 'minimal-studio', name: 'Minimal Studio', mood: 'Bright · natural', image: `${root}/minimal-studio.webp`, thumbnail: `${root}/minimal-studio-thumb.webp`, alt: 'Bright minimal studio with an arched wall and soft daylight' },
];

export function cameraBackgroundPreset(id?: string) {
  return cameraBackgrounds.find(background => background.id === id) || cameraBackgrounds[0];
}
