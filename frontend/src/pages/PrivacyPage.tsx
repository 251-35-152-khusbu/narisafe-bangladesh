import { Lock, ShieldCheck } from 'lucide-react';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
          <Lock className="h-3.5 w-3.5" />
          <span>Privacy Policy &amp; Survivor Protection</span>
        </div>
        <h1 className="text-3xl font-bold text-[#1E1B2E]">Privacy, Consent &amp; Data Protection</h1>
        <p className="text-sm text-[#524B69]">
          How NariSafe Bangladesh handles community reports, location precision, and user accounts.
        </p>
      </div>

      <DisclaimerBanner />

      <div className="rounded-2xl border border-purple-100 bg-white p-6 sm:p-8 shadow-xs space-y-6 text-sm text-[#524B69] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1E1B2E] flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#4C1D95]" />
            <span>1. Zero Public Exposure of Personal Information</span>
          </h2>
          <p>
            NariSafe Bangladesh never displays survivor names, phone numbers, email addresses, exact
            home addresses, or identifiable reporter details publicly. Public incident markers use
            approximate area-level coordinates only.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1E1B2E]">2. Explicit Informed Consent</h2>
          <p>
            Every community incident submission and future mobile network telemetry submission
            requires explicit consent before storage. Pending reports are reviewed by authorized
            administrators before appearing in verified views.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1E1B2E]">3. Data Retention &amp; Auditability</h2>
          <p>
            Community incident records carry a defined retention window (<code>retention_until</code>),
            and moderation or role changes are recorded in immutable <code>verification_logs</code>{' '}
            and <code>audit_logs</code>.
          </p>
        </section>
      </div>
    </div>
  );
}
