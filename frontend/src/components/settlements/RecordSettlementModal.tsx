import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { ErrorAlert, Modal } from '@/components/ui/Feedback';
import { useCreateSettlement } from '@/hooks/queries/useLedgerQueries';
import { fromMinorUnits, getCurrencySymbol, toMinorUnits } from '@/lib/currency';
import type { ApiError, Group, SettlementMethod } from '@/types/domain';

export interface SettlementPreset {
  groupId: string;
  fromUserId?: string;
  toUserId?: string;
  amountMinor?: number;
}

interface RecordSettlementModalProps {
  open: boolean;
  onClose: () => void;
  groups: Group[];
  preset?: SettlementPreset | null;
}

const METHODS: Array<{ value: SettlementMethod; label: string }> = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'MOBILE_WALLET', label: 'JazzCash / EasyPaisa' },
  { value: 'CARD', label: 'Card' },
  { value: 'OTHER', label: 'Other' },
];

export function RecordSettlementModal({
  open,
  onClose,
  groups,
  preset,
}: RecordSettlementModalProps) {
  const createSettlement = useCreateSettlement();
  const [groupId, setGroupId] = useState(preset?.groupId ?? groups[0]?.id ?? '');
  const activeGroup = useMemo(
    () => groups.find((g) => g.id === groupId) ?? groups[0],
    [groups, groupId],
  );

  const [fromUserId, setFromUserId] = useState('');
  const [toUserId, setToUserId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState<SettlementMethod>('MOBILE_WALLET');
  const [settledAt, setSettledAt] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const targetGroupId = preset?.groupId ?? groups[0]?.id ?? '';
    setGroupId(targetGroupId);
    const g = groups.find((item) => item.id === targetGroupId) ?? groups[0];
    if (g) {
      setFromUserId(preset?.fromUserId ?? g.members[1]?.userId ?? g.members[0]?.userId ?? '');
      setToUserId(preset?.toUserId ?? g.members[0]?.userId ?? '');
    }
    setAmountInput(preset?.amountMinor ? String(fromMinorUnits(preset.amountMinor)) : '');
    setNote('');
    setError(null);
  }, [open, preset, groups]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!activeGroup) {
      setError('Select a group.');
      return;
    }
    if (!fromUserId || !toUserId || fromUserId === toUserId) {
      setError('Choose two different members for payer and receiver.');
      return;
    }
    const amountMinor = toMinorUnits(amountInput);
    if (amountMinor <= 0) {
      setError('Enter a settlement amount greater than 0.');
      return;
    }

    try {
      await createSettlement.mutateAsync({
        groupId: activeGroup.id,
        fromUserId,
        toUserId,
        amountMinor,
        method,
        note: note.trim() || undefined,
        settledAt,
      });
      onClose();
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to record settlement.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Settle Up"
      subtitle="Record a cash, bank, or wallet transfer to update group balances."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorAlert message={error} />

        <div className="space-y-1.5">
          <label htmlFor="st-group" className="block text-xs font-medium text-[#D1D5DB]">
            Group
          </label>
          <select
            id="st-group"
            value={activeGroup?.id ?? ''}
            onChange={(e) => {
              const next = groups.find((g) => g.id === e.target.value);
              setGroupId(e.target.value);
              if (next) {
                setFromUserId(next.members[1]?.userId ?? next.members[0]?.userId ?? '');
                setToUserId(next.members[0]?.userId ?? '');
              }
            }}
            className="bs-input h-10 w-full px-3 text-sm"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id} className="bg-[#15161B]">
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="st-from" className="block text-xs font-medium text-[#D1D5DB]">
              Payer (From)
            </label>
            <select
              id="st-from"
              value={fromUserId}
              onChange={(e) => setFromUserId(e.target.value)}
              className="bs-input h-10 w-full px-3 text-sm"
            >
              {(activeGroup?.members ?? []).map((m) => (
                <option key={m.userId} value={m.userId} className="bg-[#15161B]">
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="st-to" className="block text-xs font-medium text-[#D1D5DB]">
              Receiver (To)
            </label>
            <select
              id="st-to"
              value={toUserId}
              onChange={(e) => setToUserId(e.target.value)}
              className="bs-input h-10 w-full px-3 text-sm"
            >
              {(activeGroup?.members ?? []).map((m) => (
                <option key={m.userId} value={m.userId} className="bg-[#15161B]">
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="st-amount" className="block text-xs font-medium text-[#D1D5DB]">
              Amount ({getCurrencySymbol(activeGroup?.currency ?? 'PKR')})
            </label>
            <input
              id="st-amount"
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="bs-input h-10 w-full px-3.5 text-sm font-mono-num"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="st-date" className="block text-xs font-medium text-[#D1D5DB]">
              Date
            </label>
            <input
              id="st-date"
              type="date"
              value={settledAt}
              onChange={(e) => setSettledAt(e.target.value)}
              className="bs-input h-10 w-full px-3 text-sm font-mono-num"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="st-method" className="block text-xs font-medium text-[#D1D5DB]">
            Payment Method
          </label>
          <select
            id="st-method"
            value={method}
            onChange={(e) => setMethod(e.target.value as SettlementMethod)}
            className="bs-input h-10 w-full px-3 text-sm"
          >
            {METHODS.map((m) => (
              <option key={m.value} value={m.value} className="bg-[#15161B]">
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="st-note" className="block text-xs font-medium text-[#D1D5DB]">
            Note (optional)
          </label>
          <input
            id="st-note"
            type="text"
            placeholder="e.g. JazzCash transfer ref #4091"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[#2B2E3A] bg-[#1B1D24] px-4 text-sm font-medium text-[#D1D5DB] hover:bg-[#232630]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createSettlement.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-5 text-sm font-semibold text-white hover:bg-[#C81E34] disabled:opacity-60"
          >
            {createSettlement.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            )}
            Record Settlement
          </button>
        </div>
      </form>
    </Modal>
  );
}
