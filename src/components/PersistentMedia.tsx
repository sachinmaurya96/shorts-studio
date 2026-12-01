import { useMediaUrl } from '@/hooks/useMediaUrl';

export function PersistentMedia({ type, src, alt = 'Content media', ...props }: {
  type: 'image' | 'video'; src: string; alt?: string; className?: string;
  autoPlay?: boolean; loop?: boolean; muted?: boolean; playsInline?: boolean;
}) {
  const { url, error } = useMediaUrl(src);
  if (error) return <p className="p-4 text-sm text-muted-foreground" role="alert">Media unavailable. Please upload it again.</p>;
  if (!url) return null;
  return type === 'image' ? <img src={url} alt={alt} className={props.className} /> : <video src={url} {...props} />;
}
