import { apiClient, getStoredToken, isMockApiEnabled } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { mockApi } from '@/api/mock/mockApi';
import type { Expense, UpsertExpensePayload } from '@/types/domain';

export const expenseService = {
  async list(groupId?: string): Promise<Expense[]> {
    if (isMockApiEnabled()) {
      return mockApi.getExpenses(getStoredToken(), groupId);
    }
    const url = groupId ? API_ENDPOINTS.groups.expenses(groupId) : API_ENDPOINTS.expenses.list;
    const { data } = await apiClient.get<Expense[]>(url);
    return data;
  },

  async detail(expenseId: string): Promise<Expense> {
    if (isMockApiEnabled()) {
      return mockApi.getExpenseById(getStoredToken(), expenseId);
    }
    const { data } = await apiClient.get<Expense>(API_ENDPOINTS.expenses.detail(expenseId));
    return data;
  },

  async create(payload: UpsertExpensePayload): Promise<Expense> {
    if (isMockApiEnabled()) {
      return mockApi.createExpense(getStoredToken(), payload);
    }
    const { data } = await apiClient.post<Expense>(
      API_ENDPOINTS.groups.expenses(payload.groupId),
      payload,
    );
    return data;
  },

  async update(expenseId: string, payload: UpsertExpensePayload): Promise<Expense> {
    if (isMockApiEnabled()) {
      return mockApi.updateExpense(getStoredToken(), expenseId, payload);
    }
    const { data } = await apiClient.put<Expense>(
      API_ENDPOINTS.expenses.update(expenseId),
      payload,
    );
    return data;
  },

  async remove(expenseId: string): Promise<void> {
    if (isMockApiEnabled()) {
      return mockApi.deleteExpense(getStoredToken(), expenseId);
    }
    await apiClient.delete(API_ENDPOINTS.expenses.delete(expenseId));
  },
};
