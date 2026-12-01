import type { OutputFormat } from '../types';

export const outputFormats: Record<OutputFormat, { label: string; ratio: string; width: number; height: number }> = {
  vertical: { label: 'Reels / Stories', ratio: '9:16', width: 1080, height: 1920 },
  portrait: { label: 'Instagram / LinkedIn portrait', ratio: '4:5', width: 1080, height: 1350 },
  square: { label: 'Instagram / LinkedIn square', ratio: '1:1', width: 1080, height: 1080 },
  landscape: { label: 'LinkedIn landscape', ratio: '16:9', width: 1920, height: 1080 },
  wide: { label: 'Wide post', ratio: '1.91:1', width: 1200, height: 628 },
};

export function outputFormat(value: unknown) {
  return outputFormats[typeof value === 'string' && Object.prototype.hasOwnProperty.call(outputFormats, value) ? value as OutputFormat : 'vertical'];
}
