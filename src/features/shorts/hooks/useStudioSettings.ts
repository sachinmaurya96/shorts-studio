import { useLocalState } from '@/hooks/useLocalState';
import { defaultSettings, videoThemes } from '../lib/themes';
import type { StudioSettings } from '../types';
import { outputFormats } from '../lib/outputFormats';

export function useStudioSettings() {
  const [stored, setSettings] = useLocalState<StudioSettings>('couture-shorts:v1', defaultSettings);
  const settings = { ...defaultSettings, ...stored };
  if (!['split', 'camera', 'pip', 'post'].includes(settings.layout)) settings.layout = 'split';
  if (!['full', 'framed'].includes(settings.postStyle)) settings.postStyle = 'full';
  if (!['mp4', 'webm'].includes(settings.recordingFormat)) settings.recordingFormat = 'mp4';
  if (!['standard', 'high', 'max'].includes(settings.recordingQuality)) settings.recordingQuality = 'high';
  if (!Object.prototype.hasOwnProperty.call(outputFormats, settings.outputFormat)) settings.outputFormat = 'vertical';
  if (!(settings.theme in videoThemes)) settings.theme = 'midnight';
  return { settings, setSettings };
}
