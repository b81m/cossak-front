import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import AdminPanel from '@/components/AdminPanel.vue';
import api from '@/api/axios';
import { clearAuthSession, setAuthSession } from '@/api/auth';

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('AdminPanel.vue', () => {
  const mountPanel = () =>
    mount(AdminPanel, {
      global: {
        mocks: {
          $route: { name: 'AdminPanel', query: {} },
          $router: { push: vi.fn() },
        },
        stubs: {
          'router-link': {
            template: '<a><slot /></a>',
          },
        },
      },
    });

  beforeEach(() => {
    clearAuthSession();
    setAuthSession({
      token: 'jwt-admin',
      id: 1,
      username: 'admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      institution: 'Казачий музей',
    });
    vi.clearAllMocks();
  });

  it('loads and displays institution users and disables self role/unlink', async () => {
    api.get.mockResolvedValueOnce({
      data: [
        { id: 1, username: 'admin', email: 'admin@example.com', role: 'ADMIN', institution: 'Казачий музей' },
        { id: 2, username: 'staff-1', email: 'staff1@example.com', role: 'USER', institution: 'Казачий музей' },
      ],
    });

    const wrapper = mountPanel();
    await flushPromises();

    expect(api.get).toHaveBeenCalledWith('/admin/users');
    expect(wrapper.text()).toContain('admin');
    expect(wrapper.text()).toContain('staff-1');
    expect(wrapper.find('select[aria-label="Роль пользователя admin"]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('select[aria-label="Роль пользователя staff-1"]').attributes('disabled')).toBeUndefined();
  });

  it('creates a new staff user with validation', async () => {
    api.get.mockResolvedValue({ data: [] });
    api.post.mockResolvedValueOnce({ data: { id: 3, username: 'staff-2', role: 'USER' } });

    const wrapper = mountPanel();
    await flushPromises();

    await wrapper.find('#staffUsername').setValue('staff-2');
    await wrapper.find('#staffEmail').setValue('staff2@example.com');
    await wrapper.find('#staffPassword').setValue('Password-1');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith('/admin/users', {
      username: 'staff-2',
      email: 'staff2@example.com',
      password: 'Password-1',
      role: 'USER',
    });
    expect(wrapper.text()).toContain('Сотрудник «staff-2» добавлен.');
  });

  it('changes user role and unlinks user from institution', async () => {
    api.get.mockResolvedValueOnce({
      data: [
        { id: 1, username: 'admin', email: 'admin@example.com', role: 'ADMIN', institution: 'Казачий музей' },
        { id: 2, username: 'staff-1', email: 'staff1@example.com', role: 'USER', institution: 'Казачий музей' },
      ],
    });
    api.patch.mockResolvedValueOnce({});
    api.delete.mockResolvedValueOnce({});

    const wrapper = mountPanel();
    await flushPromises();

    const roleSelect = wrapper.find('select[aria-label="Роль пользователя staff-1"]');
    await roleSelect.setValue('ADMIN');
    await flushPromises();
    expect(api.patch).toHaveBeenCalledWith('/admin/users/2/role', { role: 'ADMIN' });

    const staffRow = wrapper.findAll('tbody tr')[1];
    const unlinkBtn = staffRow.findAll('button').find((b) => b.text().includes('Отвязать от заведения'));
    await unlinkBtn.trigger('click');
    const confirmBtn = staffRow.findAll('button').find((b) => b.text() === 'Подтвердить');
    await confirmBtn.trigger('click');
    await flushPromises();

    expect(api.delete).toHaveBeenCalledWith('/admin/users/2/institution');
    expect(wrapper.text()).not.toContain('staff1@example.com');
  });

  it('loads institution documents on tab switch', async () => {
    api.get
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({
        data: {
          items: [
            {
              id: 12,
              userId: 5,
              username: 'staff-1',
              creationDate: '2026-11-26',
              textPreview: 'Грамота атамана',
              status: 'DONE',
            },
          ],
          page: 0,
          size: 20,
          hasNext: false,
        },
      });

    const wrapper = mountPanel();
    await flushPromises();

    const docsTab = wrapper.findAll('button[role="tab"]').find((b) => b.text().includes('Документы заведения'));
    await docsTab.trigger('click');
    await flushPromises();

    expect(api.get).toHaveBeenCalledWith('/admin/images', { params: { page: 0, size: 20 } });
    expect(wrapper.text()).toContain('Грамота атамана');
    expect(wrapper.text()).toContain('Автор: staff-1');
  });
});
