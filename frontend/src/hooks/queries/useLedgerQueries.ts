import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { expenseService } from '@/api/services/expenseService';
import { groupService } from '@/api/services/groupService';
import { ledgerService } from '@/api/services/ledgerService';
import type {
  AddMemberPayload,
  CreateGroupPayload,
  CreateSettlementPayload,
  UpsertExpensePayload,
} from '@/types/domain';

export const queryKeys = {
  dashboard: ['dashboard'] as const,
  groups: ['groups'] as const,
  groupDetail: (groupId: string) => ['groups', groupId] as const,
  groupBalances: (groupId: string) => ['groups', groupId, 'balances'] as const,
  expenses: (groupId?: string) => ['expenses', groupId ?? 'all'] as const,
  expenseDetail: (expenseId: string) => ['expense', expenseId] as const,
  settlements: (groupId?: string) => ['settlements', groupId ?? 'all'] as const,
};

function useInvalidateLedger() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
    void queryClient.invalidateQueries({ queryKey: queryKeys.groups });
    void queryClient.invalidateQueries({ queryKey: ['expenses'] });
    void queryClient.invalidateQueries({ queryKey: ['settlements'] });
  };
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => ledgerService.dashboardSummary(),
  });
}

export function useGroups() {
  return useQuery({
    queryKey: queryKeys.groups,
    queryFn: () => groupService.list(),
  });
}

export function useGroupDetail(groupId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.groupDetail(groupId ?? ''),
    queryFn: () => groupService.detail(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useGroupBalances(groupId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.groupBalances(groupId ?? ''),
    queryFn: () => groupService.balances(groupId!),
    enabled: Boolean(groupId),
  });
}

export function useExpenses(groupId?: string) {
  return useQuery({
    queryKey: queryKeys.expenses(groupId),
    queryFn: () => expenseService.list(groupId),
  });
}

export function useExpenseDetail(expenseId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.expenseDetail(expenseId ?? ''),
    queryFn: () => expenseService.detail(expenseId!),
    enabled: Boolean(expenseId),
  });
}

export function useSettlements(groupId?: string) {
  return useQuery({
    queryKey: queryKeys.settlements(groupId),
    queryFn: () => ledgerService.listSettlements(groupId),
  });
}

export function useCreateGroup() {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (payload: CreateGroupPayload) => groupService.create(payload),
    onSuccess: invalidate,
  });
}

export function useAddMember(groupId: string) {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (payload: AddMemberPayload) => groupService.addMember(groupId, payload),
    onSuccess: invalidate,
  });
}

export function useRemoveMember(groupId: string) {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (memberUserId: string) => groupService.removeMember(groupId, memberUserId),
    onSuccess: invalidate,
  });
}

export function useCreateExpense() {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (payload: UpsertExpensePayload) => expenseService.create(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateExpense(expenseId: string) {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (payload: UpsertExpensePayload) => expenseService.update(expenseId, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteExpense() {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (expenseId: string) => expenseService.remove(expenseId),
    onSuccess: invalidate,
  });
}

export function useCreateSettlement() {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (payload: CreateSettlementPayload) => ledgerService.createSettlement(payload),
    onSuccess: invalidate,
  });
}

export function useDeleteSettlement() {
  const invalidate = useInvalidateLedger();
  return useMutation({
    mutationFn: (settlementId: string) => ledgerService.deleteSettlement(settlementId),
    onSuccess: invalidate,
  });
}
