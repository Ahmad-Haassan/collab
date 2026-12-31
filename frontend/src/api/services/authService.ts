import { apiClient, getStoredToken, isMockApiEnabled } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { mockApi } from '@/api/mock/mockApi';
import type {
  AuthResponse,
  CurrencyCode,
  LoginPayload,
  RegisterPayload,
  User,
} from '@/types/domain';

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    if (isMockApiEnabled()) {
      return mockApi.login(payload);
    }
    const { data } = await apiClient.post<AuthResponse>(API_ENDPOINTS.auth.login, payload);
    return data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    if (isMockApiEnabled()) {
      return mockApi.register(payload);
    }
    const { data } = await apiClient.post<AuthResponse>(API_ENDPOINTS.auth.register, payload);
    return data;
  },

  async getMe(): Promise<User> {
    if (isMockApiEnabled()) {
      return mockApi.getMe(getStoredToken());
    }
    const { data } = await apiClient.get<User>(API_ENDPOINTS.auth.me);
    return data;
  },

  async updateCurrency(currency: CurrencyCode): Promise<User> {
    if (isMockApiEnabled()) {
      return mockApi.updateUserCurrency(getStoredToken(), currency);
    }
    const { data } = await apiClient.patch<User>(API_ENDPOINTS.auth.me, {
      defaultCurrency: currency,
    });
    return data;
  },

  async logout(): Promise<void> {
    if (isMockApiEnabled()) return;
    try {
      await apiClient.post(API_ENDPOINTS.auth.logout);
    } catch {
      // Ignore network errors during logout cleanup
    }
  },
};
