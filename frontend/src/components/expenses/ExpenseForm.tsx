import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Calculator, Check, Loader2, PieChart, Plus, Users } from 'lucide-react';
import { ErrorAlert } from '@/components/ui/Feedback';
import { Avatar } from '@/components/ui/BrandMark';
import { formatCurrency, fromMinorUnits, getCurrencySymbol, toMinorUnits } from '@/lib/currency';
import {
  calculateEqualSplits,
  calculatePercentageSplits,
  validateExactSplits,
} from '@/lib/splitMath';
import type {
  ApiError,
  Expense,
  ExpenseCategory,
  Group,
  SplitType,
  UpsertExpensePayload,
} from '@/types/domain';

const CATEGORIES: Array<{ value: ExpenseCategory; label: string }> = [
  { value: 'FOOD', label: 'Food & Dining' },
  { value: 'FUEL', label: 'Fuel' },
  { value: 'GROCERIES', label: 'Groceries' },
  { value: 'STAY', label: 'Stay & Hotel' },
  { value: 'TRANSPORT', label: 'Transport' },
  { value: 'UTILITIES', label: 'Utilities' },
  { value: 'OTHER', label: 'Other' },
];

interface ExpenseFormProps {
  groups: Group[];
  fixedGroupId?: string;
  defaultPayerId?: string;
  initialExpense?: Expense;
  compact?: boolean;
  isSubmitting?: boolean;
  submitLabel?: string;
  onSubmit: (payload: UpsertExpensePayload) => Promise<void>;
  onCancel?: () => void;
}

