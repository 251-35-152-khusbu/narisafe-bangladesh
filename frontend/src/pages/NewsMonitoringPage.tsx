import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CopyCheck,
  ExternalLink,
  Filter,
  Newspaper,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { apiGet } from '../services/api';
import type { NewsArticleItem, NewsMonitoringResponse } from '../types/domain';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import { DataSourceTag } from '../components/ui/DataSourceTag';

const STATUS_BADGE: Record<
  NewsArticleItem['verificationStatus'],
  { label: string; classes: string }
> = {
  unverified: {
    label: 'Unverified Signal',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  reviewed: {
    label: 'Admin Reviewed',
    classes: 'bg-purple-50 text-[#4C1D95] border-purple-200',
  },
  linked_to_incident: {
    label: 'Linked to Verified Incident',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  dismissed: {
    label: 'Dismissed',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function NewsMonitoringPage() {
  const [q, setQ] = useState('');
  const [district, setDistrict] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');

  const [data, setData] = useState<NewsMonitoringResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (district) params.set('district', district);
    if (category) params.set('category', category);
    if (status) params.set('status', status);

    setLoading(true);
    apiGet<NewsMonitoringResponse>(`/news?${params.toString()}`)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load news monitoring feed.');
      })
      .finally(() => setLoading(false));
  }, [q, district, category, status]);

  function resetFilters() {
    setQ('');
    setDistrict('');
    setCategory('');
    setStatus('');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
            <Newspaper className="h-3.5 w-3.5" />
            <span>Media Signal Monitoring &amp; Moderation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
            News &amp; Incident Monitoring
          </h1>
          <p className="text-sm text-[#524B69] mt-1">
            Tracks public safety-related news signals with source attribution, duplicate detection,
            and administrator verification status.
          </p>
        </div>

        {data && (
          <DataSourceTag
            label={data.meta.dataSource}
            isDemonstration={data.meta.isDemonstration}
            date={data.meta.lastUpdated}
          />
        )}
      </div>

      {/* Editorial & Verification Policy Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">
              News Articles Do Not Automatically Become Verified Crime Records
            </p>
            <p className="text-xs leading-relaxed">
              Every ingested article starts as <strong>unverified</strong> and undergoes
              administrator review and duplicate checking. Our Python ingestion module (
              <code>analytics/data_processing/news_pipeline.py</code>) strictly checks{' '}
              <code>robots.txt</code> and explicit source permissions before fetching external feeds.
            </p>
          </div>
        </div>
      </div>

      <DisclaimerBanner compact />

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-purple-100 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1E1B2E] flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#4C1D95]" />
            <span>Filter Monitored Articles</span>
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
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search headline, source, location..."
              aria-label="Search news articles"
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] pl-9 pr-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
            />
          </div>

          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="Filter news by district"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Districts</option>
            {(data?.filterOptions.districts ?? []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter news by incident category"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Categories</option>
            {(data?.filterOptions.categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter news by verification status"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Verification Statuses</option>
            <option value="unverified">Unverified Signal</option>
            <option value="reviewed">Admin Reviewed</option>
            <option value="linked_to_incident">Linked to Incident</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Articles Feed */}
      {loading ? (
        <div className="rounded-2xl border border-purple-100 bg-white p-8 text-center text-sm text-[#524B69]">
          Loading monitored news signals...
        </div>
      ) : data && !data.hasData ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <AlertTriangle className="h-8 w-8 text-slate-500 mx-auto" />
          <h2 className="text-lg font-bold text-[#1E1B2E]">Insufficient Data</h2>
          <p className="text-sm text-[#524B69]">
            No monitored news articles match the active filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {(data?.articles ?? []).map((article) => {
            const badge = STATUS_BADGE[article.verificationStatus];
            return (
              <article
                key={article.id}
                className="rounded-2xl border border-purple-100 bg-white p-5 sm:p-6 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 font-semibold text-[#4C1D95]">
                      {article.categoryName}
                    </span>
                    <span className="text-[#524B69] font-medium">
                      {article.reportedLocation} ({article.district})
                    </span>
                    {article.isDemonstration && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                        Demonstration Record
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.classes}`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>{badge.label}</span>
                  </span>
                </div>

                <h2 className="text-lg font-bold text-[#1E1B2E]">{article.headline}</h2>
                <p className="text-sm text-[#524B69] leading-relaxed">{article.summary}</p>

                {article.possibleDuplicates.length > 0 && (
                  <div className="rounded-xl border border-purple-100 bg-[#FAF8FC] px-3.5 py-2.5 text-xs text-[#524B69] flex items-center gap-2">
                    <CopyCheck className="h-4 w-4 text-[#6D28D9] shrink-0" />
                    <span>
                      <strong>Duplicate Watch:</strong> {article.possibleDuplicates.length}{' '}
                      potentially related article(s) detected in moderation cluster.
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-purple-50 flex flex-wrap items-center justify-between gap-3 text-xs text-[#524B69]">
                  <div>
                    <span className="font-semibold text-[#1E1B2E]">{article.sourceName}</span>
                    <span className="mx-2">•</span>
                    <span>Published {article.publishedAt}</span>
                    {article.linkedIncidentIds.length > 0 && (
                      <>
                        <span className="mx-2">•</span>
                        <span className="text-emerald-700 font-medium">
                          Linked to {article.linkedIncidentIds.length} verified incident(s)
                        </span>
                      </>
                    )}
                  </div>

                  <a
                    href={article.articleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#4C1D95] hover:underline"
                  >
                    <span>Open Article Link</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
