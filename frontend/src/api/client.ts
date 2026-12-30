import axios, { AxiosError } from 'axios';
import type { ApiError } from '@/types/domain';

export const AUTH_TOKEN_KEY = 'billsplit_auth_token';
export const UNAUTHORIZED_EVENT = 'billsplit:unauthorized';

export function isMockApiEnabled(): boolean {
  const flag = import.meta.env.VITE_USE_MOCK_API;
  if (flag === undefined || flag === '') return true;
  return String(flag).toLowerCase() === 'true';
}

export function getApiBaseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; fieldErrors?: Record<string, string> }>) => {
    const status = error.response?.status ?? 0;

    if (status === 401) {
      setStoredToken(null);
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    const normalized: ApiError = {
      status,
      message:
        error.response?.data?.message ||
        (status === 0
          ? 'Unable to reach the backend server. Check VITE_API_BASE_URL or enable mock mode.'
          : error.message || 'Request failed.'),
      fieldErrors: error.response?.data?.fieldErrors,
    };

    return Promise.reject(normalized);
  },
);
