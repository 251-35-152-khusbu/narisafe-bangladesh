import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut, Menu, PhoneCall, Shield, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../hooks/AuthContext';

const NAV_ITEMS = [
  { to: '/map', label: 'Safety Map' },
  { to: '/statistics', label: 'Crime Stats' },
  { to: '/news', label: 'News Monitor' },
  { to: '/report', label: 'Report Incident' },
  { to: '/network', label: 'Network' },
  { to: '/trends', label: 'Trends' },
  { to: '/routes', label: 'Routes' },
  { to: '/companion', label: 'SOS Companion' },
  { to: '/emergency', label: 'Emergency' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-purple-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#4C1D95] to-[#6D28D9] text-white shadow-sm transition-transform group-hover:scale-105">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold leading-tight text-[#1E1B2E]">
              NariSafe <span className="text-[#4C1D95]">Bangladesh</span>
            </span>
            <span className="hidden sm:block text-[11px] text-[#524B69]">
              Geospatial Safety Intelligence
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EDE9FE] text-[#4C1D95]'
                    : 'text-[#524B69] hover:bg-[#FAF8FC] hover:text-[#4C1D95]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden xl:flex items-center gap-2">
          <Link
            to="/companion"
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Live SOS</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#EDE9FE] px-3 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#C4B5FD]/50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Admin</span>
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                title={`Signed in as ${user.fullName} (${user.role})`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 px-3 py-2 text-xs font-medium text-[#524B69] hover:text-[#4C1D95] cursor-pointer"
              >
                <span className="max-w-[90px] truncate">{user.fullName.split(' ')[0]}</span>
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="rounded-lg bg-[#4C1D95] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#3B0764] transition-colors"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile/Tablet Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="xl:hidden inline-flex items-center justify-center rounded-lg border border-purple-100 p-2 text-[#4C1D95] hover:bg-[#EDE9FE]/60"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-purple-100 bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-[#EDE9FE] text-[#4C1D95]'
                    : 'text-[#524B69] hover:bg-[#FAF8FC] hover:text-[#4C1D95]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-2 flex items-center gap-2 border-t border-purple-100">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center rounded-lg bg-[#EDE9FE] px-3 py-2.5 text-sm font-semibold text-[#4C1D95]"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="flex-1 rounded-lg border border-purple-200 px-3 py-2.5 text-sm font-medium text-[#4C1D95]"
                >
                  Sign Out ({user.fullName.split(' ')[0]})
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center rounded-lg bg-[#4C1D95] px-4 py-2.5 text-sm font-medium text-white"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
