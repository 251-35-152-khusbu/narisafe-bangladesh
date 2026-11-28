import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileWarning,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiGet, apiPost } from '../services/api';
import type {
  IncidentCategoryItem,
  IncidentSubmissionConfirmation,
  LocationSummary,
  PublicVerifiedIncident,
} from '../types/domain';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';

export function ReportIncidentPage() {
  const [categories, setCategories] = useState<IncidentCategoryItem[]>([]);
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [verifiedReports, setVerifiedReports] = useState<PublicVerifiedIncident[]>([]);

  const [categorySlug, setCategorySlug] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [locationId, setLocationId] = useState('');
  const [approximateArea, setApproximateArea] = useState('');
  const [incidentDate, setIncidentDate] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('evening');
  const [description, setDescription] = useState('');
  const [supportingContext, setSupportingContext] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<IncidentSubmissionConfirmation | null>(null);

  useEffect(() => {
    Promise.all([
      apiGet<IncidentCategoryItem[]>('/categories'),
      apiGet<LocationSummary[]>('/locations/search'),
      apiGet<PublicVerifiedIncident[]>('/incidents/public'),
    ])
      .then(([cats, locs, pub]) => {
        setCategories(cats);
        if (cats.length > 0) setCategorySlug(cats[0].slug);
        setLocations(locs);
        setVerifiedReports(pub);
      })
      .catch(() => {
        // Non-blocking initial load error handled smoothly
      });
  }, []);

  const distinctDistricts = Array.from(new Set(locations.map((l) => l.district))).sort();
  const districtAreas = locations.filter((l) => l.district === district);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!consentGiven) {
      setError('Please confirm consent before submitting your report.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await apiPost<IncidentSubmissionConfirmation>('/incidents', {
        categorySlug,
        locationId: locationId || null,
        district,
        approximateArea,
        incidentDate,
        timeOfDay,
        description,
        supportingContext,
        consentGiven: true,
      });
      setConfirmation(result);
      setApproximateArea('');
      setDescription('');
      setSupportingContext('');
      setConsentGiven(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#FCE7F3] px-3 py-1 text-xs font-semibold text-[#9D174D]">
          <FileWarning className="h-3.5 w-3.5" />
          <span>Privacy-First Community Reporting</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
          Report a Safety Incident
        </h1>
        <p className="text-sm text-[#524B69] mt-1">
          Share approximate area-level safety observations. All submissions enter a{' '}
          <strong>pending administrator verification</strong> queue before appearing publicly.
        </p>
      </div>

      {/* Strict Privacy Reminder */}
      <div className="rounded-xl border border-purple-200 bg-[#EDE9FE]/60 p-4 text-sm text-[#1E1B2E]">
        <div className="flex items-start gap-2.5">
          <Lock className="h-5 w-5 text-[#4C1D95] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#4C1D95]">Survivor &amp; Reporter Privacy Protection</p>
            <p className="text-xs text-[#524B69] leading-relaxed">
              <strong>Do NOT enter</strong> survivor names, phone numbers, email addresses, or exact
              house/flat numbers. Use approximate landmarks or road intersections only. Phone numbers
              and emails are automatically redacted as an extra safeguard.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <div className="lg:col-span-7">
          {confirmation ? (
            <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-xs space-y-4">
              <div className="flex items-center gap-3 text-emerald-800">
                <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
                <div>
                  <h2 className="text-xl font-bold">Report Submitted for Review</h2>
                  <p className="text-xs text-emerald-700">
                    Reference ID: <code className="font-mono font-semibold">{confirmation.id}</code>
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#524B69] leading-relaxed">{confirmation.message}</p>

              <div className="rounded-xl bg-[#FAF8FC] border border-purple-100 p-4 text-xs space-y-1.5 text-[#524B69]">
                <p>
                  <strong>Status:</strong>{' '}
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 font-semibold text-amber-800">
                    {confirmation.verificationStatus} (Pending Admin Review)
                  </span>
                </p>
                <p><strong>Category:</strong> {confirmation.categoryName}</p>
                <p><strong>Approximate Location:</strong> {confirmation.approximateArea}, {confirmation.district}</p>
                <p><strong>Incident Date:</strong> {confirmation.incidentDate}</p>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="rounded-xl bg-[#4C1D95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3B0764] cursor-pointer"
                >
                  Submit Another Report
                </button>
                <Link
                  to="/map"
                  className="rounded-xl border border-purple-200 px-4 py-2 text-sm font-semibold text-[#4C1D95] hover:bg-[#EDE9FE]/50"
                >
                  Return to Safety Map
                </Link>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-purple-100 bg-white p-6 sm:p-8 shadow-xs space-y-5"
            >
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-start gap-2"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="categorySlug" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                    Incident Category *
                  </label>
                  <select
                    id="categorySlug"
                    required
                    value={categorySlug}
                    onChange={(e) => setCategorySlug(e.target.value)}
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="district" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                    District *
                  </label>
                  <select
                    id="district"
                    required
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setLocationId('');
                    }}
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                  >
                    {distinctDistricts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="locationId" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                    Reference Area (Optional)
                  </label>
                  <select
                    id="locationId"
                    value={locationId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setLocationId(id);
                      const chosen = districtAreas.find((a) => a.id === id);
                      if (chosen && !approximateArea) {
                        setApproximateArea(`${chosen.areaName} Vicinity (Approximate)`);
                      }
                    }}
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                  >
                    <option value="">Select reference area (optional)</option>
                    {districtAreas.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.areaName} ({a.upazila})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="approximateArea" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                    Approximate Location / Landmark *
                  </label>
                  <input
                    id="approximateArea"
                    type="text"
                    required
                    minLength={3}
                    maxLength={160}
                    value={approximateArea}
                    onChange={(e) => setApproximateArea(e.target.value)}
                    placeholder="e.g., Near Dhanmondi 27 Footover Bridge"
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="incidentDate" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                    Date of Incident *
                  </label>
                  <input
                    id="incidentDate"
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={incidentDate}
                    onChange={(e) => setIncidentDate(e.target.value)}
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="timeOfDay" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                    Approximate Time of Day
                  </label>
                  <select
                    id="timeOfDay"
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(e.target.value)}
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                  >
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                    <option value="night">Night</option>
                    <option value="unspecified">Prefer not to specify</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="description" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                  Short Non-Identifying Description *
                </label>
                <textarea
                  id="description"
                  required
                  minLength={15}
                  maxLength={1000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe environmental context (lighting, transit area, type of incident) without naming individuals..."
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="supportingContext" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
                  Optional Supporting Context (e.g., lighting, police booth nearby)
                </label>
                <textarea
                  id="supportingContext"
                  maxLength={500}
                  rows={2}
                  value={supportingContext}
                  onChange={(e) => setSupportingContext(e.target.value)}
                  placeholder="Optional details helpful for moderation review..."
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm focus:border-[#4C1D95] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-purple-100 bg-[#FAF8FC] p-3.5 text-xs text-[#524B69] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                  className="mt-0.5 rounded border-purple-300 text-[#4C1D95]"
                />
                <span>
                  I confirm this report contains no personal names, phone numbers, or exact home
                  addresses, and I consent to storing this approximate report for administrator
                  verification under the{' '}
                  <Link to="/privacy" className="font-semibold text-[#4C1D95] underline">
                    NariSafe Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#4C1D95] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#3B0764] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Safely...' : 'Submit Incident Report for Verification'}
              </button>
            </form>
          )}
        </div>

        {/* Verified Public Context Sidebar */}
        <div className="lg:col-span-5 space-y-4">
          <DisclaimerBanner compact />

          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-base font-bold text-[#1E1B2E]">
                Recently Verified Community Context
              </h2>
            </div>
            <p className="text-xs text-[#524B69]">
              Only administrator-verified reports appear here, using approximate area names only.
            </p>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {verifiedReports.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#4C1D95]">{item.categoryName}</span>
                    <span className="text-[#524B69]">{item.incidentDate}</span>
                  </div>
                  <p className="font-medium text-[#1E1B2E] flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#6D28D9]" />
                    <span>
                      {item.approximateArea}, {item.district}
                    </span>
                  </p>
                  <p className="text-[#524B69]">{item.description}</p>
                  <p className="text-[11px] text-slate-500">{item.dataSource}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
