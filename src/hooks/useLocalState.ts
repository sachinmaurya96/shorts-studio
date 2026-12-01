import { useEffect, useState } from 'react';
import { readLocal } from '@/lib/storage';
import { toast } from 'sonner';

export function useLocalState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    const saved = readLocal(key, initial);
    return initial && typeof initial === 'object' && !Array.isArray(initial) ? { ...initial, ...saved } : saved;
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { toast.error('Could not save your changes. Browser storage may be full or disabled.', { id: 'storage-error' }); }
  }, [key, value]);
  return [value, setValue] as const;
}
