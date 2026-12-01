import type { ReactNode } from 'react';
import { Switch } from '@/components/ui/switch';
export function SettingToggle({ id, label, value, onChange, disabled }: { id: string; label: ReactNode; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <div className="studio-setting-row"><label htmlFor={id}>{label}</label><Switch id={id} checked={value} onCheckedChange={onChange} disabled={disabled} /></div>;
}
export function SettingRange({ id, label, value, min, max, step = .05, onChange, display }: { id: string; label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; display: string }) {
  return <div className="py-3"><label htmlFor={id} className="mb-3 flex justify-between gap-2 text-sm">{label}<span className="text-xs tabular-nums text-muted-foreground">{display}</span></label><input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-blue-400" /></div>;
}
