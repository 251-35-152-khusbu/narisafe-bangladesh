import { Info } from 'lucide-react';

interface DisclaimerBannerProps {
  compact?: boolean;
}

export function DisclaimerBanner({ compact = false }: DisclaimerBannerProps) {
  return (
    <div
      role="note"
      className={`rounded-xl border border-[#C4B5FD]/70 bg-[#EDE9FE]/55 text-[#1E1B2E] ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'px-4 py-3.5 text-sm'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[#4C1D95] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-[#4C1D95]">Safety & Data Notice:</strong>{' '}
          No location or route is guaranteed 100% safe or unsafe. Historical reports, news signals,
          and sample indicators cannot predict individual crimes or replace personal judgment.
        </p>
      </div>
    </div>
  );
}
