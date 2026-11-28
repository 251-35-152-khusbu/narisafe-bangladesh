import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, BarChart3, Filter, RotateCcw } from 'lucide-react';
import { apiGet } from '../services/api';
import type { CrimeStatisticsResponse } from '../types/domain';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import { DataSourceTag } from '../components/ui/DataSourceTag';

const METRIC_CARDS = [
  { key: 'reportedIncidents', label: 'Reported Incidents', color: 'text-[#4C1D95]' },
  { key: 'victimsCount', label: 'Victims Recorded', color: 'text-rose-700' },
  { key: 'arrestsCount', label: 'Arrests Made', color: 'text-amber-700' },
  { key: 'pendingCases', label: 'Pending Cases', color: 'text-slate-700' },
  { key: 'convictionsCount', label: 'Convictions', color: 'text-emerald-700' },
] as const;

export function StatisticsPage() {
  const [district, setDistrict] = useState('');
  const [category, setCategory] = useState('');
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');

  const [stats, setStats] = useState<CrimeStatisticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (district) params.set('district', district);
    if (category) params.set('category', category);
    if (year) params.set('year', year);
    if (month) params.set('month', month);

    setLoading(true);
    apiGet<CrimeStatisticsResponse>(`/statistics?${params.toString()}`)
      .then((data) => {
        setStats(data);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load statistics.');
      })
      .finally(() => setLoading(false));
  }, [district, category, year, month]);

  function resetFilters() {
    setDistrict('');
    setCategory('');
    setYear('');
    setMonth('');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Historical Statistics Explorer</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
            Crime Statistics Dashboard
          </h1>
          <p className="text-sm text-[#524B69] mt-1">
            Strictly separates reported incidents, victims, arrests, pending cases, and convictions
            across districts, categories, months, and years.
          </p>
        </div>

        {stats && (
          <DataSourceTag
            label={stats.meta.dataSource}
            isDemonstration={stats.meta.isDemonstration}
            date={stats.meta.lastUpdated}
          />
        )}
      </div>

      <DisclaimerBanner />

      {/* Filters */}
      <div className="rounded-2xl border border-purple-100 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1E1B2E] flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#4C1D95]" />
            <span>Filter Statistics</span>
          </h2>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-medium text-[#4C1D95] hover:bg-[#EDE9FE]/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="Filter by district"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Districts</option>
            {(stats?.filterOptions.districts ?? []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by incident category"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Incident Categories</option>
            {(stats?.filterOptions.categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label="Filter by year"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Years</option>
            {(stats?.filterOptions.years ?? []).map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label="Filter by month"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Months</option>
            {(stats?.filterOptions.months ?? []).map((m) => (
              <option key={m.value} value={String(m.value)}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-purple-100 bg-white p-8 text-center text-sm text-[#524B69]">
          Loading crime statistics...
        </div>
      ) : stats && !stats.hasData ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <AlertCircle className="h-8 w-8 text-slate-500 mx-auto" />
          <h2 className="text-lg font-bold text-[#1E1B2E]">Insufficient Data</h2>
          <p className="text-sm text-[#524B69] max-w-lg mx-auto">
            No statistical records exist for the selected district, category, year, and month
            filters. NariSafe never fabricates missing data.
          </p>
        </div>
      ) : stats ? (
        <>
          {/* Strictly Separated Top Metrics */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {METRIC_CARDS.map((card) => (
                <div
                  key={card.key}
                  className="rounded-2xl border border-purple-100 bg-white p-4 shadow-xs"
                >
                  <p className="text-xs font-medium text-[#524B69]">{card.label}</p>
                  <p className={`mt-2 text-2xl sm:text-3xl font-bold ${card.color}`}>
                    {stats.totals[card.key]}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#524B69]">{stats.meta.note}</p>
          </div>

          {/* Category Breakdown Summary Cards (Rape, Harassment, Assault, Domestic, Children, Stalking) */}
          <div className="rounded-2xl border border-purple-100 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-[#1E1B2E]">
              Category-Wise Breakdown (Reported Incidents vs Legal Outcomes)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stats.categoryBreakdown.map((cat) => (
                <div
                  key={cat.categorySlug}
                  className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4 space-y-2"
                >
                  <p className="text-sm font-semibold text-[#1E1B2E]">{cat.categoryName}</p>
                  <div className="grid grid-cols-5 gap-1 text-center text-[11px]">
                    <div className="rounded bg-white p-1.5 border border-purple-100">
                      <span className="block font-bold text-[#4C1D95]">{cat.reportedIncidents}</span>
                      <span className="text-[#524B69]">Incidents</span>
                    </div>
                    <div className="rounded bg-white p-1.5 border border-purple-100">
                      <span className="block font-bold text-rose-700">{cat.victimsCount}</span>
                      <span className="text-[#524B69]">Victims</span>
                    </div>
                    <div className="rounded bg-white p-1.5 border border-purple-100">
                      <span className="block font-bold text-amber-700">{cat.arrestsCount}</span>
                      <span className="text-[#524B69]">Arrests</span>
                    </div>
                    <div className="rounded bg-white p-1.5 border border-purple-100">
                      <span className="block font-bold text-slate-700">{cat.pendingCases}</span>
                      <span className="text-[#524B69]">Pending</span>
                    </div>
                    <div className="rounded bg-white p-1.5 border border-purple-100">
                      <span className="block font-bold text-emerald-700">{cat.convictionsCount}</span>
                      <span className="text-[#524B69]">Convict.</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Category Bar Chart */}
            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#1E1B2E]">
                Category-Wise Case Stages (Demonstration)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.categoryBreakdown} margin={{ top: 10, right: 12, left: -10, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" />
                    <XAxis
                      dataKey="categoryName"
                      tick={{ fontSize: 10, fill: '#524B69' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#524B69' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="reportedIncidents" name="Reported Incidents" fill="#4C1D95" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="arrestsCount" name="Arrests" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="convictionsCount" name="Convictions" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* District Comparison Chart */}
            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#1E1B2E]">
                District-Wise Geographic Comparison (Demonstration)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.districtComparison} margin={{ top: 10, right: 12, left: -10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" />
                    <XAxis dataKey="district" tick={{ fontSize: 11, fill: '#524B69' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#524B69' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="reportedIncidents" name="Reported Incidents" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="victimsCount" name="Victims" fill="#F472B6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pendingCases" name="Pending Cases" fill="#64748B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Trends */}
            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#1E1B2E]">
                Monthly Trend Series (Demonstration)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats.monthlyTrends} margin={{ top: 10, right: 16, left: -10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#524B69' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#524B69' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="reportedIncidents" name="Reported Incidents" stroke="#4C1D95" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="victimsCount" name="Victims" stroke="#E11D48" strokeWidth={2} />
                    <Line type="monotone" dataKey="arrestsCount" name="Arrests" stroke="#D97706" strokeWidth={2} />
                    <Line type="monotone" dataKey="convictionsCount" name="Convictions" stroke="#059669" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Yearly Comparison */}
            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#1E1B2E]">
                Yearly Comparison (Demonstration)
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.yearlyTrends} margin={{ top: 10, right: 12, left: -10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" />
                    <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#524B69' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#524B69' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="reportedIncidents" name="Reported Incidents" fill="#4C1D95" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="victimsCount" name="Victims" fill="#F472B6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="arrestsCount" name="Arrests" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pendingCases" name="Pending Cases" fill="#64748B" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="convictionsCount" name="Convictions" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Records Table */}
          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3 overflow-x-auto">
            <h2 className="text-base font-bold text-[#1E1B2E]">
              Detailed Statistical Records ({stats.records.length})
            </h2>
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-purple-100 text-[#524B69]">
                <tr>
                  <th className="py-2.5 pr-4">Period</th>
                  <th className="py-2.5 pr-4">District</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-3 text-right">Incidents</th>
                  <th className="py-2.5 pr-3 text-right">Victims</th>
                  <th className="py-2.5 pr-3 text-right">Arrests</th>
                  <th className="py-2.5 pr-3 text-right">Pending</th>
                  <th className="py-2.5 pr-4 text-right">Convictions</th>
                  <th className="py-2.5">Source &amp; Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {stats.records.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF8FC]">
                    <td className="py-2.5 pr-4 font-medium text-[#1E1B2E]">
                      {r.year}-{String(r.month).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 pr-4 text-[#1E1B2E]">{r.district}</td>
                    <td className="py-2.5 pr-4 text-[#4C1D95] font-medium">{r.categoryName}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold">{r.reportedIncidents}</td>
                    <td className="py-2.5 pr-3 text-right text-rose-700">{r.victimsCount}</td>
                    <td className="py-2.5 pr-3 text-right text-amber-700">{r.arrestsCount}</td>
                    <td className="py-2.5 pr-3 text-right text-slate-700">{r.pendingCases}</td>
                    <td className="py-2.5 pr-4 text-right text-emerald-700">{r.convictionsCount}</td>
                    <td className="py-2.5 text-[#524B69]">
                      <span className="rounded bg-[#EDE9FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#4C1D95] mr-1.5">
                        Demo
                      </span>
                      {r.geographicCoverage} ({r.sourcePublishedAt})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
