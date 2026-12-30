export const API_ENDPOINTS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    logout: '/auth/logout',
  },
  groups: {
    list: '/groups',
    create: '/groups',
    detail: (groupId: string) => `/groups/${groupId}`,
    addMember: (groupId: string) => `/groups/${groupId}/members`,
    removeMember: (groupId: string, userId: string) => `/groups/${groupId}/members/${userId}`,
    balances: (groupId: string) => `/groups/${groupId}/balances`,
    expenses: (groupId: string) => `/groups/${groupId}/expenses`,
  },
  expenses: {
    list: '/expenses',
    detail: (expenseId: string) => `/expenses/${expenseId}`,
    update: (expenseId: string) => `/expenses/${expenseId}`,
    delete: (expenseId: string) => `/expenses/${expenseId}`,
  },
  balances: {
    summary: '/balances/summary',
  },
  settlements: {
    list: '/settlements',
    create: '/settlements',
    delete: (settlementId: string) => `/settlements/${settlementId}`,
  },
} as const;
