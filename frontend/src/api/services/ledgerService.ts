import { apiClient, getStoredToken, isMockApiEnabled } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { mockApi } from '@/api/mock/mockApi';
import type { CreateSettlementPayload, DashboardSummary, Settlement } from '@/types/domain';

export const ledgerService = {
  async dashboardSummary(): Promise<DashboardSummary> {
    if (isMockApiEnabled()) {
      return mockApi.getDashboardSummary(getStoredToken());
    }
    const { data } = await apiClient.get<DashboardSummary>(API_ENDPOINTS.balances.summary);
    return data;
  },

  async listSettlements(groupId?: string): Promise<Settlement[]> {
    if (isMockApiEnabled()) {
      return mockApi.getSettlements(getStoredToken(), groupId);
    }
    const { data } = await apiClient.get<Settlement[]>(API_ENDPOINTS.settlements.list, {
      params: groupId ? { groupId } : undefined,
    });
    return data;
  },

  async createSettlement(payload: CreateSettlementPayload): Promise<Settlement> {
    if (isMockApiEnabled()) {
      return mockApi.createSettlement(getStoredToken(), payload);
    }
    const { data } = await apiClient.post<Settlement>(API_ENDPOINTS.settlements.create, payload);
    return data;
  },

  async deleteSettlement(settlementId: string): Promise<void> {
    if (isMockApiEnabled()) {
      return mockApi.deleteSettlement(getStoredToken(), settlementId);
    }
    await apiClient.delete(API_ENDPOINTS.settlements.delete(settlementId));
  },
};
