import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import {
  Home,
  LogOut,
  Menu,
  Plus,
  Scale,
  Search,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { isMockApiEnabled } from '@/api/client';
import { Avatar, BrandMark } from '@/components/ui/BrandMark';
import { useAuth } from '@/context/AuthContext';
import { useGroups } from '@/hooks/queries/useLedgerQueries';
import { formatCurrency } from '@/lib/currency';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/groups', label: 'My Groups', icon: Users },
  { to: '/expenses/new', label: 'Add Expense', icon: Plus },
  { to: '/balances', label: 'Balances', icon: Scale },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: groups = [] } = useGroups();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.members.some((m) => m.name.toLowerCase().includes(q)),
    );
  }, [groups, searchQuery]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#090A0D] px-4 py-6">
      <div className="space-y-8">
        <div className="flex items-center justify-between px-2">
          <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
            <BrandMark />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#1B1D24] hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="space-y-1.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-gradient-to-r from-[#B81E34] to-[#8C1929] text-white shadow-[0_4px_14px_rgba(224,36,60,0.25)]'
                    : 'text-[#9CA3AF] hover:bg-[#15161B] hover:text-[#F5F6F8]',
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#1D1F27] pt-4">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#9CA3AF] transition-colors hover:bg-[#15161B] hover:text-[#F5F6F8]"
        >
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0E0F13] text-[#F5F6F8] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[228px] shrink-0 border-r border-[#1D1F27] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/75"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-[248px] h-full border-r border-[#1D1F27]">{sidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#1D1F27] bg-[#0E0F13]/95 px-4 py-3.5 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#24262F] bg-[#15161B] text-[#D1D5DB] hover:bg-[#1D1F27] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative w-full max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#717787]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                placeholder="Search groups..."
                aria-label="Search groups"
                className="bs-input h-10 w-full pl-10 pr-4 text-sm"
              />

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-40 rounded-xl border border-[#2A2D38] bg-[#15161B] p-1.5 shadow-2xl">
                  {filteredGroups.length === 0 ? (
                    <p className="px-3 py-2.5 text-xs text-[#9CA3AF]">
                      No groups match “{searchQuery}”.
                    </p>
                  ) : (
                    filteredGroups.map((group) => (
                      <button
                        key={group.id}
                        type="button"
                        onMouseDown={() => {
                          setSearchQuery('');
                          navigate(`/groups/${group.id}`);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[#1F222B]"
                      >
                        <div>
                          <p className="font-medium text-[#F5F6F8]">{group.name}</p>
                          <p className="text-xs text-[#9CA3AF]">{group.members.length} members</p>
                        </div>
                        <span
                          className={clsx(
                            'font-mono-num text-xs font-medium',
                            group.userNetBalanceMinor > 0
                              ? 'text-[#22C55E]'
                              : group.userNetBalanceMinor < 0
                                ? 'text-[#F87171]'
                                : 'text-[#9CA3AF]',
                          )}
                        >
                          {formatCurrency(group.userNetBalanceMinor, group.currency, {
                            signed: true,
                          })}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isMockApiEnabled() && (
              <Link
                to="/profile"
                title="Running with local mock API data"
                className="hidden sm:inline-flex items-center rounded-full border border-[#2A2D38] bg-[#15161B] px-2.5 py-1 text-[11px] font-medium text-[#9CA3AF] transition-colors hover:border-[#3A3F4F] hover:text-[#F5F6F8]"
              >
                Mock API
              </Link>
            )}
            <Link
              to="/profile"
              aria-label={`Profile: ${user?.name ?? 'User'}`}
              className="rounded-full transition-opacity hover:opacity-90"
            >
              <Avatar
                initials={user?.initials ?? 'AZ'}
                tone="zinc"
                size="md"
                className="bg-[#232630] border-[#343846] text-[#F5F6F8]"
              />
            </Link>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
