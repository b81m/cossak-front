import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import AllCertificates from '@/components/AllCertificates.vue';
import api from '@/api/axios';

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('AllCertificates.vue', () => {
  const push = vi.fn();
  const replace = vi.fn();

  const mountGallery = (query = {}) =>
    mount(AllCertificates, {
      global: {
        mocks: {
          $route: { name: 'AllCertificates', query, fullPath: '/all' },
          $router: { push, replace },
        },
        stubs: {
          HeaderForPage: true,
          'router-link': { template: '<a><slot /></a>' },
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses inline confirmation instead of window.confirm when deleting', async () => {
    let historyCalls = 0;
    api.get.mockImplementation((url) => {
      if (url === '/cossak/service-status') {
        return Promise.resolve({ data: { available: true } });
      }
      historyCalls += 1;
      if (historyCalls === 1) {
        return Promise.resolve({
          data: {
            items: [{ id: 10, status: 'DONE', textPreview: 'Грамота 10' }],
            hasNext: false,
          },
        });
      }
      return Promise.resolve({ data: { items: [], hasNext: false } });
    });
    api.delete.mockResolvedValueOnce({});

    const wrapper = mountGallery();
    await flushPromises();

    await wrapper.findAll('button').find((b) => b.text() === 'Удалить').trigger('click');
    expect(wrapper.text()).toContain('Подтвердить');
    expect(wrapper.text()).toContain('Отмена');
    expect(api.delete).not.toHaveBeenCalled();

    await wrapper.findAll('button').find((b) => b.text() === 'Отмена').trigger('click');
    expect(wrapper.text()).not.toContain('Подтвердить');

    await wrapper.findAll('button').find((b) => b.text() === 'Удалить').trigger('click');
    await wrapper.findAll('button').find((b) => b.text() === 'Подтвердить').trigger('click');
    await flushPromises();

    expect(api.delete).toHaveBeenCalledWith('/cossak/10', expect.any(Object));
    expect(wrapper.text()).toContain('Грамота удалена.');
  });

  it('auto-refreshes gallery when there are PENDING or PROCESSING items', async () => {
    let historyCalls = 0;
    api.get.mockImplementation((url) => {
      if (url === '/cossak/service-status') {
        return Promise.resolve({ data: { available: true } });
      }
      historyCalls += 1;
      if (historyCalls === 1) {
        return Promise.resolve({
          data: {
            items: [{ id: 11, status: 'PROCESSING', textPreview: '' }],
            hasNext: false,
          },
        });
      }
      return Promise.resolve({
        data: {
          items: [{ id: 11, status: 'DONE', textPreview: 'Распознано' }],
          hasNext: false,
        },
      });
    });

    const wrapper = mountGallery();
    await flushPromises();
    expect(wrapper.text()).toContain('Распознаётся');

    await vi.advanceTimersByTimeAsync(4000);
    await flushPromises();

    expect(historyCalls).toBe(2);
    expect(wrapper.text()).toContain('Распознано');
  });

  it('does not cancel a foreground load when the tab becomes visible', async () => {
    const activePage = { data: { items: [{ id: 11, status: 'PROCESSING' }], hasNext: false } };
    const completedPage = { data: { items: [{ id: 11, status: 'DONE', textPreview: 'Готово' }], hasNext: false } };
    let finishReload;
    let reloadSignal;
    api.get.mockResolvedValue(activePage);
    const wrapper = mountGallery();
    try {
      await flushPromises();
      api.get.mockImplementationOnce((_url, { signal }) => {
        reloadSignal = signal;
        return new Promise((resolve) => { finishReload = resolve; });
      });
      const reload = wrapper.vm.loadPage();
      document.dispatchEvent(new Event('visibilitychange'));

      expect(reloadSignal.aborted).toBe(false);
      finishReload(completedPage);
      await reload;
      expect(wrapper.text()).toContain('Готово');
      expect(wrapper.vm.isLoading).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('shows service unavailable warning and retries all failed items', async () => {
    let serviceAvailable = true;
    api.get.mockImplementation((url) => {
      if (url === '/cossak/service-status') {
        return Promise.resolve({ data: { available: serviceAvailable } });
      }
      return Promise.resolve({
        data: {
          items: [{ id: 12, status: 'FAILED', textPreview: '', errorMessage: 'Сбой OCR' }],
          hasNext: false,
        },
      });
    });
    api.post.mockResolvedValueOnce({});

    const wrapper = mountGallery();
    await flushPromises();

    expect(wrapper.text()).toContain('Сбой OCR');
    const retryAllBtn = wrapper.findAll('button').find((b) => b.text() === 'Повторить все с ошибкой');
    expect(retryAllBtn.exists()).toBe(true);

    await retryAllBtn.trigger('click');
    await flushPromises();
    expect(api.post).toHaveBeenCalledWith('/cossak/retry-failed', null, expect.any(Object));
    expect(wrapper.text()).toContain('Повторное распознавание запущено для задач с ошибкой.');

    serviceAvailable = false;
    await wrapper.vm.loadServiceStatus();
    expect(wrapper.text()).toContain('Сервис распознавания временно недоступен');
  });
});
