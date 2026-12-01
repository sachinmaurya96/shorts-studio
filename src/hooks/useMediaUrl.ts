import { useEffect, useState } from 'react';
import { resolveMedia } from '@/lib/storage';

export function useMediaUrl(url?: string) {
  const [resolved, setResolved] = useState({ source: '', url: '', error: false });
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    resolveMedia(url).then(value => {
      if (!cancelled) setResolved({ source: url, url: value, error: false });
    }).catch(() => { if (!cancelled) setResolved({ source: url, url: '', error: true }); });
    return () => { cancelled = true; };
  }, [url]);
  return resolved.source === url ? resolved : { url: '', error: false };
}

