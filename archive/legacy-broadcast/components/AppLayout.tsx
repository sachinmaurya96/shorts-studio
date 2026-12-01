import { useNews } from '@/contexts/NewsContext';
import { Outlet } from 'react-router-dom';
import { AppHeader } from './AppHeader';

export function AppLayout() {
  const { storageError } = useNews();
  return (
    <div className="min-h-screen bg-background bg-grid">
      <AppHeader />
      <main className="container mx-auto px-4 py-8">
        {storageError && <div role="alert" className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">{storageError}</div>}
        <Outlet />
      </main>
    </div>
  );
}
