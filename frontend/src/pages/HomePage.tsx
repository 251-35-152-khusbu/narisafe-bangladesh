import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  ExternalLink,
  FileWarning,
  MapPin,
  Newspaper,
  PhoneCall,
  Radio,
  Route as RouteIcon,
  Search,
  Shield,
  Signal,
  TrendingUp,
} from 'lucide-react';
import { apiGet } from '../services/api';
import type { HomeOverviewData } from '../types/domain';
import { BangladeshMapPreview } from '../components/BangladeshMapPreview';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import { DataSourceTag } from '../components/ui/DataSourceTag';
import { SafetyBadge } from '../components/ui/SafetyBadge';

const PLATFORM_FEATURES = [
  {
    title: "Women's Safety Map",
    desc: 'Interactive OpenStreetMap layers across Bangladesh with concern tiers, lighting audits, and emergency facilities.',
    icon: MapPin,
    to: '/map',
  },
  {
    title: 'Crime Statistics Dashboard',
    desc: 'Separate tracking of reported incidents, victims, arrests, pending cases, and convictions—never conflated.',
    icon: BarChart3,
    to: '/statistics',
  },
  {
    title: 'News & Incident Monitoring',
    desc: 'Public news signals reviewed by administrators with duplicate checks before linking to verified records.',
    icon: Newspaper,
    to: '/news',
  },
  {
    title: 'Community Reporting',
    desc: 'Privacy-first incident reporting using approximate area coordinates; survivor identities are never published.',
    icon: FileWarning,
    to: '/report',
  },
  {
    title: 'Mobile Network Coverage',
    desc: 'Compare Grameenphone, Robi, Banglalink, and Teletalk signal strength and 2G–5G connectivity.',
    icon: Signal,
    to: '/network',
  },
  {
    title: 'Safety Trends & Routes',
    desc: 'Transparent rule-based trend indicators and multi-factor route context comparison across travel modes.',
    icon: RouteIcon,
    to: '/routes',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Search Any Area',
    desc: 'Look up a division, district, upazila, or neighborhood across Bangladesh.',
  },
  {
    step: '02',
    title: 'Review Separated Evidence',
    desc: 'Inspect official-schema stats, reviewed news, lighting audits, and connectivity side by side.',
  },
  {
    step: '03',
    title: 'Compare Route Context',
    desc: 'Evaluate reported concern context, street lighting, nearby services, and mobile signal before travel.',
  },
  {
    step: '04',
    title: 'Contribute Safely',
    desc: 'Submit approximate, anonymized community observations that moderators review before publication.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [overview, setOverview] = useState<HomeOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<HomeOverviewData>('/overview')
      .then((data) => {
        setOverview(data);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load platform overview.');
      })
      .finally(() => setLoading(false));
  }, []);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/map?q=${encodeURIComponent(trimmed)}` : '/map');
  }

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#EDE9FE]/80 via-[#FAF8FC] to-[#FCE7F3]/70 border-b border-purple-100">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C4B5FD] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4C1D95] shadow-xs">
                <Shield className="h-3.5 w-3.5 text-[#F472B6]" />
                <span>Bangladesh Women&apos;s Geospatial Safety Intelligence</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#1E1B2E] sm:text-5xl leading-[1.15]">
                NariSafe <span className="text-[#4C1D95]">Bangladesh</span>
              </h1>

              <p className="text-lg sm:text-xl font-medium text-[#4C1D95]">
                Know the Area. Understand the Risks. Plan Your Journey. Stay Connected.
              </p>

              <p className="text-base text-[#524B69] max-w-2xl leading-relaxed">
                Explore historical crime statistics, monitored news reports, verified community
                context, street lighting observations, mobile signal reliability, and emergency
                support across Bangladesh—presented transparently with clear data sources.
              </p>

              {/* Location Search Bar */}
              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl rounded-2xl bg-white p-2 border border-purple-200 shadow-sm"
              >
                <div className="flex flex-1 items-center gap-2 px-3">
                  <Search className="h-4 w-4 text-[#6D28D9] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search division, district, upazila, or area (e.g., Dhanmondi, Sylhet)..."
                    aria-label="Search Bangladesh location"
                    className="w-full py-2 text-sm text-[#1E1B2E] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4C1D95] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764] transition-colors cursor-pointer"
                >
                  <span>Search Area</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {/* Four Main CTA Buttons */}
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/map"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4C1D95] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#3B0764] transition-colors"
                >
                  <MapPin className="h-4 w-4" />
                  <span>Explore Safety Map</span>
                </Link>
                <Link
                  to="/statistics"
                  className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#4C1D95] hover:bg-[#EDE9FE]/50 transition-colors"
                >
                  <BarChart3 className="h-4 w-4" />
                  <span>View Crime Statistics</span>
                </Link>
                <Link
                  to="/report"
                  className="inline-flex items-center gap-2 rounded-xl border border-pink-200 bg-[#FCE7F3]/70 px-4 py-2.5 text-sm font-semibold text-[#9D174D] hover:bg-[#FCE7F3] transition-colors"
                >
                  <FileWarning className="h-4 w-4" />
                  <span>Report an Incident</span>
                </Link>
                <Link
                  to="/network"
                  className="inline-flex items-center gap-2 rounded-xl border border-purple-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#4C1D95] hover:bg-[#EDE9FE]/50 transition-colors"
                >
                  <Radio className="h-4 w-4" />
                  <span>Explore Network Coverage</span>
                </Link>
              </div>
            </div>

            {/* Interactive Bangladesh Map Preview */}
            <div className="lg:col-span-5 space-y-3">
              <BangladeshMapPreview
                locations={overview?.featuredLocations ?? []}
                heightClass="h-80 sm:h-96"
              />
              <DisclaimerBanner compact />
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            Could not load live preview data: {error}
          </div>
        </div>
      )}

      {/* Key Platform Features */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#1E1B2E]">Platform Capabilities</h2>
            <p className="text-sm text-[#524B69] mt-1">
              Modular geospatial safety tools built around transparency, privacy, and verified sources.
            </p>
          </div>
          <Link
            to="/about"
            className="text-sm font-semibold text-[#4C1D95] hover:underline inline-flex items-center gap-1"
          >
            <span>Read our data principles</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                to={feat.to}
                className="group rounded-2xl border border-purple-100 bg-white p-6 shadow-xs hover:shadow-md hover:border-[#C4B5FD] transition-all"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#4C1D95] group-hover:bg-[#4C1D95] group-hover:text-white transition-colors">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#1E1B2E]">{feat.title}</h3>
                <p className="mt-2 text-sm text-[#524B69] leading-relaxed">{feat.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Crime Statistics Preview (Separated Metrics) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="rounded-2xl border border-purple-100 bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4C1D95]">
                <BarChart3 className="h-4 w-4" />
                <span>Crime Statistics Preview</span>
              </div>
              <h2 className="text-2xl font-bold text-[#1E1B2E] mt-1">
                Separated Historical Case Metrics
              </h2>
              <p className="text-sm text-[#524B69] mt-1">
                Reported incidents, victims, arrests, pending cases, and convictions are tracked in
                distinct columns and never merged.
              </p>
            </div>
            <Link
              to="/statistics"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EDE9FE] px-4 py-2 text-sm font-semibold text-[#4C1D95] hover:bg-[#C4B5FD]/50 transition-colors self-start"
            >
              <span>Open Full Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 animate-pulse">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="h-24 rounded-xl bg-purple-50" />
              ))}
            </div>
          ) : overview ? (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  { label: 'Reported Incidents', value: overview.statsPreview.reportedIncidents, tone: 'text-[#4C1D95]' },
                  { label: 'Victims Recorded', value: overview.statsPreview.victimsCount, tone: 'text-rose-700' },
                  { label: 'Arrests Made', value: overview.statsPreview.arrestsCount, tone: 'text-amber-700' },
                  { label: 'Pending Cases', value: overview.statsPreview.pendingCases, tone: 'text-slate-700' },
                  { label: 'Convictions', value: overview.statsPreview.convictionsCount, tone: 'text-emerald-700' },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4"
                  >
                    <p className="text-xs font-medium text-[#524B69]">{metric.label}</p>
                    <p className={`mt-2 text-2xl font-bold ${metric.tone}`}>{metric.value}</p>
                  </div>
                ))}
              </div>
              <DataSourceTag
                label={overview.statsPreview.dataSource}
                isDemonstration={overview.statsPreview.isDemonstration}
                date={overview.statsPreview.lastUpdated}
              />
            </>
          ) : null}
        </div>
      </section>

      {/* Latest Safety News & Mobile Network Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Latest News */}
        <div className="lg:col-span-7 rounded-2xl border border-purple-100 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[#1E1B2E]">Latest Safety News Signals</h2>
              <p className="text-xs text-[#524B69] mt-0.5">
                News items remain separate from verified crime records until reviewed by admins.
              </p>
            </div>
            <Link to="/news" className="text-sm font-semibold text-[#4C1D95] hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3">
            {(overview?.latestNews ?? []).map((news) => (
              <div
                key={news.id}
                className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4C1D95]">
                    {news.district} • {news.categoryName}
                  </span>
                  <span className="rounded-full bg-white border border-purple-200 px-2.5 py-0.5 text-[11px] font-medium text-[#524B69]">
                    Status: {news.verificationStatus.replace(/_/g, ' ')}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#1E1B2E]">{news.headline}</h3>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#524B69]">
                  <span>
                    {news.sourceName} • {news.publishedAt}
                  </span>
                  <a
                    href={news.articleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#4C1D95] hover:underline"
                  >
                    <span>Reference</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Network Coverage Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-purple-100 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[#1E1B2E]">Mobile Network Preview</h2>
              <p className="text-xs text-[#524B69] mt-0.5">
                Sample connectivity across major Bangladeshi operators.
              </p>
            </div>
            <Link to="/network" className="text-sm font-semibold text-[#4C1D95] hover:underline">
              Explore
            </Link>
          </div>

          <div className="space-y-3">
            {(overview?.networkPreview ?? []).map((op) => (
              <div
                key={op.operatorId}
                className="flex items-center justify-between rounded-xl border border-purple-100 bg-[#FAF8FC] px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: op.brandColor }}
                    />
                    <span className="text-sm font-semibold text-[#1E1B2E]">{op.name}</span>
                  </div>
                  <p className="text-xs text-[#524B69] mt-0.5">{op.sampleArea}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#4C1D95]">
                    {op.availabilityPct !== null ? `${op.availabilityPct}%` : 'Insufficient Data'}
                  </p>
                  <p className="text-[11px] text-[#524B69]">
                    {op.has5g ? '2G–5G' : op.has4g ? '2G–4G' : '2G/3G'}
                    {op.downloadMbps !== null ? ` • ${op.downloadMbps} Mbps` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <DataSourceTag
            label="Sample Demonstration Telemetry (Android consent collection ready)"
            isDemonstration
          />
        </div>
      </section>

      {/* Area Concern Tiers Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1E1B2E]">Sample Area Concern Indicators</h2>
            <p className="text-xs text-[#524B69]">
              Rule-based demonstration indicators. Areas lacking evidence are marked Insufficient Data.
            </p>
          </div>
          <Link
            to="/trends"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#4C1D95] hover:underline"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Safety Trends</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(overview?.featuredLocations ?? []).slice(0, 4).map((loc) => (
            <div
              key={loc.id}
              className="rounded-2xl border border-purple-100 bg-white p-4 shadow-xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#1E1B2E]">{loc.areaName}</p>
                  <p className="text-xs text-[#524B69]">
                    {loc.district}, {loc.division}
                  </p>
                </div>
                <Activity className="h-4 w-4 text-[#6D28D9] shrink-0" />
              </div>
              <SafetyBadge category={loc.concernCategory} size="sm" />
              <p className="text-[11px] text-[#524B69]">
                Lighting: {loc.lightingLevel.replace('_', ' ')} (Demo)
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-[#1E1B2E]">How NariSafe Bangladesh Works</h2>
          <p className="text-sm text-[#524B69] mt-1">
            Structured geospatial context without sensationalism or personal data exposure.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-2"
            >
              <span className="inline-block rounded-lg bg-[#EDE9FE] px-2.5 py-1 text-xs font-bold text-[#4C1D95]">
                Step {item.step}
              </span>
              <h3 className="text-base font-semibold text-[#1E1B2E]">{item.title}</h3>
              <p className="text-sm text-[#524B69] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Emergency Support Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-gradient-to-r from-[#4C1D95] to-[#6D28D9] p-6 sm:p-8 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <PhoneCall className="h-3.5 w-3.5 text-[#F472B6]" />
                <span>24/7 Verified National Helplines</span>
              </div>
              <h2 className="text-2xl font-bold">Need Immediate Emergency Assistance?</h2>
              <p className="text-sm text-purple-100 leading-relaxed">
                Access verified national emergency numbers across Bangladesh and view nearby police
                stations and hospitals.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
              {(overview?.emergencyHelplines ?? []).slice(0, 3).map((help) => (
                <a
                  key={help.id}
                  href={`tel:${help.phoneNumber}`}
                  className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-3 transition-colors"
                >
                  <p className="text-xl font-extrabold text-white">{help.phoneNumber}</p>
                  <p className="text-xs text-purple-100 line-clamp-2 mt-0.5">{help.name}</p>
                </a>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-purple-100">
              Verified government numbers. NariSafe never claims an automated SOS alert was sent
              unless explicitly completed.
            </p>
            <Link
              to="/emergency"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#4C1D95] hover:bg-purple-50 transition-colors"
            >
              <span>Open Emergency Directory</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
