import { apiClient, getStoredToken, isMockApiEnabled } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { mockApi } from '@/api/mock/mockApi';
import type {
  AddMemberPayload,
  CreateGroupPayload,
  Group,
  GroupBalanceReport,
} from '@/types/domain';

export const groupService = {
  async list(): Promise<Group[]> {
    if (isMockApiEnabled()) {
      return mockApi.getGroups(getStoredToken());
    }
    const { data } = await apiClient.get<Group[]>(API_ENDPOINTS.groups.list);
    return data;
  },

  async detail(groupId: string): Promise<Group> {
    if (isMockApiEnabled()) {
      return mockApi.getGroupDetail(getStoredToken(), groupId);
    }
    const { data } = await apiClient.get<Group>(API_ENDPOINTS.groups.detail(groupId));
    return data;
  },

  async create(payload: CreateGroupPayload): Promise<Group> {
    if (isMockApiEnabled()) {
      return mockApi.createGroup(getStoredToken(), payload);
    }
    const { data } = await apiClient.post<Group>(API_ENDPOINTS.groups.create, payload);
    return data;
  },

  async addMember(groupId: string, payload: AddMemberPayload): Promise<Group> {
    if (isMockApiEnabled()) {
      return mockApi.addMember(getStoredToken(), groupId, payload);
    }
    const { data } = await apiClient.post<Group>(API_ENDPOINTS.groups.addMember(groupId), payload);
    return data;
  },

  async removeMember(groupId: string, userId: string): Promise<Group> {
    if (isMockApiEnabled()) {
      return mockApi.removeMember(getStoredToken(), groupId, userId);
    }
    const { data } = await apiClient.delete<Group>(
      API_ENDPOINTS.groups.removeMember(groupId, userId),
    );
    return data;
  },

  async balances(groupId: string): Promise<GroupBalanceReport> {
    if (isMockApiEnabled()) {
      return mockApi.getGroupBalances(getStoredToken(), groupId);
    }
    const { data } = await apiClient.get<GroupBalanceReport>(
      API_ENDPOINTS.groups.balances(groupId),
    );
    return data;
  },
};
