import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Monitor, Camera, ArrowRight, ArrowLeft, GraduationCap, Smartphone, Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNews } from '@/contexts/NewsContext';
import { BroadcastTemplate } from '@/types/news';
import { cn } from '@/lib/utils';

const templates: { id: BroadcastTemplate; title: string; description: string; icon: typeof Monitor; badge?: string }[] = [
  {
    id: 'standard',
    title: 'Standard',
    description: 'Classic news broadcast layout with split-screen media and animated headlines.',
    icon: Monitor,
  },
  {
    id: 'camera',
    title: 'With Camera',
    description: 'News broadcast with a picture-in-picture camera feed showing your face.',
    icon: Camera,
    badge: 'Requires camera access',
  },
  {
    id: 'educational',
    title: 'Educational',
    description: 'Clean whiteboard layout with expandable camera. Hover the camera PiP to expand into split-screen view.',
    icon: GraduationCap,
    badge: 'Requires camera access',
  },
  {
    id: 'shorts-facts',
    title: 'Shorts / Facts',
    description: 'A dedicated 1080p vertical studio. Switch between split screen, full camera, and picture in picture while recording.',
    icon: Smartphone,
    badge: 'Requires camera access · 9:16',
  },
  {
    id: 'reporter',
    title: 'Reporter',
    description: 'TV news style with media on the left and live camera on the right. Big breaking news banner with reporter name overlay.',
    icon: Mic,
    badge: 'Requires camera access',
  },
];

export default function TemplateSelectPage() {
  const navigate = useNavigate();
  const { broadcast, setTemplate, startBroadcast, setAspectRatio } = useNews();

  const handleSelect = (template: BroadcastTemplate) => {
    setTemplate(template);
    if (template === 'shorts-facts') {
      setAspectRatio('9:16');
    }
  };

  const handleStart = () => {
    startBroadcast();
    navigate(broadcast.template === 'shorts-facts' ? '/shorts' : '/broadcast');
  };

  if (broadcast.selectedNews.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center glass-card p-8"
        >
          <Monitor className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-display font-bold text-foreground mb-2">
            No News Selected
          </h2>
          <p className="text-muted-foreground mb-6">
            Select news from the queue first.
          </p>
          <Button
            onClick={() => navigate('/broadcast-queue')}
            className="control-btn-secondary"
          >
            Go to Queue
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => navigate('/broadcast-queue')}
          className="mb-4 gap-2 text-muted-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Queue
        </Button>
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">
          Choose Template
        </h1>
        <p className="text-muted-foreground">
          Select a broadcast layout for your {broadcast.selectedNews.length} news item{broadcast.selectedNews.length > 1 ? 's' : ''}.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        {templates.map((tmpl, index) => {
          const Icon = tmpl.icon;
          const isSelected = broadcast.template === tmpl.id;

          return (
            <motion.button
              key={tmpl.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleSelect(tmpl.id)}
              className={cn(
                'glass-card p-6 text-left transition-all duration-200 cursor-pointer group relative overflow-hidden',
                isSelected
                  ? 'ring-2 ring-primary border-primary/50'
                  : 'hover:ring-1 hover:ring-muted-foreground/30'
              )}
            >
              {/* Selected indicator */}
              {isSelected && (
                <motion.div
                  layoutId="template-selected"
                  className="absolute inset-0 bg-primary/5 pointer-events-none"
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}

              <div className="relative z-10">
                <div className={cn(
                  'w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-colors',
                  isSelected ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                )}>
                  <Icon className="h-6 w-6" />
                </div>

                <h3 className="text-lg font-semibold text-foreground mb-1">
                  {tmpl.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {tmpl.description}
                </p>

                {tmpl.badge && (
                  <span className="inline-block mt-3 text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                    {tmpl.badge}
                  </span>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleStart}
          className="control-btn-primary"
        >
          Start Broadcast
          <ArrowRight className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
