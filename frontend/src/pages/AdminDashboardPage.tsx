import { FormEvent, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CopyCheck,
  FileWarning,
  MapPin,
  Newspaper,
  ShieldCheck,
  Signal,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost } from '../services/api';
import type { LocationSummary, NetworkCoverageResponse } from '../types/domain';

type AdminTab = 'overview' | 'incidents' | 'news' | 'stats' | 'network' | 'users' | 'logs' | 'checkins';

interface AdminIncident {
  id: string;
  categoryName: string;
  approximateArea: string;
  district: string;
  incidentDate: string;
  description: string;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'duplicate';
  dataSource: string;
  potentialDuplicates: Array<{ id: string; approximateArea: string; incidentDate: string }>;
}

interface AdminNewsItem {
  id: string;
  headline: string;
  sourceName: string;
  publishedAt: string;
  district: string;
  categoryName: string;
  verificationStatus: 'unverified' | 'reviewed' | 'linked_to_incident' | 'dismissed';
  possibleDuplicates: Array<{ id: string; headline: string; similarity: number }>;
}

interface AdminUserItem {
  id: string;
  fullName: string;
  email: string;
  role: 'user' | 'admin';
  isActive: boolean;
}

interface AuditLogEntry {
  id: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string | null;
  createdAt: string;
}

interface AdminCheckInEntry {
  id: string;
  status: 'safe_checkin' | 'might_be_in_danger' | 'in_danger';
  matchedAreaName: string;
  district: string;
  note: string;
  createdAt: string;
}

