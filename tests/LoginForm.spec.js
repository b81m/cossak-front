import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import LoginForm from '@/components/LoginForm.vue';
import api from '@/api/axios';
import { clearAuthSession, getCachedUser } from '@/api/auth';

vi.mock('@/api/axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('LoginForm.vue', () => {
  const push = vi.fn();

  const mountLogin = () =>
    mount(LoginForm, {
      global: {
        mocks: {
          $router: { push },
        },
      },
    });

  beforeEach(() => {
    clearAuthSession();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('logs in successfully, saves token and profile, and navigates to Upload', async () => {
    api.post.mockResolvedValueOnce({
      data: { token: 'jwt-abc', role: 'ADMIN', institution: 'Казачий музей' },
    });
    const wrapper = mountLogin();

    await wrapper.find('#username').setValue('ataman');
    await wrapper.find('#password').setValue('secret123');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith(
      '/login',
      { username: 'ataman', password: 'secret123' },
      expect.objectContaining({ timeout: 15000 })
    );
    expect(localStorage.getItem('user-token')).toBe('jwt-abc');
    expect(getCachedUser()).toMatchObject({
      username: 'ataman',
      role: 'ADMIN',
      institution: 'Казачий музей',
    });
    expect(push).toHaveBeenCalledWith({ name: 'Upload' });
  });

  it('shows error message on 401 login failure', async () => {
    api.post.mockRejectedValueOnce({ response: { status: 401 } });
    const wrapper = mountLogin();

    await wrapper.find('#username').setValue('ataman');
    await wrapper.find('#password').setValue('wrong');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain('Неверное имя пользователя или пароль.');
    expect(localStorage.getItem('user-token')).toBeNull();
  });

  it('validates password confirmation mismatch in registration mode without calling API', async () => {
    const wrapper = mountLogin();

    await wrapper.find('.auth-switch-button').trigger('click');
    await wrapper.find('#username').setValue('new_user');
    await wrapper.find('#email').setValue('user@example.com');
    await wrapper.find('#password').setValue('Secret1!');
    await wrapper.find('#passwordConfirmation').setValue('Secret2!');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.text()).toContain('Пароли не совпадают.');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('validates username, email, institution (when ADMIN), and password rules before calling /register', async () => {
    const wrapper = mountLogin();

    await wrapper.find('.auth-switch-button').trigger('click');
    expect(wrapper.text()).toContain('От 7 до 128 символов');
    expect(wrapper.text()).toContain('Минимум 1 заглавная буква');
    expect(wrapper.text()).toContain('Минимум 1 строчная буква');
    expect(wrapper.text()).toContain('Минимум 1 спецсимвол');

    await wrapper.find('#username').setValue('ab');
    await wrapper.find('#email').setValue('invalid-email');
    await wrapper.find('#password').setValue('weak');
    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Имя пользователя должно содержать от 3 до 50 символов.');
    expect(api.post).not.toHaveBeenCalled();

    await wrapper.find('#username').setValue('ataman');
    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Введите корректный адрес электронной почты (до 255 символов).');
    expect(api.post).not.toHaveBeenCalled();

    await wrapper.find('#email').setValue('ataman@example.com');
    await wrapper.find('#isAdminRole').setValue(true);
    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Укажите название заведения (от 2 до 150 символов).');
    expect(api.post).not.toHaveBeenCalled();

    await wrapper.find('#institution').setValue('Казачий музей');
    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Пароль не соответствует требованиям безопасности.');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('submits username, email, password, role, and institution on valid registration', async () => {
    api.post.mockResolvedValueOnce({
      data: { id: 1, username: 'ataman', email: 'ataman@example.com', role: 'ADMIN' },
    });
    const wrapper = mountLogin();

    await wrapper.find('.auth-switch-button').trigger('click');
    await wrapper.find('#username').setValue('ataman');
    await wrapper.find('#email').setValue('ataman@example.com');
    await wrapper.find('#isAdminRole').setValue(true);
    await wrapper.find('#institution').setValue('Казачий музей');
    await wrapper.find('#password').setValue('StrongPass1!');
    await wrapper.find('#passwordConfirmation').setValue('StrongPass1!');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith(
      '/register',
      {
        username: 'ataman',
        email: 'ataman@example.com',
        password: 'StrongPass1!',
        role: 'ADMIN',
        institution: 'Казачий музей',
      },
      expect.objectContaining({ timeout: 15000 })
    );
    expect(wrapper.text()).toContain('Аккаунт создан. Войдите с вашим паролем.');
  });

  it('shows 409 conflict message when institution already has an admin', async () => {
    api.post.mockRejectedValueOnce({ response: { status: 409 } });
    const wrapper = mountLogin();

    await wrapper.find('.auth-switch-button').trigger('click');
    await wrapper.find('#username').setValue('ataman');
    await wrapper.find('#email').setValue('ataman@example.com');
    await wrapper.find('#isAdminRole').setValue(true);
    await wrapper.find('#institution').setValue('Казачий музей');
    await wrapper.find('#password').setValue('StrongPass1!');
    await wrapper.find('#passwordConfirmation').setValue('StrongPass1!');
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain('У этого заведения уже есть администратор.');
  });

  it('toggles password visibility', async () => {
    const wrapper = mountLogin();
    const passwordInput = wrapper.find('#password');
    const toggleBtn = wrapper.find('.password-toggle');

    expect(passwordInput.attributes('type')).toBe('password');
    expect(toggleBtn.text()).toBe('Показать');

    await toggleBtn.trigger('click');
    expect(passwordInput.attributes('type')).toBe('text');
    expect(toggleBtn.text()).toBe('Скрыть');
  });
});
