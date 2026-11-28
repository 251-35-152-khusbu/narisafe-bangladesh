import { Database } from 'lucide-react';

interface DataSourceTagProps {
  label: string;
  isDemonstration?: boolean;
  date?: string | null;
}

export function DataSourceTag({ label, isDemonstration = false, date }: DataSourceTagProps) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 text-xs text-[#524B69]">
      <Database className="h-3.5 w-3.5 text-[#6D28D9]" />
      {isDemonstration && (
        <span className="rounded bg-[#EDE9FE] px-1.5 py-0.5 font-semibold text-[#4C1D95]">
          Demonstration Data
        </span>
      )}
      <span>{label}</span>
      {date && <span className="text-slate-400">• Updated {date}</span>}
    </div>
  );
}
