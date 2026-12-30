import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowRight, Plus, Search, Users } from 'lucide-react';
import { CreateGroupModal } from '@/components/groups/CreateGroupModal';
import { Avatar } from '@/components/ui/BrandMark';
import { EmptyState, ErrorAlert, SkeletonRow } from '@/components/ui/Feedback';
import { GroupCoverArt } from '@/components/ui/VisualTiles';
import { useAuth } from '@/context/AuthContext';
import { useGroups } from '@/hooks/queries/useLedgerQueries';
import { formatCurrency } from '@/lib/currency';
import type { GroupCategory } from '@/types/domain';

const FILTER_TABS: Array<{ value: 'ALL' | GroupCategory; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'FRIENDS', label: 'Friends' },
  { value: 'TRIP', label: 'Trips' },
  { value: 'HOME', label: 'Home / Flat' },
  { value: 'DINNER', label: 'Dining' },
  { value: 'OFFICE', label: 'Office' },
];

export function GroupsPage() {
  const { user } = useAuth();
  const { data: groups = [], isLoading, error } = useGroups();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | GroupCategory>('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((group) => {
      const matchesCategory = categoryFilter === 'ALL' || group.category === categoryFilter;
      const matchesSearch =
        !q ||
        group.name.toLowerCase().includes(q) ||
        (group.description ?? '').toLowerCase().includes(q) ||
        group.members.some((m) => m.name.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [groups, search, categoryFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">My Groups</h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Manage shared ledgers, add members, and track balances per group.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E0243C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C81E34]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Group
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter groups by category">
          {FILTER_TABS.map((tab) => {
            const active = categoryFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(tab.value)}
                className={clsx(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-[#E0243C] bg-[#E0243C]/15 text-white'
                    : 'border-[#24262F] bg-[#15161B] text-[#9CA3AF] hover:border-[#343846] hover:text-white',
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#717787]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter groups or members..."
            className="bs-input h-9 w-full pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      {error && <ErrorAlert message={(error as { message?: string })?.message || 'Failed to load groups.'} />}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : filteredGroups.length === 0 ? (
        <EmptyState
          title="No groups match your filter"
          description="Try clearing the search query or create a new group for your upcoming trip or flat."
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-4 text-sm font-semibold text-white hover:bg-[#C81E34]"
            >
              <Plus className="h-4 w-4" />
              Create Group
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredGroups.map((group) => {
            const isOwed = group.userNetBalanceMinor > 0;
            const isOwing = group.userNetBalanceMinor < 0;

            return (
              <Link
                key={group.id}
                to={`/groups/${group.id}`}
                className="group bs-card flex flex-col justify-between gap-4 p-5 transition-colors hover:border-[#343846] hover:bg-[#181A21]"
              >
                <div className="flex items-start gap-4">
                  <GroupCoverArt variant={group.coverVariant} className="h-20 w-20" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="truncate text-lg font-semibold text-white group-hover:text-[#FDA4AF] transition-colors">
                        {group.name}
                      </h2>
                      <span className="shrink-0 rounded-md border border-[#2B2E3A] bg-[#1B1D24] px-2 py-0.5 font-mono-num text-[11px] text-[#9CA3AF]">
                        {group.currency}
                      </span>
                    </div>
                    {group.description && (
                      <p className="line-clamp-2 text-xs text-[#9CA3AF]">{group.description}</p>
                    )}
                    <div className="flex items-center gap-2 pt-1 text-xs text-[#9CA3AF]">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{group.members.length} members</span>
                      <span className="text-[#4B5563]">·</span>
                      <span className="font-mono-num">
                        Total {formatCurrency(group.totalSpentMinor, group.currency)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#22242E] pt-3.5">
                  <div className="flex items-center -space-x-1.5">
                    {group.members.slice(0, 5).map((member) => (
                      <Avatar
                        key={member.userId}
                        initials={member.initials}
                        tone={member.avatarTone}
                        size="xs"
                        title={member.name}
                        className="ring-2 ring-[#15161B]"
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={clsx(
                        'font-mono-num text-sm font-semibold',
                        isOwed ? 'text-[#22C55E]' : isOwing ? 'text-[#F87171]' : 'text-[#9CA3AF]',
                      )}
                    >
                      {isOwed
                        ? `Owed ${formatCurrency(group.userNetBalanceMinor, group.currency)}`
                        : isOwing
                          ? `You owe ${formatCurrency(Math.abs(group.userNetBalanceMinor), group.currency)}`
                          : 'Settled up'}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-[#717787] transition-transform group-hover:translate-x-0.5 group-hover:text-white"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateGroupModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultCurrency={user?.defaultCurrency}
      />
    </div>
  );
}
