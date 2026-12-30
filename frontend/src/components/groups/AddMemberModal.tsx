import { useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { ErrorAlert, Modal } from '@/components/ui/Feedback';
import { useAddMember } from '@/hooks/queries/useLedgerQueries';
import type { ApiError } from '@/types/domain';

interface AddMemberModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  groupName: string;
}

export function AddMemberModal({ open, onClose, groupId, groupName }: AddMemberModalProps) {
  const addMember = useAddMember(groupId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    setName('');
    setEmail('');
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Enter the member’s name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    try {
      await addMember.mutateAsync({ name: name.trim(), email: email.trim() });
      handleClose();
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not add member.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add Member"
      subtitle={`Invite a friend to ${groupName}.`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorAlert message={error} />

        <div className="space-y-1.5">
          <label htmlFor="am-name" className="block text-xs font-medium text-[#D1D5DB]">
            Name
          </label>
          <input
            id="am-name"
            type="text"
            placeholder="e.g. Saad"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="am-email" className="block text-xs font-medium text-[#D1D5DB]">
            Email
          </label>
          <input
            id="am-email"
            type="email"
            placeholder="saad@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bs-input h-10 w-full px-3.5 text-sm"
          />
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
            disabled={addMember.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-5 text-sm font-semibold text-white hover:bg-[#C81E34] disabled:opacity-60"
          >
            {addMember.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            )}
            Add Member
          </button>
        </div>
      </form>
    </Modal>
  );
}
