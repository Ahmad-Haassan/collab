import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { ArrowRight, CheckCircle2, Plus, Scale, Trash2 } from 'lucide-react';
import {
  RecordSettlementModal,
  type SettlementPreset,
} from '@/components/settlements/RecordSettlementModal';
import { EmptyState, ErrorAlert, SkeletonRow } from '@/components/ui/Feedback';
import { useAuth } from '@/context/AuthContext';
import {
  useDashboardSummary,
  useDeleteSettlement,
  useSettlements,
} from '@/hooks/queries/useLedgerQueries';
import { formatCurrency, formatShortDate } from '@/lib/currency';

export function BalancesPage() {
  const { user } = useAuth();
  const { data: summary, isLoading, error } = useDashboardSummary();
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const { data: settlements = [] } = useSettlements(
    groupFilter === 'ALL' ? undefined : groupFilter,
  );
  const deleteSettlement = useDeleteSettlement();

  const [settlePreset, setSettlePreset] = useState<SettlementPreset | null>(null);
  const [settleOpen, setSettleOpen] = useState(false);

  const groups = summary?.groups ?? [];

  const filteredDebts = useMemo(() => {
    const debts = summary?.simplifiedDebts ?? [];
    if (groupFilter === 'ALL') return debts;
    return debts.filter((d) => d.groupId === groupFilter);
  }, [summary, groupFilter]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
        <SkeletonRow />
      </div>
    );
  }

  if (error || !summary) {
    return <ErrorAlert message="Failed to load balances and settlements." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">
            Balances &amp; Settlements
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Minimum-transfer settlement suggestions and complete payment history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter balances by group"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="bs-input h-10 px-3 text-xs"
          >
            <option value="ALL" className="bg-[#15161B]">
              All Groups
            </option>
            {groups.map((g) => (
              <option key={g.id} value={g.id} className="bg-[#15161B]">
                {g.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={groups.length === 0}
            onClick={() => {
              setSettlePreset(
                groupFilter !== 'ALL' ? { groupId: groupFilter } : { groupId: groups[0]?.id ?? '' },
              );
              setSettleOpen(true);
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-4 text-xs font-semibold text-white hover:bg-[#C81E34] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Record Settlement
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="bs-card p-5">
          <dt className="text-xs font-medium text-[#9CA3AF]">Net Balance</dt>
          <dd
            className={clsx(
              'font-mono-num mt-2 text-2xl font-semibold',
              summary.netBalanceMinor > 0
                ? 'text-[#22C55E]'
                : summary.netBalanceMinor < 0
                  ? 'text-[#F87171]'
                  : 'text-white',
            )}
          >
            {formatCurrency(summary.netBalanceMinor, summary.currency, { signed: true })}
          </dd>
        </div>

        <div className="bs-card p-5">
          <dt className="text-xs font-medium text-[#9CA3AF]">You Are Owed</dt>
          <dd className="font-mono-num mt-2 text-2xl font-semibold text-[#22C55E]">
            {formatCurrency(summary.totalOwedToYouMinor, summary.currency)}
          </dd>
        </div>

        <div className="bs-card p-5">
          <dt className="text-xs font-medium text-[#9CA3AF]">You Owe</dt>
          <dd className="font-mono-num mt-2 text-2xl font-semibold text-[#F87171]">
            {formatCurrency(summary.totalYouOweMinor, summary.currency)}
          </dd>
        </div>
      </dl>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Simplified Debts */}
        <section className="bs-card p-5 space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 text-[#D1D5DB]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Suggested Transfers</h2>
          </div>

          {filteredDebts.length === 0 ? (
            <EmptyState
              title="All settled up"
              description="Nobody owes anything in the selected scope."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredDebts.map((edge, index) => {
                const involvesUser =
                  edge.fromUserId === user?.id || edge.toUserId === user?.id;
                return (
                  <div
                    key={`${edge.groupId}-${edge.fromUserId}-${edge.toUserId}-${index}`}
                    className="bs-row flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-white">
                          {edge.fromUserId === user?.id ? `${edge.fromUserName} (You)` : edge.fromUserName}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[#717787]" aria-hidden="true" />
                        <span className="font-semibold text-white">
                          {edge.toUserId === user?.id ? `${edge.toUserName} (You)` : edge.toUserName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
                        <span>{edge.groupName}</span>
                        {involvesUser && (
                          <span className="rounded bg-[#E0243C]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#FDA4AF]">
                            Involves you
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={clsx(
                          'font-mono-num text-sm font-semibold',
                          edge.toUserId === user?.id
                            ? 'text-[#22C55E]'
                            : edge.fromUserId === user?.id
                              ? 'text-[#F87171]'
                              : 'text-white',
                        )}
                      >
                        {formatCurrency(edge.amountMinor, edge.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSettlePreset({
                            groupId: edge.groupId ?? groups[0]?.id ?? '',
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
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Settlement History */}
        <section className="bs-card p-5 space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-[#22C55E]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-white">Settlement History</h2>
          </div>

          {settlements.length === 0 ? (
            <EmptyState
              title="No settlements recorded yet"
              description="Click Settle Up on any pending balance to record a payment."
            />
          ) : (
            <div className="space-y-2.5">
              {settlements.map((s) => (
                <div
                  key={s.id}
                  className="bs-row flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white">
                      {s.fromUserName} paid {s.toUserName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#9CA3AF]">
                      {s.groupName} · {formatShortDate(s.settledAt)} ·{' '}
                      {s.method.replace('_', ' ')}
                    </p>
                    {s.note && <p className="mt-1 text-xs text-[#717787]">{s.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono-num text-sm font-semibold text-[#22C55E]">
                      {formatCurrency(s.amountMinor, s.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('Void this settlement? Balances will recalculate.')) {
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
        </section>
      </div>

      <RecordSettlementModal
        open={settleOpen}
        onClose={() => setSettleOpen(false)}
        groups={groups}
        preset={settlePreset}
      />
    </div>
  );
}
