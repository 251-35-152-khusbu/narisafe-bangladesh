import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import type { ConcernCategory } from '../../types/domain';

interface SafetyBadgeProps {
  category: ConcernCategory;
  size?: 'sm' | 'md';
}

const BADGE_STYLES: Record<
  ConcernCategory,
  { bg: string; text: string; border: string; Icon: typeof CheckCircle2 }
> = {
  'Lower Reported Concern': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
    Icon: CheckCircle2,
  },
  'Moderate Reported Concern': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    Icon: AlertTriangle,
  },
  'Higher Reported Concern': {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    Icon: ShieldAlert,
  },
  'Insufficient Data': {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    Icon: HelpCircle,
  },
};

export function SafetyBadge({ category, size = 'md' }: SafetyBadgeProps) {
  const style = BADGE_STYLES[category] ?? BADGE_STYLES['Insufficient Data'];
  const Icon = style.Icon;
  const padding = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${style.bg} ${style.text} ${style.border} ${padding}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{category}</span>
    </span>
  );
}
