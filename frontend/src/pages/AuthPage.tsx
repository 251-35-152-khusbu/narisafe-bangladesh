import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../hooks/AuthContext';

export function AuthPage() {
  const navigate = useNavigate();
  const { user, login, register, logout } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const authenticated =
        mode === 'login'
          ? await login(email, password)
          : await register(fullName, email, password);

      navigate(authenticated.role === 'admin' ? '/admin' : '/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-2xl border border-purple-100 bg-white p-8 shadow-xs space-y-4 text-center">
          <ShieldCheck className="h-10 w-10 text-emerald-600 mx-auto" />
          <h1 className="text-xl font-bold text-[#1E1B2E]">Signed in as {user.fullName}</h1>
          <p className="text-sm text-[#524B69]">
            {user.email} • Role: <span className="font-semibold uppercase">{user.role}</span>
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="rounded-xl bg-[#4C1D95] px-4 py-2 text-sm font-semibold text-white"
              >
                Open Admin Dashboard
              </Link>
            )}
            <Link
              to="/report"
              className="rounded-xl border border-purple-200 px-4 py-2 text-sm font-semibold text-[#4C1D95]"
            >
              Report Incident
            </Link>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 space-y-6">
      <div className="rounded-2xl border border-purple-100 bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#4C1D95] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E1B2E] pt-2">
            {mode === 'login' ? 'Sign In to NariSafe' : 'Create a NariSafe Account'}
          </h1>
          <p className="text-xs text-[#524B69]">
            Secure JWT authentication with bcrypt password hashing and role-based access control.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#FAF8FC] p-1 border border-purple-100 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-lg py-2 transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-[#4C1D95] text-white' : 'text-[#524B69]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`rounded-lg py-2 transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-[#4C1D95] text-white' : 'text-[#524B69]'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="fullName" className="block text-xs font-semibold text-[#1E1B2E] mb-1">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-[#1E1B2E] mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-[#1E1B2E] mb-1">
              Password {mode === 'register' && '(minimum 8 characters)'}
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#4C1D95] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764] disabled:opacity-60 cursor-pointer"
          >
            {mode === 'login' ? <KeyRound className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>
        </form>
      </div>

      {/* Academic Demo Credentials Box */}
      <div className="rounded-2xl border border-purple-200 bg-[#EDE9FE]/50 p-4 text-xs text-[#524B69] space-y-2">
        <p className="font-semibold text-[#4C1D95]">Development Demonstration Accounts</p>
        <div className="space-y-1">
          <p>
            <strong>Standard User:</strong> <code>user@narisafe.demo</code> /{' '}
            <code>NariUser#2026</code>
          </p>
          <p>
            <strong>Administrator:</strong> <code>admin@narisafe.demo</code> /{' '}
            <code>NariAdmin#2026</code>
          </p>
        </div>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setEmail('user@narisafe.demo');
              setPassword('NariUser#2026');
            }}
            className="rounded-lg bg-white border border-purple-200 px-2.5 py-1 text-[11px] font-semibold text-[#4C1D95] cursor-pointer"
          >
            Fill Demo User
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setEmail('admin@narisafe.demo');
              setPassword('NariAdmin#2026');
            }}
            className="rounded-lg bg-white border border-purple-200 px-2.5 py-1 text-[11px] font-semibold text-[#4C1D95] cursor-pointer"
          >
            Fill Demo Admin
          </button>
        </div>
      </div>
    </div>
  );
}