export function ExpenseForm({
  groups,
  fixedGroupId,
  defaultPayerId,
  initialExpense,
  compact = false,
  isSubmitting = false,
  submitLabel,
  onSubmit,
  onCancel,
}: ExpenseFormProps) {
  const initialGroupId = fixedGroupId ?? initialExpense?.groupId ?? groups[0]?.id ?? '';
  const [groupId, setGroupId] = useState(initialGroupId);
  const activeGroup = useMemo(
    () => groups.find((g) => g.id === groupId) ?? groups[0],
    [groups, groupId],
  );

  const [description, setDescription] = useState(initialExpense?.description ?? '');
  const [amountInput, setAmountInput] = useState(
    initialExpense ? String(fromMinorUnits(initialExpense.amountMinor)) : '',
  );
  const [category, setCategory] = useState<ExpenseCategory>(initialExpense?.category ?? 'FOOD');
  const [expenseDate, setExpenseDate] = useState(
    initialExpense?.expenseDate ?? new Date().toISOString().slice(0, 10),
  );
  const [paidByUserId, setPaidByUserId] = useState(
    initialExpense?.paidByUserId ?? defaultPayerId ?? activeGroup?.members[0]?.userId ?? '',
  );
  const [splitType, setSplitType] = useState<SplitType>(initialExpense?.splitType ?? 'EQUAL');

  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (initialExpense) {
      return initialExpense.splits.map((s) => s.userId);
    }
    return activeGroup?.members.map((m) => m.userId) ?? [];
  });

  const [exactInputs, setExactInputs] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (initialExpense) {
      for (const s of initialExpense.splits) {
        map[s.userId] = String(fromMinorUnits(s.amountMinor));
      }
    }
    return map;
  });

  const [percentInputs, setPercentInputs] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    if (initialExpense && initialExpense.splitType === 'PERCENTAGE') {
      for (const s of initialExpense.splits) {
        map[s.userId] = s.percentage !== undefined ? String(s.percentage) : '';
      }
    }
    return map;
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  // Sync when fixedGroupId or group changes
  useEffect(() => {
    if (fixedGroupId && fixedGroupId !== groupId) {
      setGroupId(fixedGroupId);
    }
  }, [fixedGroupId, groupId]);

  useEffect(() => {
    if (!activeGroup) return;
    const memberIds = activeGroup.members.map((m) => m.userId);
    if (!memberIds.includes(paidByUserId)) {
      setPaidByUserId(
        defaultPayerId && memberIds.includes(defaultPayerId) ? defaultPayerId : memberIds[0] ?? '',
      );
    }
    if (!initialExpense) {
      setSelectedIds(memberIds);
      const equalPct = memberIds.length > 0 ? (100 / memberIds.length).toFixed(2) : '0';
      const nextPcts: Record<string, string> = {};
      const nextExacts: Record<string, string> = {};
      memberIds.forEach((id, idx) => {
        // Ensure default percentages sum to 100.00
        if (idx === memberIds.length - 1 && memberIds.length > 0) {
          const prior = Number(equalPct) * (memberIds.length - 1);
          nextPcts[id] = (100 - prior).toFixed(2);
        } else {
          nextPcts[id] = equalPct;
        }
        nextExacts[id] = '';
      });
      setPercentInputs(nextPcts);
      setExactInputs(nextExacts);
    }
  }, [activeGroup?.id, activeGroup?.members.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const currency = activeGroup?.currency ?? 'PKR';
  const totalMinor = toMinorUnits(amountInput);

  const equalShares = useMemo(
    () => calculateEqualSplits(totalMinor, selectedIds),
    [totalMinor, selectedIds],
  );

  const exactMinorMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of activeGroup?.members ?? []) {
      map[m.userId] = toMinorUnits(exactInputs[m.userId] || '0');
    }
    return map;
  }, [activeGroup, exactInputs]);

  const exactCheck = useMemo(
    () => validateExactSplits(totalMinor, exactMinorMap),
    [totalMinor, exactMinorMap],
  );

  const percentageNumericMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of activeGroup?.members ?? []) {
      const val = Number(percentInputs[m.userId] || '0');
      map[m.userId] = Number.isFinite(val) ? val : 0;
    }
    return map;
  }, [activeGroup, percentInputs]);

  const percentCheck = useMemo(
    () => calculatePercentageSplits(totalMinor, percentageNumericMap),
    [totalMinor, percentageNumericMap],
  );

  const toggleParticipant = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessNote(null);

    if (!activeGroup) {
      setErrorMessage('Select a group before adding an expense.');
      return;
    }

    if (description.trim().length < 2) {
      setErrorMessage('Enter an expense title (at least 2 characters).');
      return;
    }

    if (totalMinor <= 0) {
      setErrorMessage('Enter an amount greater than 0.');
      return;
    }

    let splits: UpsertExpensePayload['splits'] = [];

    if (splitType === 'EQUAL') {
      if (selectedIds.length === 0) {
        setErrorMessage('Select at least one group member to split with.');
        return;
      }
      splits = selectedIds.map((userId) => ({
        userId,
        amountMinor: equalShares[userId] ?? 0,
      }));
    } else if (splitType === 'EXACT') {
      if (!exactCheck.valid) {
        setErrorMessage(
          `Exact split amounts must equal ${formatCurrency(totalMinor, currency)}. Remaining: ${formatCurrency(exactCheck.remainingMinor, currency)}.`,
        );
        return;
      }
      splits = Object.entries(exactMinorMap)
        .filter(([, amount]) => amount > 0)
        .map(([userId, amountMinor]) => ({ userId, amountMinor }));
    } else {
      if (!percentCheck.valid) {
        setErrorMessage(
          `Percentages must total 100%. Current total: ${percentCheck.totalPercent}%.`,
        );
        return;
      }
      splits = Object.entries(percentCheck.sharesMinor)
        .filter(([, amount]) => amount > 0)
        .map(([userId, amountMinor]) => ({
          userId,
          amountMinor,
          percentage: percentageNumericMap[userId],
        }));
    }

    try {
      await onSubmit({
        groupId: activeGroup.id,
        description: description.trim(),
        category,
        amountMinor: totalMinor,
        paidByUserId,
        splitType,
        expenseDate,
        splits,
      });

      if (!initialExpense) {
        setDescription('');
        setAmountInput('');
        setSuccessNote('Expense added and balances updated.');
        setTimeout(() => setSuccessNote(null), 3000);
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setErrorMessage(apiErr?.message || 'Could not save expense.');
    }
  };

  if (!activeGroup) {
    return (
      <p className="text-sm text-[#9CA3AF]">Create a group first before recording expenses.</p>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-4">
      <ErrorAlert message={errorMessage} />
      {successNote && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#22C55E]/35 bg-[#22C55E]/10 px-3.5 py-2.5 text-xs font-medium text-[#86EFAC]"
        >
          <Check className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
          {successNote}
        </div>
      )}

      {/* Group & Metadata Row (shown in full mode) */}
      {!compact && (
        <div className="grid gap-4 sm:grid-cols-3">
          {!fixedGroupId && (
            <div className="space-y-1.5">
              <label htmlFor="exp-group" className="block text-xs font-medium text-[#9CA3AF]">
                Group
              </label>
              <select
                id="exp-group"
                value={activeGroup.id}
                onChange={(e) => setGroupId(e.target.value)}
                className="bs-input h-10 w-full px-3 text-sm"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#15161B]">
                    {g.name} ({g.currency})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="exp-category" className="block text-xs font-medium text-[#9CA3AF]">
              Category
            </label>
            <select
              id="exp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="bs-input h-10 w-full px-3 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value} className="bg-[#15161B]">
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-date" className="block text-xs font-medium text-[#9CA3AF]">
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="bs-input h-10 w-full px-3 text-sm font-mono-num"
            />
          </div>
        </div>
      )}

      {/* Core 3-column row matching the reference UI */}
      <div className="grid gap-3.5 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="exp-title" className="block text-xs font-medium text-[#9CA3AF]">
            Title
          </label>
          <input
            id="exp-title"
            type="text"
            placeholder="e.g. Dinner"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="exp-amount" className="block text-xs font-medium text-[#9CA3AF]">
            Amount ({getCurrencySymbol(currency)})
          </label>
          <input
            id="exp-amount"
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm font-mono-num"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="exp-paid-by" className="block text-xs font-medium text-[#9CA3AF]">
            Paid By
          </label>
          <select
            id="exp-paid-by"
            value={paidByUserId}
            onChange={(e) => setPaidByUserId(e.target.value)}
            className="bs-input h-10 w-full px-3 text-sm"
          >
            {activeGroup.members.map((m) => (
              <option key={m.userId} value={m.userId} className="bg-[#15161B]">
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Split Type Pills + Primary Submit */}
      <div className="space-y-3">
        <span className="block text-xs font-medium text-[#9CA3AF]">Split Type</span>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Split type">
            {(
              [
                { value: 'EQUAL', label: 'Equal Split', Icon: Users },
                { value: 'PERCENTAGE', label: 'By Percentage', Icon: PieChart },
                { value: 'EXACT', label: 'Exact Amount', Icon: Calculator },
              ] as const
            ).map(({ value, label, Icon }) => {
              const active = splitType === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSplitType(value)}
                  className={clsx(
                    'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors',
                    active
                      ? 'border-[#E0243C] bg-[#E0243C] text-white'
                      : 'border-[#2B2E3A] bg-[#1B1D24] text-[#D1D5DB] hover:border-[#3D4152] hover:text-white',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="h-10 rounded-xl border border-[#2B2E3A] bg-[#1B1D24] px-4 text-xs font-medium text-[#D1D5DB] hover:bg-[#232630]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#E0243C] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C81E34] disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                !compact && <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              {submitLabel ?? (initialExpense ? 'Save Changes' : 'Add Expense')}
            </button>
          </div>
        </div>
      </div>

      {/* Live Split Detail Panel */}
      {splitType === 'EQUAL' && (
        <div className="rounded-xl border border-[#24262F] bg-[#111217] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9CA3AF]">
              Split between {selectedIds.length} of {activeGroup.members.length} members
            </span>
            {totalMinor > 0 && selectedIds.length > 0 && (
              <span className="font-mono-num text-[#E5E7EB]">
                ~{formatCurrency(Math.floor(totalMinor / selectedIds.length), currency)} / person
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {activeGroup.members.map((member) => {
              const checked = selectedIds.includes(member.userId);
              return (
                <button
                  key={member.userId}
                  type="button"
                  onClick={() => toggleParticipant(member.userId)}
                  aria-pressed={checked}
                  className={clsx(
                    'inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors',
                    checked
                      ? 'border-[#E0243C]/60 bg-[#E0243C]/12 text-white'
                      : 'border-[#24262F] bg-[#181A21] text-[#717787] hover:text-[#D1D5DB]',
                  )}
                >
                  <Avatar initials={member.initials} tone={member.avatarTone} size="xs" />
                  <span>{member.name}</span>
                  {checked && totalMinor > 0 && (
                    <span className="font-mono-num text-[11px] text-[#9CA3AF]">
                      {formatCurrency(equalShares[member.userId] ?? 0, currency)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {splitType === 'EXACT' && (
        <div className="rounded-xl border border-[#24262F] bg-[#111217] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#9CA3AF]">Enter exact share per member</span>
            <span
              className={clsx(
                'font-mono-num font-medium',
                exactCheck.valid
                  ? 'text-[#22C55E]'
                  : exactCheck.remainingMinor < 0
                    ? 'text-[#F87171]'
                    : 'text-[#FBBF24]',
              )}
            >
              Allocated {formatCurrency(exactCheck.allocatedMinor, currency)} /{' '}
              {formatCurrency(totalMinor, currency)} (Remaining{' '}
              {formatCurrency(exactCheck.remainingMinor, currency)})
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {activeGroup.members.map((member) => (
              <div
                key={member.userId}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#24262F] bg-[#181A21] px-3 py-2"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-[#E5E7EB]">
                  <Avatar initials={member.initials} tone={member.avatarTone} size="xs" />
                  {member.name}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  aria-label={`Exact amount for ${member.name}`}
                  placeholder="0"
                  value={exactInputs[member.userId] ?? ''}
                  onChange={(e) =>
                    setExactInputs((prev) => ({ ...prev, [member.userId]: e.target.value }))
                  }
                  className="bs-input h-8 w-28 px-2.5 text-right text-xs font-mono-num"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {splitType === 'PERCENTAGE' && (
        <div className="rounded-xl border border-[#24262F] bg-[#111217] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#9CA3AF]">Assign percentages totaling 100%</span>
            <span
              className={clsx(
                'font-mono-num font-medium',
                percentCheck.valid
                  ? 'text-[#22C55E]'
                  : percentCheck.remainingPercent < 0
                    ? 'text-[#F87171]'
                    : 'text-[#FBBF24]',
              )}
            >
              Total {percentCheck.totalPercent}% (Remaining {percentCheck.remainingPercent}%)
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {activeGroup.members.map((member) => (
              <div
                key={member.userId}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#24262F] bg-[#181A21] px-3 py-2"
              >
                <div className="min-w-0">
                  <span className="flex items-center gap-2 text-xs font-medium text-[#E5E7EB]">
                    <Avatar initials={member.initials} tone={member.avatarTone} size="xs" />
                    <span className="truncate">{member.name}</span>
                  </span>
                  {totalMinor > 0 && (
                    <span className="mt-0.5 block pl-8 font-mono-num text-[11px] text-[#9CA3AF]">
                      {formatCurrency(percentCheck.sharesMinor[member.userId] ?? 0, currency)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    aria-label={`Percentage for ${member.name}`}
                    placeholder="0"
                    value={percentInputs[member.userId] ?? ''}
                    onChange={(e) =>
                      setPercentInputs((prev) => ({ ...prev, [member.userId]: e.target.value }))
                    }
                    className="bs-input h-8 w-20 px-2 text-right text-xs font-mono-num"
                  />
                  <span className="text-xs text-[#9CA3AF]">%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
