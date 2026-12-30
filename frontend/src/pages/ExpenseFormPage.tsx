import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { ExpenseForm } from '@/components/expenses/ExpenseForm';
import { EmptyState, ErrorAlert, SkeletonRow } from '@/components/ui/Feedback';
import { useAuth } from '@/context/AuthContext';
import {
  useCreateExpense,
  useExpenseDetail,
  useGroups,
  useUpdateExpense,
} from '@/hooks/queries/useLedgerQueries';

export function ExpenseFormPage() {
  const { expenseId } = useParams<{ expenseId: string }>();
  const isEditing = Boolean(expenseId);
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: groups = [], isLoading: loadingGroups } = useGroups();
  const {
    data: existingExpense,
    isLoading: loadingExpense,
    error: expenseError,
  } = useExpenseDetail(expenseId);

  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense(expenseId ?? '');

  if (loadingGroups || (isEditing && loadingExpense)) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  if (isEditing && (expenseError || !existingExpense)) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <ErrorAlert message="Could not find the expense you tried to edit." />
        <Link to="/dashboard" className="text-sm text-[#FB7185] hover:text-white">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          title="Create a group first"
          description="Expenses belong to a group so BillSplit knows which members to split between."
          action={
            <Link
              to="/groups"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#E0243C] px-4 text-sm font-semibold text-white hover:bg-[#C81E34]"
            >
              <Plus className="h-4 w-4" />
              Go to My Groups
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        to={existingExpense ? `/groups/${existingExpense.groupId}` : '/dashboard'}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </Link>

      <div className="bs-card p-6 space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">
            {isEditing ? 'Edit Expense' : 'Add Expense'}
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Split equally, by exact rupee amounts, or by custom percentages.
          </p>
        </div>

        <ExpenseForm
          groups={groups}
          defaultPayerId={user?.id}
          initialExpense={existingExpense}
          isSubmitting={isEditing ? updateExpense.isPending : createExpense.isPending}
          onSubmit={async (payload) => {
            if (isEditing) {
              await updateExpense.mutateAsync(payload);
            } else {
              await createExpense.mutateAsync(payload);
            }
            navigate(`/groups/${payload.groupId}`);
          }}
          onCancel={() => navigate(-1)}
        />
      </div>
    </div>
  );
}
