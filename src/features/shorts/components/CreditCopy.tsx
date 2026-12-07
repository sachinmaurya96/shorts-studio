import { useId } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { creditText } from '../lib/postCredits';

/** Ready-to-paste credit for the description posted with a Short. */
export function CreditCopy({ credits, label }: { credits?: readonly unknown[]; label: string }) {
  const id = useId();
  const text = creditText(credits);
  if (!text) return null;
  const copy = () => navigator.clipboard.writeText(text).then(
    () => toast.success('Credit copied. Paste it into your post description.'),
    () => toast.error('Could not copy. Select the text and copy it yourself.'),
  );
  return <div role="group" aria-labelledby={id} className="mt-3 rounded-lg border border-border bg-muted/30 p-3">
    <div className="mb-2 flex items-center justify-between gap-2"><span id={id} className="text-xs font-medium">{label}</span>
      <button type="button" onClick={() => void copy()} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-blue-300 hover:bg-blue-400/10"><Copy className="h-3.5 w-3.5" />Copy</button></div>
    {/* One click selects the whole credit, for copying by hand. */}
    <p className="select-all whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{text}</p>
  </div>;
}
