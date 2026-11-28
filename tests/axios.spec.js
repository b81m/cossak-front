import { describe, it, expect, vi, beforeEach } from 'vitest';
import apiClient, { setUnauthorizedHandler } from '@/api/axios';

describe('apiClient (axios)', () => {
  beforeEach(() => {
    localStorage.clear();
    setUnauthorizedHandler(null);
  });

  it('attaches Authorization header when user-token exists', () => {
    localStorage.setItem('user-token', 'secret-jwt');
    const requestHandler = apiClient.interceptors.request.handlers[0].fulfilled;

    const config = requestHandler({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer secret-jwt');
  });

  it('does not attach Authorization header on /login or /register even if token exists', () => {
    localStorage.setItem('user-token', 'stale-jwt');
    const requestHandler = apiClient.interceptors.request.handlers[0].fulfilled;

    expect(requestHandler({ url: '/login', headers: {} }).headers.Authorization).toBeUndefined();
    expect(requestHandler({ url: '/register', headers: {} }).headers.Authorization).toBeUndefined();
  });

  it('does not attach Authorization header when user-token is absent', () => {
    const requestHandler = apiClient.interceptors.request.handlers[0].fulfilled;

    const config = requestHandler({ headers: {} });
    expect(config.headers.Authorization).toBeUndefined();
  });

  it('clears token and calls unauthorized handler on 401 for protected endpoints', async () => {
    localStorage.setItem('user-token', 'expired-token');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const responseErrorHandler = apiClient.interceptors.response.handlers[0].rejected;
    const error = {
      response: { status: 401 },
      config: { url: '/cossak/history' },
    };

    await expect(responseErrorHandler(error)).rejects.toBe(error);
    expect(localStorage.getItem('user-token')).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not trigger unauthorized handler on 401 from /login', async () => {
    localStorage.setItem('user-token', 'some-token');
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const responseErrorHandler = apiClient.interceptors.response.handlers[0].rejected;
    const error = {
      response: { status: 401 },
      config: { url: '/login' },
    };

    await expect(responseErrorHandler(error)).rejects.toBe(error);
    expect(localStorage.getItem('user-token')).toBe('some-token');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
