import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ErrorAlert, Modal } from '@/components/ui/Feedback';
import { useCreateGroup } from '@/hooks/queries/useLedgerQueries';
import { CURRENCY_OPTIONS } from '@/lib/currency';
import type { ApiError, CurrencyCode, Group, GroupCategory } from '@/types/domain';

interface CreateGroupModalProps {
  open: boolean;
  onClose: () => void;
  defaultCurrency?: CurrencyCode;
  onCreated?: (group: Group) => void;
}

export function CreateGroupModal({
  open,
  onClose,
  defaultCurrency = 'PKR',
  onCreated,
}: CreateGroupModalProps) {
  const createGroup = useCreateGroup();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GroupCategory>('FRIENDS');
  const [coverVariant, setCoverVariant] = useState<Group['coverVariant']>('lahore');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [members, setMembers] = useState<Array<{ name: string; email: string }>>([
    { name: '', email: '' },
  ]);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setDescription('');
    setCategory('FRIENDS');
    setCoverVariant('lahore');
    setCurrency(defaultCurrency);
    setMembers([{ name: '', email: '' }]);
    setError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Enter a group name (at least 2 characters).');
      return;
    }

    const validMembers = members.filter((m) => m.name.trim() && m.email.trim());

    try {
      const created = await createGroup.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        category,
        coverVariant,
        currency,
        initialMembers: validMembers,
      });
      reset();
      onClose();
      onCreated?.(created);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Failed to create group.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create a new group"
      subtitle="Set up a shared ledger for friends, roommates, or trips."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorAlert message={error} />

        <div className="space-y-1.5">
          <label htmlFor="cg-name" className="block text-xs font-medium text-[#D1D5DB]">
            Group name
          </label>
          <input
            id="cg-name"
            type="text"
            placeholder="e.g. Northern Areas Trip"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="cg-desc" className="block text-xs font-medium text-[#D1D5DB]">
            Description (optional)
          </label>
          <input
            id="cg-desc"
            type="text"
            placeholder="Weekend meals, fuel, and stay"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="cg-cat" className="block text-xs font-medium text-[#D1D5DB]">
              Category
            </label>
            <select
              id="cg-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as GroupCategory)}
              className="bs-input h-10 w-full px-3 text-sm"
            >
              <option value="FRIENDS" className="bg-[#15161B]">Friends</option>
              <option value="TRIP" className="bg-[#15161B]">Trip</option>
              <option value="HOME" className="bg-[#15161B]">Home / Flat</option>
              <option value="DINNER" className="bg-[#15161B]">Dinner</option>
              <option value="OFFICE" className="bg-[#15161B]">Office</option>
              <option value="OTHER" className="bg-[#15161B]">Other</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cg-curr" className="block text-xs font-medium text-[#D1D5DB]">
              Currency
            </label>
            <select
              id="cg-curr"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bs-input h-10 w-full px-3 text-sm"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value} className="bg-[#15161B]">
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cg-cover" className="block text-xs font-medium text-[#D1D5DB]">
              Cover art
            </label>
            <select
              id="cg-cover"
              value={coverVariant}
              onChange={(e) => setCoverVariant(e.target.value as Group['coverVariant'])}
              className="bs-input h-10 w-full px-3 text-sm"
            >
              <option value="lahore" className="bg-[#15161B]">Lahore Dusk</option>
              <option value="mountains" className="bg-[#15161B]">Mountain Peaks</option>
              <option value="apartment" className="bg-[#15161B]">City Flat</option>
              <option value="night" className="bg-[#15161B]">Crimson Night</option>
            </select>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#D1D5DB]">Invite members (optional)</span>
            <button
              type="button"
              onClick={() => setMembers((prev) => [...prev, { name: '', email: '' }])}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#FB7185] hover:text-[#FDA4AF]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add row
            </button>
          </div>

          <div className="space-y-2">
            {members.map((member, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Name"
                  value={member.name}
                  onChange={(e) =>
                    setMembers((prev) =>
                      prev.map((row, idx) =>
                        idx === index ? { ...row, name: e.target.value } : row,
                      ),
                    )
                  }
                  className="bs-input h-9 w-1/3 px-3 text-xs"
                />
                <input
                  type="email"
                  placeholder="friend@example.com"
                  value={member.email}
                  onChange={(e) =>
                    setMembers((prev) =>
                      prev.map((row, idx) =>
                        idx === index ? { ...row, email: e.target.value } : row,
                      ),
                    )
                  }
                  className="bs-input h-9 flex-1 px-3 text-xs"
                />
                {members.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove member row"
                    onClick={() => setMembers((prev) => prev.filter((_, idx) => idx !== index))}
                    className="rounded-lg p-2 text-[#9CA3AF] hover:bg-[#22252E] hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClose}
            className="h-10 rounded-xl border border-[#2B2E3A] bg-[#1B1D24] px-4 text-sm font-medium text-[#D1D5DB] hover:bg-[#232630]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createGroup.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-5 text-sm font-semibold text-white hover:bg-[#C81E34] disabled:opacity-60"
          >
            {createGroup.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Group
          </button>
        </div>
      </form>
    </Modal>
  );
}
