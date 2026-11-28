import { FormEvent, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  Filter,
  Radio,
  RotateCcw,
  Signal,
  Smartphone,
} from 'lucide-react';
import { apiGet, apiPost } from '../services/api';
import type {
  LocationSummary,
  NetworkCoverageResponse,
  NetworkMeasurementItem,
} from '../types/domain';
import { DataSourceTag } from '../components/ui/DataSourceTag';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';

export function NetworkCoveragePage() {
  const [district, setDistrict] = useState('');
  const [operator, setOperator] = useState('');
  const [data, setData] = useState<NetworkCoverageResponse | null>(null);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Future Android Consent Telemetry Preview Form
  const [showTelemetryForm, setShowTelemetryForm] = useState(false);
  const [opCode, setOpCode] = useState<'GP' | 'ROBI' | 'BL' | 'TT'>('GP');
  const [locId, setLocId] = useState('loc-dhk-dhanmondi');
  const [signalDbm, setSignalDbm] = useState(-76);
  const [downloadMbps, setDownloadMbps] = useState(28.4);
  const [uploadMbps, setUploadMbps] = useState(9.2);
  const [callQuality, setCallQuality] = useState(4.3);
  const [availabilityPct, setAvailabilityPct] = useState(96.5);
  const [has4g, setHas4g] = useState(true);
  const [has5g, setHas5g] = useState(false);
  const [consentRecorded, setConsentRecorded] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function loadNetwork() {
    const params = new URLSearchParams();
    if (district) params.set('district', district);
    if (operator) params.set('operator', operator);

    setLoading(true);
    apiGet<NetworkCoverageResponse>(`/network?${params.toString()}`)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load network coverage.');
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadNetwork();
  }, [district, operator]);

  useEffect(() => {
    apiGet<LocationSummary[]>('/locations/search')
      .then((locs) => {
        setLocations(locs);
        if (locs.length > 0) setLocId(locs[0].id);
      })
      .catch(() => {});
  }, []);

  async function handleTelemetrySubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitStatus(null);
    if (!consentRecorded) {
      setSubmitError('Explicit consent is required to record field telemetry.');
      return;
    }

    try {
      const created = await apiPost<NetworkMeasurementItem>('/network/measurements', {
        operatorCode: opCode,
        locationId: locId,
        has2g: true,
        has3g: true,
        has4g,
        has5g,
        signalStrengthDbm: Number(signalDbm),
        downloadMbps: Number(downloadMbps),
        uploadMbps: Number(uploadMbps),
        callQualityScore: Number(callQuality),
        availabilityPct: Number(availabilityPct),
        measuredAt: new Date().toISOString().slice(0, 10),
        devicePlatform: 'android_sdk_future',
        consentRecorded: true,
      });
      setSubmitStatus(`Recorded consented measurement (${created.operatorName} — ${created.areaName}).`);
      setConsentRecorded(false);
      loadNetwork();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to record measurement.');
    }
  }

  const chartData = (data?.operatorSummaries ?? [])
    .filter((o) => o.hasData)
    .map((o) => ({
      name: o.name,
      downloadMbps: o.avgDownloadMbps ?? 0,
      uploadMbps: o.avgUploadMbps ?? 0,
      availabilityPct: o.avgAvailabilityPct ?? 0,
    }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
            <Radio className="h-3.5 w-3.5" />
            <span>Connectivity Intelligence • 4 Bangladeshi Operators</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
            Mobile Network Coverage
          </h1>
          <p className="text-sm text-[#524B69] mt-1">
            Compare Grameenphone, Robi, Banglalink, and Teletalk 2G–5G availability, signal
            strength, throughput, and call quality across Bangladesh.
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

      <DisclaimerBanner compact />

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-purple-100 bg-white p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1E1B2E] flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#4C1D95]" />
            <span>Filter by District &amp; Operator</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setDistrict('');
              setOperator('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-medium text-[#4C1D95] hover:bg-[#EDE9FE]/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            aria-label="Filter network coverage by district"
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
            value={operator}
            onChange={(e) => setOperator(e.target.value)}
            aria-label="Filter network coverage by operator"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Operators (GP, Robi, Banglalink, Teletalk)</option>
            {(data?.filterOptions.operators ?? []).map((op) => (
              <option key={op.id} value={op.code}>
                {op.name}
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

      {/* Operator Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(data?.operatorSummaries ?? []).map((op) => (
          <div
            key={op.operatorId}
            className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: op.brandColor }}
                />
                <h2 className="text-base font-bold text-[#1E1B2E]">{op.name}</h2>
              </div>
              <span className="text-xs font-mono text-[#524B69]">{op.code}</span>
            </div>

            {op.hasData ? (
              <>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  {(['2G', '3G', '4G', '5G'] as const).map((gen) => {
                    const enabled =
                      (gen === '2G' && op.has2g) ||
                      (gen === '3G' && op.has3g) ||
                      (gen === '4G' && op.has4g) ||
                      (gen === '5G' && op.has5g);
                    return (
                      <span
                        key={gen}
                        className={`rounded px-2 py-0.5 ${
                          enabled
                            ? 'bg-[#EDE9FE] text-[#4C1D95]'
                            : 'bg-slate-100 text-slate-400 line-through'
                        }`}
                      >
                        {gen}
                      </span>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="block text-[#524B69]">Availability</span>
                    <span className="font-bold text-[#4C1D95]">{op.avgAvailabilityPct}%</span>
                  </div>
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="block text-[#524B69]">Signal</span>
                    <span className="font-bold text-[#1E1B2E]">{op.avgSignalDbm} dBm</span>
                  </div>
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="block text-[#524B69]">Down / Up</span>
                    <span className="font-bold text-[#1E1B2E]">
                      {op.avgDownloadMbps} / {op.avgUploadMbps} Mbps
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="block text-[#524B69]">Call Quality</span>
                    <span className="font-bold text-emerald-700">{op.avgCallQuality} / 5</span>
                  </div>
                </div>

                <p className="text-[11px] text-[#524B69]">
                  Last sample: {op.lastMeasuredAt} ({op.sampleCount} sample{op.sampleCount > 1 ? 's' : ''})
                </p>
              </>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                Insufficient Data for the active district/operator filter.
              </div>
            )}
          </div>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-purple-100 bg-white p-8 text-center text-sm text-[#524B69]">
          Loading mobile network measurements...
        </div>
      ) : data && !data.hasData ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <AlertCircle className="h-8 w-8 text-slate-500 mx-auto" />
          <h2 className="text-lg font-bold text-[#1E1B2E]">Insufficient Data</h2>
          <p className="text-sm text-[#524B69]">
            No network telemetry samples exist yet for the chosen district and operator.
          </p>
        </div>
      ) : data ? (
        <>
          {/* Comparison Chart */}
          {chartData.length > 0 && (
            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h2 className="text-base font-bold text-[#1E1B2E] flex items-center gap-2">
                <Signal className="h-4 w-4 text-[#4C1D95]" />
                <span>Sample Speed &amp; Availability Comparison (Demonstration)</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE9FE" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#524B69' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#524B69' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="downloadMbps" name="Download (Mbps)" fill="#4C1D95" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="uploadMbps" name="Upload (Mbps)" fill="#F472B6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="availabilityPct" name="Availability (%)" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Detailed Measurements Table */}
          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3 overflow-x-auto">
            <h2 className="text-base font-bold text-[#1E1B2E]">
              Recorded Area Measurements ({data.measurements.length})
            </h2>
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-purple-100 text-[#524B69]">
                <tr>
                  <th className="py-2.5 pr-4">Operator</th>
                  <th className="py-2.5 pr-4">Area &amp; District</th>
                  <th className="py-2.5 pr-4">Technologies</th>
                  <th className="py-2.5 pr-3 text-right">Signal</th>
                  <th className="py-2.5 pr-3 text-right">Down / Up</th>
                  <th className="py-2.5 pr-3 text-right">Call Quality</th>
                  <th className="py-2.5 pr-3 text-right">Availability</th>
                  <th className="py-2.5 pr-4">Measured</th>
                  <th className="py-2.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {data.measurements.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8FC]">
                    <td className="py-2.5 pr-4 font-semibold text-[#1E1B2E]">{m.operatorName}</td>
                    <td className="py-2.5 pr-4 text-[#524B69]">
                      {m.areaName}, {m.district}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[#4C1D95]">
                      {[m.has2g && '2G', m.has3g && '3G', m.has4g && '4G', m.has5g && '5G']
                        .filter(Boolean)
                        .join(' / ')}
                    </td>
                    <td className="py-2.5 pr-3 text-right">{m.signalStrengthDbm} dBm</td>
                    <td className="py-2.5 pr-3 text-right">
                      {m.downloadMbps} / {m.uploadMbps} Mbps
                    </td>
                    <td className="py-2.5 pr-3 text-right text-emerald-700 font-medium">
                      {m.callQualityScore} / 5
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-[#4C1D95]">
                      {m.availabilityPct}%
                    </td>
                    <td className="py-2.5 pr-4 text-[#524B69]">{m.measuredAt}</td>
                    <td className="py-2.5 text-[#524B69]">
                      {m.isDemonstration && (
                        <span className="rounded bg-[#EDE9FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#4C1D95] mr-1.5">
                          Demo
                        </span>
                      )}
                      {m.measurementSource}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {/* Future Android Consent Telemetry Integration Section */}
      <div className="rounded-2xl border border-purple-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#4C1D95] shrink-0">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1E1B2E]">
                Future Android User Telemetry (Consent-First Architecture)
              </h2>
              <p className="text-xs text-[#524B69]">
                {data?.meta.androidTelemetryNote ??
                  'Android users can submit opt-in signal and speed measurements with explicit consent.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowTelemetryForm((prev) => !prev)}
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-4 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#EDE9FE] cursor-pointer self-start"
          >
            {showTelemetryForm ? 'Hide Field Submission Test' : 'Test Consent Telemetry API'}
          </button>
        </div>

        {showTelemetryForm && (
          <form onSubmit={handleTelemetrySubmit} className="border-t border-purple-100 pt-4 space-y-4">
            {submitError && (
              <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                {submitError}
              </p>
            )}
            {submitStatus && (
              <p className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitStatus}</span>
              </p>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Operator</label>
                <select
                  value={opCode}
                  onChange={(e) => setOpCode(e.target.value as 'GP' | 'ROBI' | 'BL' | 'TT')}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                >
                  <option value="GP">Grameenphone</option>
                  <option value="ROBI">Robi</option>
                  <option value="BL">Banglalink</option>
                  <option value="TT">Teletalk</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Location</label>
                <select
                  value={locId}
                  onChange={(e) => setLocId(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.areaName} ({l.district})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Signal (dBm)</label>
                <input
                  type="number"
                  min={-140}
                  max={-30}
                  value={signalDbm}
                  onChange={(e) => setSignalDbm(Number(e.target.value))}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Download (Mbps)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={downloadMbps}
                  onChange={(e) => setDownloadMbps(Number(e.target.value))}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Upload (Mbps)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={uploadMbps}
                  onChange={(e) => setUploadMbps(Number(e.target.value))}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Call Quality (0–5)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={5}
                  value={callQuality}
                  onChange={(e) => setCallQuality(Number(e.target.value))}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#524B69] mb-1">Availability (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={availabilityPct}
                  onChange={(e) => setAvailabilityPct(Number(e.target.value))}
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#524B69]">
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={has4g} onChange={(e) => setHas4g(e.target.checked)} />
                <span>4G Available</span>
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={has5g} onChange={(e) => setHas5g(e.target.checked)} />
                <span>5G Available</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-medium text-[#1E1B2E]">
                <input
                  type="checkbox"
                  checked={consentRecorded}
                  onChange={(e) => setConsentRecorded(e.target.checked)}
                />
                <span>I consent to submitting anonymous area-level network measurements.</span>
              </label>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B0764] cursor-pointer"
            >
              Submit Consented Measurement
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
