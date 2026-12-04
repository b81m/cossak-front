import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import CertificateInfo from '@/components/CertificateInfo.vue';
import api from '@/api/axios';

vi.mock('@/api/axios', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
  },
}));

describe('CertificateInfo.vue', () => {
  const mountInfo = (imageId = '15') =>
    mount(CertificateInfo, {
      global: {
        mocks: {
          $route: { params: { imageId }, query: {} },
        },
        stubs: {
          HeaderForPage: true,
          ScanViewer: true,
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

  it('loads DONE certificate and enables save only when draft is modified and non-empty', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        id: 15,
        status: 'DONE',
        text: 'Исходный текст',
        originalText: 'Исходный текст',
      },
    });

    const wrapper = mountInfo();
    await flushPromises();

    const saveBtn = wrapper.find('button[type="submit"]');
    expect(saveBtn.attributes('disabled')).toBeDefined();

    await wrapper.find('#transcript').setValue('   ');
    expect(saveBtn.attributes('disabled')).toBeDefined();

    await wrapper.find('#transcript').setValue('Исправленный текст');
    expect(saveBtn.attributes('disabled')).toBeUndefined();

    api.put.mockResolvedValueOnce({});
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(api.put).toHaveBeenCalledWith(
      '/cossak/15/transcript',
      { text: 'Исправленный текст' },
      expect.any(Object)
    );
    expect(wrapper.text()).toContain('Расшифровка сохранена.');
  });

  it('polls status while PROCESSING and reloads certificate when DONE', async () => {
    let detailsCalls = 0;
    api.get.mockImplementation((url) => {
      if (url === '/cossak/15') {
        detailsCalls += 1;
        return Promise.resolve({
          data: detailsCalls === 1
            ? { id: 15, status: 'PROCESSING', text: '' }
            : { id: 15, status: 'DONE', text: 'Готово!' },
        });
      }
      if (url === '/cossak/15/status') {
        return Promise.resolve({ data: { status: 'DONE' } });
      }
      return Promise.resolve({ data: {} });
    });

    const wrapper = mountInfo();
    await flushPromises();
    expect(wrapper.text()).toContain('Распознаётся');

    await vi.advanceTimersByTimeAsync(2000);
    await flushPromises();

    expect(api.get).toHaveBeenCalledWith('/cossak/15/status', expect.any(Object));
    expect(wrapper.find('#transcript').element.value).toBe('Готово!');
  });

  it('resumes polling after a temporary status request failure', async () => {
    api.get
      .mockResolvedValueOnce({ data: { id: 15, status: 'PROCESSING', originalImage: 'AAA' } })
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: { status: 'DONE' } })
      .mockResolvedValueOnce({ data: { id: 15, status: 'DONE', text: 'Готово!', originalImage: 'AAA' } });

    const wrapper = mountInfo();
    try {
      await flushPromises();
      await vi.advanceTimersByTimeAsync(2000);
      expect(wrapper.text()).toContain('Не удалось обновить статус распознавания.');

      await vi.advanceTimersByTimeAsync(2000);
      expect(wrapper.find('#transcript').element.value).toBe('Готово!');
    } finally {
      wrapper.unmount();
    }
  });

  it('allows resetting draft changes and restoring original recognized text', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        id: 15,
        status: 'DONE',
        text: 'Текущий текст',
        originalText: 'Исходный распознанный',
      },
    });

    const wrapper = mountInfo();
    await flushPromises();

    await wrapper.find('#transcript').setValue('Черновик');
    expect(wrapper.text()).toContain('Сбросить правки');

    await wrapper.findAll('button').find((b) => b.text() === 'Сбросить правки').trigger('click');
    expect(wrapper.find('#transcript').element.value).toBe('Текущий текст');

    await wrapper.findAll('button').find((b) => b.text() === 'Подставить исходный текст').trigger('click');
    expect(wrapper.find('#transcript').element.value).toBe('Исходный распознанный');
  });

  it('shows service unavailable state and errorMessage on FAILED and empty-text state on DONE with no text', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/cossak/16') {
        return Promise.resolve({
          data: { id: 16, status: 'FAILED', text: '', errorMessage: 'Очередь переполнена', originalImage: 'AAA' },
        });
      }
      if (url === '/cossak/service-status') {
        return Promise.resolve({ data: { available: false } });
      }
      if (url === '/cossak/17') {
        return Promise.resolve({
          data: { id: 17, status: 'DONE', text: '   ', originalImage: 'AAA' },
        });
      }
      return Promise.resolve({ data: {} });
    });

    const failedWrapper = mountInfo('16');
    await flushPromises();
    expect(failedWrapper.text()).toContain('Сервис распознавания недоступен');
    expect(failedWrapper.text()).toContain('Очередь переполнена');
    expect(failedWrapper.text()).toContain('Повторить распознавание');

    const emptyWrapper = mountInfo('17');
    await flushPromises();
    expect(emptyWrapper.text()).toContain('Текст на изображении не найден');

    await emptyWrapper.findAll('button').find((b) => b.text() === 'Ввести текст вручную').trigger('click');
    expect(emptyWrapper.find('#transcript').exists()).toBe(true);
  });

  it('loads binary images via /original and /translated and revokes object URLs on unmount', async () => {
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn()
      .mockReturnValueOnce('blob:original-18')
      .mockReturnValueOnce('blob:translated-18');
    URL.revokeObjectURL = vi.fn();

    api.get.mockImplementation((url) => {
      if (url === '/cossak/18') {
        return Promise.resolve({ data: { id: 18, status: 'DONE', text: 'Текст' } });
      }
      if (url === '/cossak/18/original') {
        return Promise.resolve({ data: new Blob(['orig'], { type: 'image/png' }) });
      }
      if (url === '/cossak/18/translated') {
        return Promise.resolve({ data: new Blob(['proc'], { type: 'image/png' }) });
      }
      return Promise.resolve({ data: {} });
    });

    try {
      const wrapper = mountInfo('18');
      await flushPromises();

      const viewer = wrapper.findComponent({ name: 'ScanViewer' });
      expect(viewer.props('originalSrc')).toBe('blob:original-18');
      expect(viewer.props('processedSrc')).toBe('blob:translated-18');

      wrapper.unmount();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:original-18');
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:translated-18');
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  });
});
