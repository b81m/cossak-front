import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import HeaderForPages, { clearUsernameCache } from '@/components/HeaderForPages.vue';
import api from '@/api/axios';

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('HeaderForPages.vue', () => {
  const push = vi.fn();

  const mountHeader = (props = {}) =>
    mount(HeaderForPages, {
      props,
      global: {
        mocks: {
          $route: { name: 'Upload', query: {} },
          $router: { push },
        },
        stubs: {
          'router-link': {
            props: ['to'],
            template: '<a :data-to="typeof to === \'string\' ? to : to?.name"><slot /></a>',
          },
        },
      },
    });

  beforeEach(() => {
    clearUsernameCache();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('fetches /me and caches user profile across mounts', async () => {
    api.get.mockResolvedValueOnce({
      data: { id: 1, username: 'cossak_user', email: 'cossak@example.com', role: 'USER', institution: 'Казачий музей' },
    });

    const first = mountHeader();
    await flushPromises();
    expect(first.text()).toContain('cossak_user');
    expect(first.text()).toContain('Казачий музей');
    expect(first.text()).not.toContain('Панель администратора');
    expect(api.get).toHaveBeenCalledWith('/me', expect.objectContaining({ signal: expect.any(Object) }));
    expect(api.get).toHaveBeenCalledTimes(1);

    const second = mountHeader();
    await flushPromises();
    expect(second.text()).toContain('cossak_user');
    expect(api.get).toHaveBeenCalledTimes(1);
  });

  it('shows AdminPanel link when user role is ADMIN', async () => {
    api.get.mockResolvedValueOnce({
      data: { id: 2, username: 'ataman', email: 'ataman@example.com', role: 'ADMIN', institution: 'Архив' },
    });

    const wrapper = mountHeader();
    await flushPromises();

    expect(wrapper.text()).toContain('Панель администратора');
  });

  it('logs out, clears token and cache, and redirects to /', async () => {
    localStorage.setItem('user-token', 'token-123');
    api.get.mockResolvedValueOnce({
      data: { id: 1, username: 'ivan', role: 'USER', institution: '' },
    });
    api.post.mockResolvedValueOnce({});

    const wrapper = mountHeader();
    await flushPromises();

    await wrapper.find('.logout-button').trigger('click');
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith('/logout');
    expect(localStorage.getItem('user-token')).toBeNull();
    expect(localStorage.getItem('user-profile')).toBeNull();
    expect(push).toHaveBeenCalledWith('/');
  });

  it('aborts logout if beforeLogout returns false', async () => {
    localStorage.setItem('user-token', 'token-123');
    api.get.mockResolvedValueOnce({
      data: { id: 1, username: 'ivan', role: 'USER', institution: '' },
    });

    const wrapper = mountHeader({ beforeLogout: () => false });
    await flushPromises();

    await wrapper.find('.logout-button').trigger('click');
    await flushPromises();

    expect(api.post).not.toHaveBeenCalled();
    expect(localStorage.getItem('user-token')).toBe('token-123');
    expect(push).not.toHaveBeenCalled();
  });
});
