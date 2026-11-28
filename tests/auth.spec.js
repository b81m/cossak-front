import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from '@/api/axios';
import {
  clearAuthSession,
  clearUserCache,
  fetchCurrentUser,
  getCachedUser,
  getStoredToken,
  setAuthSession,
} from '@/api/auth';

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
  },
}));

describe('auth.js', () => {
  beforeEach(() => {
    clearAuthSession();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('stores and reads token and profile', () => {
    const user = setAuthSession({
      token: 'jwt-1',
      id: 10,
      username: 'ataman',
      email: 'ataman@example.com',
      role: 'ADMIN',
      institution: 'Казачий музей',
    });

    expect(getStoredToken()).toBe('jwt-1');
    expect(user.role).toBe('ADMIN');
    expect(getCachedUser()).toEqual(user);

    clearUserCache();
    expect(getCachedUser()).toBeNull();
    expect(getStoredToken()).toBe('jwt-1');

    clearAuthSession();
    expect(getStoredToken()).toBeNull();
  });

  it('fetches /me and caches result', async () => {
    api.get.mockResolvedValueOnce({
      data: { id: 5, username: 'staff-1', email: 's@example.com', role: 'USER', institution: 'Архив' },
    });

    const first = await fetchCurrentUser();
    expect(first.username).toBe('staff-1');
    expect(api.get).toHaveBeenCalledTimes(1);

    const second = await fetchCurrentUser();
    expect(second.username).toBe('staff-1');
    expect(api.get).toHaveBeenCalledTimes(1);
  });
});
