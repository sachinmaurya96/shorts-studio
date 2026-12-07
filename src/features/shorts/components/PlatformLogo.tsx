import { platformLogo } from '../lib/platformLogos';
import type { FactPost } from '../types';

/** The same round badge the video draws beside the creator's name. */
export function PlatformLogo({ post, className }: { post: Pick<FactPost, 'platform'>; className?: string }) {
  const logo = platformLogo(post);
  return <svg viewBox="0 0 24 24" role="img" aria-label={logo.name} className={className}>
    <circle cx="12" cy="12" r="12" fill={logo.background} />
    <path d={logo.path} fill={logo.foreground} transform="translate(6 6) scale(.5)" />
  </svg>;
}