export function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [incidents, setIncidents] = useState<AdminIncident[]>([]);
  const [news, setNews] = useState<AdminNewsItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [networkData, setNetworkData] = useState<NetworkCoverageResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [checkIns, setCheckIns] = useState<AdminCheckInEntry[]>([]);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add Crime Stat Form
  const [statDistrict, setStatDistrict] = useState('Dhaka');
  const [statCategory, setStatCategory] = useState('sexual-harassment');
  const [statYear, setStatYear] = useState(2026);
  const [statMonth, setStatMonth] = useState(11);
  const [statIncidents, setStatIncidents] = useState(10);
  const [statVictims, setStatVictims] = useState(10);
  const [statArrests, setStatArrests] = useState(4);
  const [statPending, setStatPending] = useState(7);
  const [statConvictions, setStatConvictions] = useState(2);

  // Add Location Form
  const [locDivision, setLocDivision] = useState('Dhaka');
  const [locDistrict, setLocDistrict] = useState('Dhaka');
  const [locUpazila, setLocUpazila] = useState('');
  const [locArea, setLocArea] = useState('');
  const [locLat, setLocLat] = useState(23.751);
  const [locLng, setLocLng] = useState(90.391);

  async function refreshAll() {
    try {
      const [ov, inc, nws, usr, locs, net, logs, chk] = await Promise.all([
        apiGet<{ counts: Record<string, number> }>('/admin/overview'),
        apiGet<AdminIncident[]>('/admin/incidents'),
        apiGet<AdminNewsItem[]>('/admin/news'),
        apiGet<AdminUserItem[]>('/admin/users'),
        apiGet<LocationSummary[]>('/locations/search'),
        apiGet<NetworkCoverageResponse>('/network'),
        apiGet<{ auditLogs: AuditLogEntry[] }>('/admin/audit-logs'),
        apiGet<AdminCheckInEntry[]>('/admin/checkins'),
      ]);
      setCounts(ov.counts);
      setIncidents(inc);
      setNews(nws);
      setUsers(usr);
      setLocations(locs);
      setNetworkData(net);
      setAuditLogs(logs.auditLogs);
      setCheckIns(chk);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load admin workspace.');
    }
  }

  useEffect(() => {
    refreshAll();
  }, []);

  async function handleVerifyIncident(
    id: string,
    status: 'verified' | 'rejected' | 'duplicate',
    duplicateOfId?: string
  ) {
    setFeedback(null);
    try {
      await apiPatch(`/admin/incidents/${id}/verify`, {
        status,
        duplicateOfId: duplicateOfId ?? null,
        reviewNotes: `Moderated via Admin Dashboard (${status})`,
      });
      setFeedback(`Incident ${id} updated to "${status}".`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update incident.');
    }
  }

  async function handleReviewNews(
    id: string,
    verificationStatus: 'reviewed' | 'linked_to_incident' | 'dismissed'
  ) {
    setFeedback(null);
    try {
      const verifiedInc = incidents.find((i) => i.verificationStatus === 'verified');
      await apiPatch(`/admin/news/${id}/review`, {
        verificationStatus,
        linkIncidentId: verificationStatus === 'linked_to_incident' ? verifiedInc?.id ?? null : null,
        reviewNotes: `News marked ${verificationStatus} by admin.`,
      });
      setFeedback(`News item ${id} marked "${verificationStatus}".`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to review news item.');
    }
  }

  async function handleAddStatistic(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiPost('/admin/statistics', {
        district: statDistrict,
        categorySlug: statCategory,
        year: Number(statYear),
        month: Number(statMonth),
        reportedIncidents: Number(statIncidents),
        victimsCount: Number(statVictims),
        arrestsCount: Number(statArrests),
        pendingCases: Number(statPending),
        convictionsCount: Number(statConvictions),
        dataSource: 'Admin Added Demonstration Record',
        sourcePublishedAt: new Date().toISOString().slice(0, 10),
        geographicCoverage: `${statDistrict} District (Admin Added)`,
        isDemonstration: true,
      });
      setFeedback(`Added statistic record for ${statDistrict} (${statYear}-${statMonth}).`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add statistic.');
    }
  }

  async function handleAddLocation(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiPost('/admin/locations', {
        division: locDivision,
        district: locDistrict,
        upazila: locUpazila,
        areaName: locArea,
        latitude: Number(locLat),
        longitude: Number(locLng),
        populationDensity: 'urban',
        dataSource: 'Admin Added Reference Location',
      });
      setFeedback(`Added location "${locArea}".`);
      setLocUpazila('');
      setLocArea('');
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add location.');
    }
  }

  async function handleDeleteNetwork(id: string) {
    setFeedback(null);
    try {
      await apiDelete(`/admin/network/${id}`);
      setFeedback(`Removed network measurement ${id}.`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to remove network measurement.');
    }
  }

  async function handleToggleUserRole(u: AdminUserItem) {
    setFeedback(null);
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      await apiPatch(`/admin/users/${u.id}/role`, { role: nextRole });
      setFeedback(`Updated ${u.email} role to ${nextRole}.`);
      await refreshAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Role update blocked.');
    }
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof ShieldCheck }> = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'incidents', label: `Reports (${counts.pendingIncidents ?? 0} Pending)`, icon: FileWarning },
    { id: 'news', label: `News (${counts.unverifiedNews ?? 0} Unverified)`, icon: Newspaper },
    { id: 'stats', label: 'Crime Stats', icon: BarChart3 },
    { id: 'network', label: 'Locations & Network', icon: Signal },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'checkins', label: `Check-Ins (${checkIns.length})`, icon: MapPin },
    { id: 'logs', label: 'Audit Logs', icon: ShieldCheck },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Authorized Administrator Console</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
            Admin Moderation &amp; Data Management
          </h1>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2 border-b border-purple-100 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4C1D95] text-white'
                  : 'bg-white border border-purple-100 text-[#524B69] hover:text-[#4C1D95]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: 'Pending Reports', value: counts.pendingIncidents ?? 0, tone: 'text-amber-700' },
            { label: 'Verified Incidents', value: counts.verifiedIncidents ?? 0, tone: 'text-emerald-700' },
            { label: 'Unverified News', value: counts.unverifiedNews ?? 0, tone: 'text-[#4C1D95]' },
            { label: 'Locations', value: counts.totalLocations ?? 0, tone: 'text-[#1E1B2E]' },
            { label: 'Audit Entries', value: counts.totalAuditLogs ?? 0, tone: 'text-[#6D28D9]' },
          ].map((c) => (
            <div key={c.label} className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs">
              <p className="text-xs text-[#524B69]">{c.label}</p>
              <p className={`mt-2 text-3xl font-bold ${c.tone}`}>{c.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Incident Reports Moderation Tab */}
      {tab === 'incidents' && (
        <div className="space-y-4">
          {incidents.map((inc) => (
            <div
              key={inc.id}
              className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-mono text-[#524B69] mr-2">{inc.id}</span>
                  <span className="font-bold text-[#4C1D95]">{inc.categoryName}</span>
                  <span className="mx-2">•</span>
                  <span className="font-medium text-[#1E1B2E]">
                    {inc.approximateArea}, {inc.district}
                  </span>
                  <span className="mx-2">•</span>
                  <span>{inc.incidentDate}</span>
                </div>
                <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-xs font-semibold text-[#4C1D95] capitalize">
                  {inc.verificationStatus}
                </span>
              </div>

              <p className="text-sm text-[#524B69]">{inc.description}</p>

              {inc.potentialDuplicates.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900 flex items-center gap-2">
                  <CopyCheck className="h-4 w-4 shrink-0" />
                  <span>
                    Potential duplicate match with: {inc.potentialDuplicates.map((d) => d.id).join(', ')}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleVerifyIncident(inc.id, 'verified')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                </button>
                <button
                  type="button"
                  onClick={() => handleVerifyIncident(inc.id, 'rejected')}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" /> Reject
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleVerifyIncident(inc.id, 'duplicate', inc.potentialDuplicates[0]?.id)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#EDE9FE]/50 cursor-pointer"
                >
                  <CopyCheck className="h-3.5 w-3.5" /> Mark Duplicate
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* News Review Tab */}
      {tab === 'news' && (
        <div className="space-y-4">
          {news.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#4C1D95]">
                  {item.district} • {item.categoryName} • {item.sourceName} ({item.publishedAt})
                </span>
                <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 font-semibold text-[#4C1D95]">
                  {item.verificationStatus}
                </span>
              </div>
              <h2 className="text-base font-bold text-[#1E1B2E]">{item.headline}</h2>
              {item.possibleDuplicates.length > 0 && (
                <p className="text-xs text-amber-800">
                  Duplicate cluster matches: {item.possibleDuplicates.map((d) => d.id).join(', ')}
                </p>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleReviewNews(item.id, 'reviewed')}
                  className="rounded-lg bg-[#4C1D95] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Mark Reviewed
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewNews(item.id, 'linked_to_incident')}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Link to Verified Incident
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewNews(item.id, 'dismissed')}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Crime Stats Management Tab */}
      {tab === 'stats' && (
        <form
          onSubmit={handleAddStatistic}
          className="rounded-2xl border border-purple-100 bg-white p-6 shadow-xs space-y-4 max-w-3xl"
        >
          <h2 className="text-lg font-bold text-[#1E1B2E]">
            Add Separated Statistical Record (Demo / Official Schema)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">District</label>
              <input
                value={statDistrict}
                onChange={(e) => setStatDistrict(e.target.value)}
                required
                className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Category Slug</label>
              <select
                value={statCategory}
                onChange={(e) => setStatCategory(e.target.value)}
                className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2"
              >
                <option value="sexual-harassment">Sexual Harassment</option>
                <option value="rape">Reported Rape Case</option>
                <option value="assault">Assault</option>
                <option value="domestic-violence">Domestic Violence</option>
                <option value="violence-against-children">Violence Against Children</option>
                <option value="stalking-intimidation">Stalking &amp; Intimidation</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Year</label>
              <input
                type="number"
                value={statYear}
                onChange={(e) => setStatYear(Number(e.target.value))}
                className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Month (1-12)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={statMonth}
                onChange={(e) => setStatMonth(Number(e.target.value))}
                className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Incidents</label>
              <input type="number" min={0} value={statIncidents} onChange={(e) => setStatIncidents(Number(e.target.value))} className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Victims</label>
              <input type="number" min={0} value={statVictims} onChange={(e) => setStatVictims(Number(e.target.value))} className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Arrests</label>
              <input type="number" min={0} value={statArrests} onChange={(e) => setStatArrests(Number(e.target.value))} className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Pending</label>
              <input type="number" min={0} value={statPending} onChange={(e) => setStatPending(Number(e.target.value))} className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Convictions</label>
              <input type="number" min={0} value={statConvictions} onChange={(e) => setStatConvictions(Number(e.target.value))} className="w-full rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
            </div>
          </div>

          <button type="submit" className="rounded-xl bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white cursor-pointer">
            Add Statistical Record
          </button>
        </form>
      )}

      {/* Locations & Network Tab */}
      {tab === 'network' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleAddLocation}
            className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3"
          >
            <h2 className="text-base font-bold text-[#1E1B2E] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#4C1D95]" />
              <span>Add Reference Location ({locations.length} total)</span>
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input required placeholder="Division" value={locDivision} onChange={(e) => setLocDivision(e.target.value)} className="rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
              <input required placeholder="District" value={locDistrict} onChange={(e) => setLocDistrict(e.target.value)} className="rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
              <input required placeholder="Upazila" value={locUpazila} onChange={(e) => setLocUpazila(e.target.value)} className="rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
              <input required placeholder="Area Name" value={locArea} onChange={(e) => setLocArea(e.target.value)} className="rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
              <input required type="number" step="0.0001" placeholder="Latitude" value={locLat} onChange={(e) => setLocLat(Number(e.target.value))} className="rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
              <input required type="number" step="0.0001" placeholder="Longitude" value={locLng} onChange={(e) => setLocLng(Number(e.target.value))} className="rounded-lg border border-purple-200 bg-[#FAF8FC] px-3 py-2" />
            </div>
            <button type="submit" className="rounded-xl bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white cursor-pointer">
              Add Location
            </button>
          </form>

          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#1E1B2E]">
              Network Measurements ({networkData?.measurements.length ?? 0})
            </h2>
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {(networkData?.measurements ?? []).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-purple-100 bg-[#FAF8FC] px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1E1B2E]">
                      {m.operatorName} — {m.areaName}
                    </p>
                    <p className="text-[#524B69]">
                      {m.downloadMbps} Mbps • {m.availabilityPct}% • {m.measuredAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNetwork(m.id)}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label={`Remove ${m.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Users & Roles Tab */}
      {tab === 'users' && (
        <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-purple-100 text-[#524B69]">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-50">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-semibold">{u.fullName}</td>
                  <td className="py-2.5 pr-4">{u.email}</td>
                  <td className="py-2.5 pr-4">
                    <span className="rounded bg-[#EDE9FE] px-2 py-0.5 font-semibold text-[#4C1D95] uppercase">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleUserRole(u)}
                      className="rounded-lg border border-purple-200 px-2.5 py-1 font-medium text-[#4C1D95] hover:bg-[#EDE9FE]/50 cursor-pointer"
                    >
                      Switch to {u.role === 'admin' ? 'user' : 'admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Check-Ins Tab */}
      {tab === 'checkins' && (
        <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-2.5">
          <h2 className="text-base font-bold text-[#1E1B2E]">
            Opt-In Safety Companion Check-Ins ({checkIns.length})
          </h2>
          {checkIns.length === 0 ? (
            <p className="text-xs text-[#524B69]">No check-ins logged yet.</p>
          ) : (
            checkIns.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-100 bg-[#FAF8FC] px-4 py-2.5 text-xs"
              >
                <div>
                  <span
                    className={`rounded px-2 py-0.5 font-semibold mr-2 ${
                      c.status === 'in_danger'
                        ? 'bg-rose-100 text-rose-800'
                        : c.status === 'might_be_in_danger'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {c.status}
                  </span>
                  <span className="font-semibold text-[#1E1B2E]">{c.matchedAreaName}</span>
                  {c.note && <span className="text-[#524B69] ml-2">— {c.note}</span>}
                </div>
                <span className="text-slate-500">{c.createdAt.slice(0, 19).replace('T', ' ')}</span>
              </div>
            ))
          )}
        </div>
      )}

      {/* Audit Logs Tab */}
      {tab === 'logs' && (
        <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-2 max-h-[420px] overflow-y-auto">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF8FC] border border-purple-100 px-3.5 py-2 text-xs"
            >
              <div>
                <span className="font-mono font-semibold text-[#4C1D95] mr-2">{log.action}</span>
                <span className="text-[#524B69]">
                  {log.targetType} ({log.targetId ?? 'system'}) by {log.actorRole}
                </span>
              </div>
              <span className="text-slate-500">{log.createdAt.slice(0, 19).replace('T', ' ')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
