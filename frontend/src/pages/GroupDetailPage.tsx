import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  ReceiptText,
  Scale,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import { ExpenseForm } from '@/components/expenses/ExpenseForm';
import { AddMemberModal } from '@/components/groups/AddMemberModal';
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
  useDeleteExpense,
  useDeleteSettlement,
  useExpenses,
  useGroupBalances,
  useGroupDetail,
  useGroups,
  useRemoveMember,
  useSettlements,
} from '@/hooks/queries/useLedgerQueries';
import { formatCurrency, formatShortDate } from '@/lib/currency';
import type { ApiError } from '@/types/domain';

type TabKey = 'expenses' | 'balances' | 'settlements' | 'members';

export function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { user } = useAuth();

  const { data: allGroups = [] } = useGroups();
  const { data: group, isLoading, error } = useGroupDetail(groupId);
  const { data: expenses = [] } = useExpenses(groupId);
  const { data: balances } = useGroupBalances(groupId);
  const { data: settlements = [] } = useSettlements(groupId);

  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();
  const removeMember = useRemoveMember(groupId ?? '');
  const deleteSettlement = useDeleteSettlement();

  const [activeTab, setActiveTab] = useState<TabKey>('expenses');
  const [expandedExpenseId, setExpandedExpenseId] = useState<string | null>(null);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [settlePreset, setSettlePreset] = useState<SettlementPreset | null>(null);
  const [settleOpen, setSettleOpen] = useState(false);
  const [memberActionError, setMemberActionError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-2xl border border-[#24262F] bg-[#15161B]" />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="space-y-4">
        <ErrorAlert message={(error as { message?: string })?.message || 'Group not found.'} />
        <Link
          to="/groups"
          className="inline-flex items-center gap-2 text-sm text-[#FB7185] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Groups
        </Link>
      </div>
    );
  }

  const handleRemoveMember = async (memberUserId: string, memberName: string) => {
    setMemberActionError(null);
    if (!window.confirm(`Remove ${memberName} from ${group.name}?`)) return;
    try {
      await removeMember.mutateAsync(memberUserId);
    } catch (err) {
      const apiErr = err as ApiError;
      setMemberActionError(apiErr?.message || 'Unable to remove member.');
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/groups"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to My Groups
      </Link>

      {/* Group Hero */}
      <section className="rounded-2xl border border-[#24262F] bg-gradient-to-r from-[#23212A] via-[#191A22] to-[#13141A] p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <GroupCoverArt variant={group.coverVariant} className="h-24 w-24" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">{group.name}</h1>
                <span className="rounded-md border border-[#2B2E3A] bg-[#1B1D24] px-2 py-0.5 font-mono-num text-xs text-[#9CA3AF]">
                  {group.currency}
                </span>
              </div>
              {group.description && <p className="text-sm text-[#9CA3AF]">{group.description}</p>}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#9CA3AF]">
                <span>{group.members.length} members</span>
                <span className="font-mono-num">
                  Total spent: <strong className="text-white">{formatCurrency(group.totalSpentMinor, group.currency)}</strong>
                </span>
                <span className="font-mono-num">
                  Your net:{' '}
                  <strong
                    className={clsx(
                      group.userNetBalanceMinor > 0
                        ? 'text-[#22C55E]'
                        : group.userNetBalanceMinor < 0
                          ? 'text-[#F87171]'
                          : 'text-[#D1D5DB]',
                    )}
                  >
                    {formatCurrency(group.userNetBalanceMinor, group.currency, { signed: true })}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E0243C]/70 bg-[#E0243C]/10 px-4 text-xs font-medium text-[#FB7185] hover:bg-[#E0243C]/20 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Member
            </button>
            <button
              type="button"
              onClick={() => setShowAddExpense((prev) => !prev)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#E0243C] px-4 text-xs font-semibold text-white hover:bg-[#C81E34]"
            >
              <Plus className="h-4 w-4" />
              {showAddExpense ? 'Hide Expense Form' : 'Add Expense'}
            </button>
          </div>
        </div>
      </section>

      {showAddExpense && (
        <section className="bs-card p-5 space-y-4">
          <h2 className="text-base font-semibold text-white">Log expense in {group.name}</h2>
          <ExpenseForm
            groups={allGroups.length > 0 ? allGroups : [group]}
            fixedGroupId={group.id}
            defaultPayerId={user?.id}
            isSubmitting={createExpense.isPending}
            onSubmit={async (payload) => {
              await createExpense.mutateAsync(payload);
              setShowAddExpense(false);
            }}
            onCancel={() => setShowAddExpense(false)}
          />
        </section>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#22242E] pb-3" role="tablist">
        {(
          [
            { key: 'expenses', label: `Expenses (${expenses.length})`, Icon: ReceiptText },
            { key: 'balances', label: 'Balances & Transfers', Icon: Scale },
            { key: 'settlements', label: `Settlements (${settlements.length})`, Icon: ArrowRight },
            { key: 'members', label: `Members (${group.members.length})`, Icon: Users },
          ] as const
        ).map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(key)}
              className={clsx(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors',
                active
                  ? 'bg-[#E0243C] text-white'
                  : 'bg-[#15161B] text-[#9CA3AF] hover:bg-[#1E2028] hover:text-white',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === 'expenses' && (
        <div className="space-y-2.5">
          {expenses.length === 0 ? (
            <EmptyState
              title="No expenses yet"
              description="Add the first shared expense for this group."
              action={
                <button
                  type="button"
                  onClick={() => setShowAddExpense(true)}
                  className="rounded-xl bg-[#E0243C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C81E34]"
                >
                  Add Expense
                </button>
              }
            />
          ) : (
            expenses.map((expense) => {
              const expanded = expandedExpenseId === expense.id;
              return (
                <div key={expense.id} className="bs-row overflow-hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedExpenseId((prev) => (prev === expense.id ? null : expense.id))
                    }
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <ExpenseCategoryTile category={expense.category} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {expense.description}
                        </p>
                        <p className="mt-0.5 text-xs text-[#9CA3AF]">
                          {formatShortDate(expense.expenseDate)} · Paid by {expense.paidByName} ·{' '}
                          {expense.splitType}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-sm font-semibold text-white">
                        {formatCurrency(expense.amountMinor, expense.currency)}
                      </span>
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 text-[#9CA3AF]" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-[#717787]" />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-[#262934] bg-[#13141A] px-4 py-3.5 space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                        <span>Itemized split breakdown</span>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/expenses/${expense.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#2B2E3A] px-2.5 py-1 text-xs text-[#D1D5DB] hover:bg-[#1F222B]"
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
                      <div className="grid gap-2 sm:grid-cols-2">
                        {expense.splits.map((s) => (
                          <div
                            key={s.userId}
                            className="flex items-center justify-between rounded-lg bg-[#1A1C23] px-3 py-2 text-xs"
                          >
                            <span className="text-[#E5E7EB]">
                              {s.userName}
                              {s.percentage !== undefined ? ` (${s.percentage}%)` : ''}
                            </span>
                            <span className="font-mono-num font-medium text-white">
                              {formatCurrency(s.amountMinor, expense.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === 'balances' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="bs-card p-5 space-y-3">
            <h3 className="text-base font-semibold text-white">Member Net Balances</h3>
            <div className="divide-y divide-[#22242E]">
              {(balances?.memberBalances ?? []).map((m) => (
                <div key={m.userId} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <Avatar initials={m.initials} tone={m.avatarTone} size="sm" />
                    <span className="text-sm font-medium text-[#E5E7EB]">
                      {m.name}
                      {m.userId === user?.id ? ' (You)' : ''}
                    </span>
                  </div>
                  <span
                    className={clsx(
                      'font-mono-num text-sm font-semibold',
                      m.netMinor > 0
                        ? 'text-[#22C55E]'
                        : m.netMinor < 0
                          ? 'text-[#F87171]'
                          : 'text-[#9CA3AF]',
                    )}
                  >
                    {formatCurrency(m.netMinor, group.currency, { signed: true })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bs-card p-5 space-y-3">
            <h3 className="text-base font-semibold text-white">Simplified Settlement Transfers</h3>
            {(balances?.simplifiedDebts.length ?? 0) === 0 ? (
              <EmptyState
                title="Group is settled"
                description="No pending transfers remain in this group."
              />
            ) : (
              <div className="space-y-2.5">
                {balances?.simplifiedDebts.map((edge, idx) => (
                  <div
                    key={`${edge.fromUserId}-${edge.toUserId}-${idx}`}
                    className="bs-row flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="text-sm">
                      <span className="font-semibold text-white">{edge.fromUserName}</span>
                      <span className="mx-1.5 text-[#9CA3AF]">pays</span>
                      <span className="font-semibold text-white">{edge.toUserName}</span>
                      <p className="font-mono-num mt-0.5 text-xs text-[#22C55E]">
                        {formatCurrency(edge.amountMinor, edge.currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSettlePreset({
                          groupId: group.id,
                          fromUserId: edge.fromUserId,
                          toUserId: edge.toUserId,
                          amountMinor: edge.amountMinor,
                        });
                        setSettleOpen(true);
                      }}
                      className="rounded-lg bg-[#E0243C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C81E34]"
                    >
                      Settle Up
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'settlements' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSettlePreset({ groupId: group.id });
                setSettleOpen(true);
              }}
              className="rounded-xl bg-[#E0243C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C81E34]"
            >
              Record Settlement
            </button>
          </div>
          {settlements.length === 0 ? (
            <EmptyState
              title="No settlements recorded"
              description="Recorded payments between members in this group appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {settlements.map((s) => (
                <div
                  key={s.id}
                  className="bs-row flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">
                      {s.fromUserName} paid {s.toUserName}
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      {formatShortDate(s.settledAt)} · {s.method.replace('_', ' ')}
                      {s.note ? ` · ${s.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-sm font-semibold text-[#22C55E]">
                      {formatCurrency(s.amountMinor, s.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Remove this settlement record?')) {
                          void deleteSettlement.mutateAsync(s.id);
                        }
                      }}
                      aria-label="Delete settlement"
                      className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#22252E] hover:text-[#F87171]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="bs-card p-5 space-y-4">
          <ErrorAlert message={memberActionError} />
          <div className="divide-y divide-[#22242E]">
            {group.members.map((member) => {
              const memberBal =
                balances?.memberBalances.find((b) => b.userId === member.userId)?.netMinor ?? 0;
              return (
                <div
                  key={member.userId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <Avatar initials={member.initials} tone={member.avatarTone} size="sm" />
                    <div>
                      <p className="text-sm font-medium text-white">
                        {member.name}
                        {member.userId === user?.id ? ' (You)' : ''}
                      </p>
                      <p className="text-xs text-[#9CA3AF]">{member.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={clsx(
                        'font-mono-num text-xs font-medium',
                        memberBal > 0
                          ? 'text-[#22C55E]'
                          : memberBal < 0
                            ? 'text-[#F87171]'
                            : 'text-[#9CA3AF]',
                      )}
                    >
                      {formatCurrency(memberBal, group.currency, { signed: true })}
                    </span>
                    {member.role !== 'OWNER' && member.userId !== user?.id && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveMember(member.userId, member.name)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2B2E3A] px-2.5 py-1 text-xs text-[#9CA3AF] hover:border-[#E0243C]/60 hover:text-[#FCA5A5]"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AddMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        groupId={group.id}
        groupName={group.name}
      />

      <RecordSettlementModal
        open={settleOpen}
        onClose={() => setSettleOpen(false)}
        groups={allGroups.length > 0 ? allGroups : [group]}
        preset={settlePreset}
      />
    </div>
  );
}
