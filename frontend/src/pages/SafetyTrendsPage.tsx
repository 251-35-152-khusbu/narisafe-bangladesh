import { useEffect, useState } from 'react';
import { Cpu, Filter, RotateCcw, TrendingUp } from 'lucide-react';
import { apiGet } from '../services/api';
import type { SafetyTrendsResponse } from '../types/domain';
import { SafetyBadge } from '../components/ui/SafetyBadge';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import { DataSourceTag } from '../components/ui/DataSourceTag';

const TREND_LABELS: Record<string, string> = {
  improving: 'Improving Signals',
  stable: 'Stable Baseline',
  elevated_attention: 'Elevated Attention Signals',
  insufficient_data: 'Insufficient Data',
};

export function SafetyTrendsPage() {
  const [division, setDivision] = useState('');
  const [district, setDistrict] = useState('');
  const [data, setData] = useState<SafetyTrendsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (division) params.set('division', division);
    if (district) params.set('district', district);

    setLoading(true);
    apiGet<SafetyTrendsResponse>(`/trends?${params.toString()}`)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load safety trend indicators.');
      })
      .finally(() => setLoading(false));
  }, [division, district]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Transparent Rule-Based Trend Analysis</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
            Area Safety Trend Indicators
          </h1>
          <p className="text-sm text-[#524B69] mt-1">
            Combines historical reports, verified submissions, news signals, street lighting,
            emergency proximity, and mobile connectivity with explicit evidence quality ratings.
          </p>
        </div>

        {data && (
          <DataSourceTag
            label={data.meta.modelType}
            isDemonstration={data.meta.isDemonstration}
            date={data.meta.lastUpdated}
          />
        )}
      </div>

      <DisclaimerBanner />

      {/* ML Readiness Transparency Note */}
      <div className="rounded-xl border border-purple-200 bg-white p-4 text-xs text-[#524B69] flex items-start gap-3">
        <Cpu className="h-5 w-5 text-[#4C1D95] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-[#1E1B2E]">
            Explainable Baseline Today • Python Scikit-learn Ready for Future Longitudinal Data
          </p>
          <p>
            Areas with fewer than 3 independent evidence sources automatically display{' '}
            <strong>Insufficient Data</strong> instead of guessing. The Python feature pipeline (
            <code>{data?.meta.mlPipelinePath ?? 'analytics/trend_analysis/trend_model.py'}</code>)
            prepares normalized feature matrices for future Scikit-learn modeling.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-purple-100 bg-white p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E1B2E] mr-2">
          <Filter className="h-4 w-4 text-[#4C1D95]" /> Filter:
        </span>
        <select
          value={division}
          onChange={(e) => {
            setDivision(e.target.value);
            setDistrict('');
          }}
          aria-label="Filter trends by division"
          className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm flex-1"
        >
          <option value="">All Divisions</option>
          {(data?.filterOptions.divisions ?? []).map((div) => (
            <option key={div} value={div}>
              {div}
            </option>
          ))}
        </select>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          aria-label="Filter trends by district"
          className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm flex-1"
        >
          <option value="">All Districts</option>
          {(data?.filterOptions.districts ?? []).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setDivision('');
            setDistrict('');
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-purple-200 px-3 py-2 text-xs font-medium text-[#4C1D95] hover:bg-[#EDE9FE]/50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-purple-100 bg-white p-8 text-center text-sm text-[#524B69]">
          Computing transparent area trend indicators...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {(data?.indicators ?? []).map((ind) => (
            <div
              key={ind.locationId}
              className="rounded-2xl border border-purple-100 bg-white p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#1E1B2E]">{ind.areaName}</h2>
                  <p className="text-xs text-[#524B69]">
                    {ind.upazila}, {ind.district} ({ind.division})
                  </p>
                </div>
                <SafetyBadge category={ind.concernCategory} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="rounded-lg bg-[#FAF8FC] p-2.5 border border-purple-100">
                  <span className="block text-[#524B69]">Trend</span>
                  <span className="font-semibold text-[#1E1B2E]">
                    {TREND_LABELS[ind.trendDirection]}
                  </span>
                </div>
                <div className="rounded-lg bg-[#FAF8FC] p-2.5 border border-purple-100">
                  <span className="block text-[#524B69]">Data Coverage</span>
                  <span className="font-semibold capitalize text-[#4C1D95]">{ind.dataCoverage}</span>
                </div>
                <div className="rounded-lg bg-[#FAF8FC] p-2.5 border border-purple-100">
                  <span className="block text-[#524B69]">Evidence Quality</span>
                  <span className="font-semibold capitalize text-[#1E1B2E]">{ind.evidenceQuality}</span>
                </div>
                <div className="rounded-lg bg-[#FAF8FC] p-2.5 border border-purple-100">
                  <span className="block text-[#524B69]">Rule Index</span>
                  <span className="font-semibold text-[#4C1D95]">
                    {ind.ruleScore !== null ? `${ind.ruleScore} / 100` : 'Insufficient Data'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#1E1B2E]">Transparent Factor Breakdown</p>
                <div className="space-y-1">
                  {ind.factorBreakdown.map((f) => (
                    <div
                      key={f.factor}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF8FC] px-3 py-1.5 text-xs"
                    >
                      <span className="text-[#524B69]">
                        <strong className="text-[#1E1B2E]">{f.factor}:</strong> {f.observation}
                      </span>
                      <span className="font-mono font-semibold text-[#4C1D95] shrink-0">
                        {f.impactScore > 0 ? `+${f.impactScore}` : f.impactScore}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-purple-50 text-[11px] text-[#524B69] space-y-1">
                <p>
                  <strong>Analysis Period:</strong> {ind.analysisPeriod} •{' '}
                  <strong>Updated:</strong> {ind.lastUpdated}
                </p>
                <p>
                  <strong>Sources:</strong> {ind.dataSources.join(', ')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
