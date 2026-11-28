import { Link } from 'react-router-dom';
import { Mail, Shield } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-purple-100 bg-white mt-16">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4C1D95] text-white">
                <Shield className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-[#1E1B2E]">NariSafe Bangladesh</span>
            </div>
            <p className="text-sm text-[#524B69] max-w-md leading-relaxed">
              &ldquo;Know the Area. Understand the Risks. Plan Your Journey. Stay Connected.&rdquo;
              An academic &amp; civic geospatial platform supporting transparent, privacy-first
              women&apos;s safety awareness across Bangladesh.
            </p>
            <p className="text-xs text-[#524B69]">
              Never labels any area 100% safe or unsafe. Distinguishes official, news, community,
              and analytical records.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E1B2E] mb-3">Platform Modules</h3>
            <ul className="space-y-2 text-sm text-[#524B69]">
              <li><Link to="/map" className="hover:text-[#4C1D95]">Women&apos;s Safety Map</Link></li>
              <li><Link to="/statistics" className="hover:text-[#4C1D95]">Crime Statistics</Link></li>
              <li><Link to="/news" className="hover:text-[#4C1D95]">News Monitoring</Link></li>
              <li><Link to="/report" className="hover:text-[#4C1D95]">Community Reporting</Link></li>
              <li><Link to="/network" className="hover:text-[#4C1D95]">Mobile Network Coverage</Link></li>
              <li><Link to="/routes" className="hover:text-[#4C1D95]">Safety Route Comparison</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E1B2E] mb-3">Trust, Privacy &amp; Contact</h3>
            <ul className="space-y-2 text-sm text-[#524B69]">
              <li><Link to="/about" className="hover:text-[#4C1D95]">About &amp; Data Methodology</Link></li>
              <li><Link to="/privacy" className="hover:text-[#4C1D95]">Privacy Policy &amp; Consent</Link></li>
              <li><Link to="/emergency" className="hover:text-[#4C1D95]">Emergency Helplines (999 / 109)</Link></li>
              <li><Link to="/admin" className="hover:text-[#4C1D95]">Admin Moderation</Link></li>
              <li className="pt-1 flex items-center gap-1.5 text-xs">
                <Mail className="h-3.5 w-3.5 text-[#4C1D95]" />
                <span>contact@narisafe-bd.org (Academic Demo)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-purple-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#524B69]">
          <p>&copy; {new Date().getFullYear()} NariSafe Bangladesh. Built for public safety research &amp; civic empowerment.</p>
          <p>Data labels: Official • News • Community • Verified • Analytical</p>
        </div>
      </div>
    </footer>
  );
}
