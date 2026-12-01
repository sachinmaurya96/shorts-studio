import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PenLine, List, PlaySquare, Monitor, Radio, Smartphone, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNews } from '@/contexts/NewsContext';

const navItems = [
  { path: '/', label: 'Create', icon: PenLine },
  { path: '/shorts', label: 'Shorts Studio', icon: Smartphone },
  { path: '/news-list', label: 'All News', icon: List },
  { path: '/broadcast-queue', label: 'Queue', icon: PlaySquare },
  { path: '/broadcast', label: 'Broadcast', icon: Monitor },
];

export function AppHeader() {
  const location = useLocation();
  const { broadcast, storageError } = useNews();
  const selectedCount = broadcast.selectedNews.length;

  return (
    <header className="app-header sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Radio className="h-8 w-8 text-primary" />
              {broadcast.isLive && (
                <motion.div
                  className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full"
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                />
              )}
            </div>
            <div>
              <h1 className="font-display font-bold text-lg tracking-tight">
                Couture<span className="text-blue-400">.</span>
              </h1>
              <p className="text-[10px] tracking-[.15em] text-muted-foreground -mt-0.5">
                CREATOR STUDIO
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={cn(
                    'relative flex items-center gap-2 px-2.5 md:px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive 
                      ? 'text-foreground' 
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="sr-only sm:hidden">{item.label}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  
                  {item.path === '/broadcast-queue' && selectedCount > 0 && (
                    <span className="ml-1 px-1.5 py-0.5 text-xs bg-secondary text-secondary-foreground rounded-full">
                      {selectedCount}
                    </span>
                  )}

                  {isActive && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute inset-0 bg-muted rounded-lg -z-10"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-1.5 text-xs text-muted-foreground" title={storageError || "Saved on this browser"}>{storageError ? <AlertCircle className="h-3.5 w-3.5 text-amber-300" /> : <Check className="h-3.5 w-3.5 text-emerald-400" />}{storageError ? "Save failed" : "Saved locally"}</div>
          {broadcast.isLive && (
            <div className="flex items-center gap-2">
              <motion.div
                className="px-3 py-1.5 bg-primary/20 border border-primary/30 rounded-full flex items-center gap-2"
                animate={{ opacity: [1, 0.6, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
              >
                <div className="w-2 h-2 bg-primary rounded-full" />
                <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                  LIVE
                </span>
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
