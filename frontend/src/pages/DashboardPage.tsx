import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Plus,
  ReceiptText,
  Scale,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { ExpenseForm } from '@/components/expenses/ExpenseForm';
import { AddMemberModal } from '@/components/groups/AddMemberModal';
import { CreateGroupModal } from '@/components/groups/CreateGroupModal';
import {
  RecordSettlementModal,
  type SettlementPreset,
} from '@/components/settlements/RecordSettlementModal';
import { Avatar } from '@/components/ui/BrandMark';
import { EmptyState, ErrorAlert, SkeletonRow } from '@/components/ui/Feedback';
import { ExpenseCategoryTile, GroupCoverArt } from '@/components/ui/VisualTiles';
import { useAuth } from '@/context/AuthContext';
import {
  useCreateExpense,
  useDashboardSummary,
  useDeleteExpense,
  useGroupBalances,
} from '@/hooks/queries/useLedgerQueries';
import { formatCurrency, formatShortDate } from '@/lib/currency';

export function DashboardPage() {
  const { user } = useAuth();
  const { data: summary, isLoading, error, refetch } = useDashboardSummary();
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const [selectedGroupId, setSelectedGroupId] = useState<string | undefined>(undefined);
  const [groupMenuOpen, setGroupMenuOpen] = useState(false);
  const [expandedExpenseId, setExpandedExpenseId] = useState<string | null>(null);
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [settlementPreset, setSettlementPreset] = useState<SettlementPreset | null>(null);
  const [settleModalOpen, setSettleModalOpen] = useState(false);

  const groups = summary?.groups ?? [];
  const activeGroup = useMemo(() => {
    if (groups.length === 0) return undefined;
    return groups.find((g) => g.id === selectedGroupId) ?? groups[0];
  }, [groups, selectedGroupId]);

  const { data: groupBalances } = useGroupBalances(activeGroup?.id);

  const activeGroupExpenses = useMemo(() => {
    if (!summary || !activeGroup) return [];
    return summary.recentExpenses.filter((e) => e.groupId === activeGroup.id);
  }, [summary, activeGroup]);

  const openSettleModal = () => {
    if (!activeGroup) return;
    const topEdge =
      groupBalances?.simplifiedDebts.find(
        (d) => d.fromUserId === user?.id || d.toUserId === user?.id,
      ) ?? groupBalances?.simplifiedDebts[0];

    setSettlementPreset(
      topEdge
        ? {
            groupId: activeGroup.id,
            fromUserId: topEdge.fromUserId,
            toUserId: topEdge.toUserId,
            amountMinor: topEdge.amountMinor,
          }
        : { groupId: activeGroup.id },
    );
    setSettleModalOpen(true);
  };

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="h-36 animate-pulse rounded-2xl border border-[#24262F] bg-[#15161B]" />
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-72 animate-pulse rounded-2xl border border-[#24262F] bg-[#15161B]" />
          <div className="h-56 animate-pulse rounded-2xl border border-[#24262F] bg-[#15161B]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorAlert message={(error as { message?: string })?.message || 'Failed to load dashboard.'} />
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-xl bg-[#E0243C] px-4 py-2 text-sm font-medium text-white hover:bg-[#C81E34]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!activeGroup) {
    return (
      <div className="py-10">
        <EmptyState
          title="No groups yet"
          description="Create your first group to start logging shared expenses and tracking who owes whom."
          action={
            <button
              type="button"
              onClick={() => setCreateGroupOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-5 text-sm font-semibold text-white hover:bg-[#C81E34]"
            >
              <Plus className="h-4 w-4" />
              Create First Group
            </button>
          }
        />
        <CreateGroupModal
          open={createGroupOpen}
          onClose={() => setCreateGroupOpen(false)}
          defaultCurrency={user?.defaultCurrency}
          onCreated={(created) => setSelectedGroupId(created.id)}
        />
      </div>
    );
  }

  const currentUserBalance =
    groupBalances?.memberBalances.find((m) => m.userId === user?.id)?.netMinor ??
    activeGroup.userNetBalanceMinor;

  return (
    <div className="space-y-5">
      {/* Quick Group Switcher Strip when user has multiple groups */}
      {groups.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Active group">
            {groups.map((g) => {
              const isSelected = g.id === activeGroup.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedGroupId(g.id);
                    setExpandedExpenseId(null);
                  }}
                  className={clsx(
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    isSelected
                      ? 'border-[#E0243C] bg-[#E0243C]/15 text-white'
                      : 'border-[#24262F] bg-[#15161B] text-[#9CA3AF] hover:border-[#343846] hover:text-[#F5F6F8]',
                  )}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#9CA3AF]">
              Overall Net:{' '}
              <strong
                className={clsx(
                  'font-mono-num font-semibold',
                  (summary?.netBalanceMinor ?? 0) > 0
                    ? 'text-[#22C55E]'
                    : (summary?.netBalanceMinor ?? 0) < 0
                      ? 'text-[#F87171]'
                      : 'text-[#D1D5DB]',
                )}
              >
                {formatCurrency(summary?.netBalanceMinor ?? 0, summary?.currency ?? 'PKR', {
                  signed: true,
                })}
              </strong>
            </span>
          </div>
        </div>
      )}

      {/* Main 2-Column Workspace matching the BillSplit reference UI */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Center Column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Featured Group Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-[#24262F] bg-gradient-to-r from-[#23212A] via-[#191A22] to-[#13141A] p-5">
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <GroupCoverArt variant={activeGroup.coverVariant} className="h-24 w-24 sm:h-[104px] sm:w-[104px]" />
                <div className="space-y-2.5">
                  <div>
                    <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">
                      {activeGroup.name}
                    </h1>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#9CA3AF]">
                      <Users className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                      <span>{activeGroup.members.length} members</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center -space-x-1.5">
                      {activeGroup.members.slice(0, 5).map((member) => (
                        <Avatar
                          key={member.userId}
                          initials={member.initials}
                          tone={member.avatarTone}
                          size="sm"
                          title={member.name}
                          className="ring-2 ring-[#191A22]"
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setAddMemberOpen(true)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E0243C]/70 bg-[#E0243C]/10 px-3 text-xs font-medium text-[#FB7185] transition-colors hover:bg-[#E0243C]/20 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Member
                    </button>
                  </div>
                </div>
              </div>

              {/* Top-Right Group Menu */}
              <div className="self-start sm:self-start relative">
                <button
                  type="button"
                  onClick={() => setGroupMenuOpen((prev) => !prev)}
                  aria-label="Group actions"
                  aria-expanded={groupMenuOpen}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#1B1D24]/90 text-[#D1D5DB] transition-colors hover:bg-[#272A35] hover:text-white"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                {groupMenuOpen && (
                  <div className="absolute right-0 top-11 z-30 w-48 rounded-xl border border-[#2A2D38] bg-[#15161B] p-1.5 shadow-2xl">
                    <Link
                      to={`/groups/${activeGroup.id}`}
                      onClick={() => setGroupMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#22252E]"
                    >
                      Open full group view
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setGroupMenuOpen(false);
                        setCreateGroupOpen(true);
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-xs font-medium text-[#E5E7EB] hover:bg-[#22252E]"
                    >
                      Create new group
                    </button>
                    <Link
                      to="/balances"
                      onClick={() => setGroupMenuOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#22252E]"
                    >
                      View all balances
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Recent Expenses Section */}
          <section className="bs-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ReceiptText className="h-5 w-5 text-[#D1D5DB]" aria-hidden="true" />
                <h2 className="text-[17px] font-semibold text-white">Recent Expenses</h2>
              </div>
              <Link
                to={`/groups/${activeGroup.id}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9CA3AF] transition-colors hover:text-white"
              >
                See all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {activeGroupExpenses.length === 0 ? (
              <EmptyState
                title="No expenses recorded yet"
                description="Use the form below to log the first expense for this group."
              />
            ) : (
              <div className="space-y-2.5">
                {activeGroupExpenses.slice(0, 5).map((expense) => {
                  const expanded = expandedExpenseId === expense.id;
                  return (
                    <div key={expense.id} className="bs-row overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExpenseId((prev) => (prev === expense.id ? null : expense.id))
                        }
                        aria-expanded={expanded}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <ExpenseCategoryTile category={expense.category} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#F5F6F8]">
                              {expense.description}
                            </p>
                            <p className="mt-0.5 text-xs text-[#9CA3AF]">
                              {formatShortDate(expense.expenseDate)} · Paid by {expense.paidByName}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-4">
                          <div className="hidden sm:flex items-center -space-x-1">
                            {expense.splits.slice(0, 4).map((split, idx) => (
                              <Avatar
                                key={split.userId}
                                initials={split.userInitials}
                                tone={idx === 0 ? 'crimson' : 'slate'}
                                size="xs"
                                title={`${split.userName}: ${formatCurrency(split.amountMinor, expense.currency)}`}
                                className="ring-2 ring-[#1B1D24]"
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-sm font-semibold text-white">
                              {formatCurrency(expense.amountMinor, expense.currency)}
                            </span>
                            {expanded ? (
                              <ChevronDown className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#717787]" aria-hidden="true" />
                            )}
                          </div>
                        </div>
                      </button>

                      {expanded && (
                        <div className="border-t border-[#262934] bg-[#14151B] px-4 py-3 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CA3AF]">
                            <span>
                              Split method:{' '}
                              <strong className="font-medium text-[#E5E7EB]">
                                {expense.splitType === 'EQUAL'
                                  ? 'Equal Split'
                                  : expense.splitType === 'PERCENTAGE'
                                    ? 'By Percentage'
                                    : 'Exact Amount'}
                              </strong>
                            </span>
                            <div className="flex items-center gap-2">
                              <Link
                                to={`/expenses/${expense.id}/edit`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#2B2E3A] px-2.5 py-1 text-xs text-[#D1D5DB] hover:bg-[#1F222B] hover:text-white"
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete "${expense.description}"?`)) {
                                    void deleteExpense.mutateAsync(expense.id);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E0243C]/40 px-2.5 py-1 text-xs text-[#FCA5A5] hover:bg-[#E0243C]/15"
                              >
                                <Trash2 className="h-3 w-3" />
                                Delete
                              </button>
                            </div>
                          </div>

                          <div className="grid gap-1.5 sm:grid-cols-2">
                            {expense.splits.map((s) => (
                              <div
                                key={s.userId}
                                className="flex items-center justify-between rounded-lg bg-[#1A1C23] px-3 py-1.5 text-xs"
                              >
                                <span className="text-[#D1D5DB]">
                                  {s.userName}
                                  {s.percentage !== undefined ? ` (${s.percentage}%)` : ''}
                                </span>
                                <span className="font-mono-num text-[#F5F6F8]">
                                  {formatCurrency(s.amountMinor, expense.currency)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Inline Add a New Expense Card */}
          <section className="bs-card p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E0243C] text-white"
                aria-hidden="true"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <h2 className="text-[17px] font-semibold text-white">Add a New Expense</h2>
            </div>

            <ExpenseForm
              groups={groups}
              fixedGroupId={activeGroup.id}
              defaultPayerId={user?.id}
              compact
              isSubmitting={createExpense.isPending}
              onSubmit={async (payload) => {
                await createExpense.mutateAsync(payload);
              }}
            />
          </section>
        </div>

        {/* Right Rail: Balances + Group Members */}
        <div className="space-y-5 lg:col-span-4">
          {/* Balances Card */}
          <section className="bs-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-[#D1D5DB]" aria-hidden="true" />
                <h2 className="text-[17px] font-semibold text-white">Balances</h2>
              </div>
              <Link
                to="/balances"
                className="text-xs font-medium text-[#9CA3AF] hover:text-white"
              >
                Details
              </Link>
            </div>

            <div className="divide-y divide-[#22242E]">
              {(groupBalances?.memberBalances ?? []).map((member) => {
                const isSelf = member.userId === user?.id;
                const isPositive = member.netMinor > 0;
                const isNegative = member.netMinor < 0;
                return (
                  <div
                    key={member.userId}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        initials={member.initials}
                        tone={member.avatarTone}
                        size="sm"
                      />
                      <span className="truncate text-sm font-medium text-[#E5E7EB]">
                        {member.name}
                        {isSelf ? ' (You)' : ''}
                      </span>
                    </div>
                    <span
                      className={clsx(
                        'font-mono-num shrink-0 text-sm font-medium',
                        isPositive
                          ? 'text-[#22C55E]'
                          : isNegative
                            ? 'text-[#F87171]'
                            : 'text-[#9CA3AF]',
                      )}
                    >
                      {formatCurrency(member.netMinor, activeGroup.currency, { signed: true })}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Net Callout Box */}
            <div className="flex items-center gap-3.5 rounded-xl border border-[#24262F] bg-[#1B1D24] px-4 py-3.5">
              {currentUserBalance > 0 ? (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#22C55E]" aria-hidden="true" />
              ) : currentUserBalance < 0 ? (
                <AlertCircle className="h-6 w-6 shrink-0 text-[#F87171]" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
              )}
              <div>
                <p className="text-xs text-[#9CA3AF]">
                  {currentUserBalance > 0
                    ? `${user?.name ?? 'You'} should receive`
                    : currentUserBalance < 0
                      ? `${user?.name ?? 'You'} owes in this group`
                      : 'All balances settled'}
                </p>
                <p
                  className={clsx(
                    'font-mono-num text-base font-semibold',
                    currentUserBalance > 0
                      ? 'text-[#22C55E]'
                      : currentUserBalance < 0
                        ? 'text-[#F87171]'
                        : 'text-[#E5E7EB]',
                  )}
                >
                  {formatCurrency(Math.abs(currentUserBalance), activeGroup.currency)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openSettleModal}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[#E0243C] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#C81E34]"
            >
              Settle Up
            </button>
          </section>

          {/* Group Members Card */}
          <section className="bs-card p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#D1D5DB]" aria-hidden="true" />
              <h2 className="text-[17px] font-semibold text-white">Group Members</h2>
            </div>

            <ul className="space-y-3">
              {activeGroup.members.map((member) => (
                <li key={member.userId} className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar initials={member.initials} tone={member.avatarTone} size="sm" />
                    <span className="truncate text-sm font-medium text-[#E5E7EB]">
                      {member.name}
                    </span>
                  </div>
                  {member.role === 'OWNER' && (
                    <span className="rounded-md border border-[#2B2E3A] bg-[#1B1D24] px-2 py-0.5 text-[11px] text-[#9CA3AF]">
                      Admin
                    </span>
                  )}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#2B2E3A] bg-[#1B1D24] px-4 text-sm font-medium text-[#E5E7EB] transition-colors hover:border-[#3A3F4F] hover:bg-[#22252E]"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Invite Friends
            </button>
          </section>
        </div>
      </div>

      {/* Modals */}
      <CreateGroupModal
        open={createGroupOpen}
        onClose={() => setCreateGroupOpen(false)}
        defaultCurrency={user?.defaultCurrency}
        onCreated={(created) => setSelectedGroupId(created.id)}
      />

      <AddMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        groupId={activeGroup.id}
        groupName={activeGroup.name}
      />

      <RecordSettlementModal
        open={settleModalOpen}
        onClose={() => setSettleModalOpen(false)}
        groups={groups}
        preset={settlementPreset}
      />
    </div>
  );
}
