import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createRouter, createMemoryHistory } from 'vue-router';
import { routes } from '@/router';
import { clearAuthSession, getCachedUser, getStoredToken, setAuthSession } from '@/api/auth';

vi.mock('@/api/axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

function createTestRouter() {
  const testRouter = createRouter({
    history: createMemoryHistory(),
    routes,
  });

  testRouter.beforeEach((to) => {
    const token = getStoredToken();
    if (to.meta.requiresAuth && !token) {
      return { name: 'Login' };
    }
    if (to.name === 'Login' && token) {
      return { name: 'AllCertificates' };
    }
    if (to.meta.requiresAdmin) {
      const user = getCachedUser();
      if (user?.role !== 'ADMIN') {
        return { name: 'AllCertificates' };
      }
    }
  });

  testRouter.afterEach((to) => {
    if (to.meta?.title) {
      document.title = to.meta.title;
    }
  });

  return testRouter;
}

describe('Router guards and redirects', () => {
  beforeEach(() => {
    clearAuthSession();
    document.title = '';
  });

  it('redirects unauthenticated user from protected route to Login', async () => {
    const router = createTestRouter();
    await router.push('/upload');
    await router.isReady();

    expect(router.currentRoute.value.name).toBe('Login');
    expect(document.title).toContain('Вход');
  });

  it('redirects authenticated user from Login to AllCertificates', async () => {
    setAuthSession({ token: 'valid-token', username: 'user', role: 'USER' });
    const router = createTestRouter();
    await router.push('/');
    await router.isReady();

    expect(router.currentRoute.value.name).toBe('AllCertificates');
    expect(document.title).toContain('Галерея грамот');
  });

  it('redirects non-admin user from AdminPanel to AllCertificates', async () => {
    setAuthSession({ token: 'valid-token', username: 'user', role: 'USER' });
    const router = createTestRouter();
    await router.push('/admin');
    await router.isReady();

    expect(router.currentRoute.value.name).toBe('AllCertificates');
  });

  it('allows ADMIN user to visit AdminPanel', async () => {
    setAuthSession({ token: 'valid-token', username: 'admin', role: 'ADMIN' });
    const router = createTestRouter();
    await router.push('/admin');
    await router.isReady();

    expect(router.currentRoute.value.name).toBe('AdminPanel');
    expect(document.title).toContain('Панель администратора');
  });

  it('redirects unknown paths to Login when unauthenticated and to AllCertificates when authenticated', async () => {
    const router = createTestRouter();
    await router.push('/non-existent-page');
    await router.isReady();
    expect(router.currentRoute.value.name).toBe('Login');

    setAuthSession({ token: 'valid-token', username: 'user', role: 'USER' });
    await router.push('/another-unknown-page');
    expect(router.currentRoute.value.name).toBe('AllCertificates');
  });

  it('allows authenticated user to visit CertificateInfo and sets title', async () => {
    setAuthSession({ token: 'valid-token', username: 'user', role: 'USER' });
    const router = createTestRouter();
    await router.push('/cossak/42');
    await router.isReady();

    expect(router.currentRoute.value.name).toBe('CertificateInfo');
    expect(router.currentRoute.value.params.imageId).toBe('42');
    expect(document.title).toContain('Грамота');
  });
});
