import { Database, Layers } from 'lucide-react';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
          <Layers className="h-3.5 w-3.5" />
          <span>About &amp; Data Principles</span>
        </div>
        <h1 className="text-3xl font-bold text-[#1E1B2E]">Methodology &amp; Data Transparency</h1>
        <p className="text-sm text-[#524B69]">
          &ldquo;Know the Area. Understand the Risks. Plan Your Journey. Stay Connected.&rdquo;
        </p>
      </div>

      <DisclaimerBanner />

      <div className="rounded-2xl border border-purple-100 bg-white p-6 sm:p-8 shadow-xs space-y-6 text-sm text-[#524B69] leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1E1B2E] flex items-center gap-2">
            <Database className="h-5 w-5 text-[#4C1D95]" />
            <span>Five Distinct Data Classifications</span>
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Official Statistics:</strong> Historical records structured to separate reported incidents, victims, arrests, pending cases, and convictions.</li>
            <li><strong>News-Reported Incidents:</strong> Publicly reported articles linked only after admin review and duplicate checks.</li>
            <li><strong>Community-Submitted Reports:</strong> User observations entering a pending queue first.</li>
            <li><strong>Administrator-Verified Incidents:</strong> Reports reviewed and verified by authorized moderators.</li>
            <li><strong>Estimated Analytical Indicators:</strong> Transparent rule-based (and future Scikit-learn) area trend categories.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-[#1E1B2E]">Concern Categories</h2>
          <p>
            Areas are categorized strictly as <strong>Lower Reported Concern</strong>,{' '}
            <strong>Moderate Reported Concern</strong>, <strong>Higher Reported Concern</strong>, or{' '}
            <strong>Insufficient Data</strong>. When evidence is unavailable, NariSafe displays{' '}
            <em>Insufficient Data</em> rather than fabricating values.
          </p>
        </section>
      </div>
    </div>
  );
}
