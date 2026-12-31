import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Database, RotateCcw, Server } from 'lucide-react';
import { getApiBaseUrl, isMockApiEnabled } from '@/api/client';
import { mockApi } from '@/api/mock/mockApi';
import { Avatar } from '@/components/ui/BrandMark';
import { useAuth } from '@/context/AuthContext';
import { CURRENCY_OPTIONS } from '@/lib/currency';
import type { CurrencyCode } from '@/types/domain';

export function ProfilePage() {
  const { user, updateCurrency, logout } = useAuth();
  const queryClient = useQueryClient();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const mockMode = isMockApiEnabled();

  if (!user) return null;

  const handleCurrencyChange = async (currency: CurrencyCode) => {
    await updateCurrency(currency);
    setSavedNotice(`Default currency updated to ${currency}.`);
    setTimeout(() => setSavedNotice(null), 2500);
  };

  const handleResetDemo = () => {
    if (!window.confirm('Reset all local demo groups, expenses, and settlements to defaults?')) {
      return;
    }
    mockApi.resetDemoData();
    void queryClient.invalidateQueries();
    setSavedNotice('Demo workspace restored to seeded defaults.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">Profile &amp; API Settings</h1>
        <p className="mt-1 text-sm text-[#9CA3AF]">
          Manage your account preferences and inspect backend connectivity.
        </p>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 px-4 py-3 text-sm text-[#86EFAC]"
        >
          <Check className="h-4 w-4 text-[#22C55E]" />
          {savedNotice}
        </div>
      )}

      {/* Account Card */}
      <section className="bs-card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <Avatar initials={user.initials} tone="crimson" size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-white">{user.name}</h2>
            <p className="text-sm text-[#9CA3AF]">{user.email}</p>
          </div>
        </div>

        <div className="border-t border-[#22242E] pt-5 space-y-2">
          <label htmlFor="prof-currency" className="block text-sm font-medium text-[#D1D5DB]">
            Default Currency
          </label>
          <select
            id="prof-currency"
            value={user.defaultCurrency}
            onChange={(e) => void handleCurrencyChange(e.target.value as CurrencyCode)}
            className="bs-input h-10 w-full max-w-xs px-3.5 text-sm"
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#15161B]">
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Backend Connection Status */}
      <section className="bs-card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          {mockMode ? (
            <Database className="h-5 w-5 text-[#FBBF24]" aria-hidden="true" />
          ) : (
            <Server className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
          )}
          <h2 className="text-base font-semibold text-white">Backend Integration Mode</h2>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2 text-sm">
          <div className="rounded-xl border border-[#24262F] bg-[#1B1D24] p-3.5">
            <dt className="text-xs text-[#9CA3AF]">Active Mode</dt>
            <dd className="mt-1 font-medium text-white">
              {mockMode ? 'Mock API (localStorage)' : 'Live REST API'}
            </dd>
          </div>
          <div className="rounded-xl border border-[#24262F] bg-[#1B1D24] p-3.5">
            <dt className="text-xs text-[#9CA3AF]">Configured Base URL</dt>
            <dd className="mt-1 truncate font-mono-num text-xs text-[#D1D5DB]">
              {getApiBaseUrl()}
            </dd>
          </div>
        </dl>

        <p className="text-xs leading-5 text-[#9CA3AF]">
          To connect the live backend, set <code className="text-[#F5F6F8]">VITE_USE_MOCK_API=false</code> and{' '}
          <code className="text-[#F5F6F8]">VITE_API_BASE_URL</code> in <code className="text-[#F5F6F8]">.env</code>. See{' '}
          <code className="text-[#F5F6F8]">docs/API_CONTRACT.md</code> for the exact JSON payload contract.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {mockMode && (
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#2B2E3A] bg-[#1B1D24] px-4 text-xs font-medium text-[#E5E7EB] hover:bg-[#22252E]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E0243C]/60 bg-[#E0243C]/10 px-4 text-xs font-medium text-[#FCA5A5] hover:bg-[#E0243C]/20"
          >
            Sign Out
          </button>
        </div>
      </section>
    </div>
  );
}
