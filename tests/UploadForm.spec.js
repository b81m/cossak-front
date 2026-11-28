import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import UploadForm from '@/components/UploadForm.vue';
import api from '@/api/axios';

vi.mock('@/api/axios', () => ({
  default: {
    post: vi.fn(),
  },
}));

describe('UploadForm.vue', () => {
  const push = vi.fn();

  const mountUpload = () =>
    mount(UploadForm, {
      global: {
        mocks: {
          $router: { push },
        },
        stubs: {
          HeaderForPage: true,
        },
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const selectFile = async (wrapper, file) => {
    const input = wrapper.find('#fileInput');
    Object.defineProperty(input.element, 'files', {
      value: file ? [file] : [],
      configurable: true,
    });
    await input.trigger('change');
  };

  it('rejects unsupported file extensions', async () => {
    const wrapper = mountUpload();
    const file = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });

    await selectFile(wrapper, file);
    expect(wrapper.text()).toContain('Выберите изображение в формате JPG или PNG.');
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined();
  });

  it('rejects empty files', async () => {
    const wrapper = mountUpload();
    const file = new File([], 'empty.png', { type: 'image/png' });

    await selectFile(wrapper, file);
    expect(wrapper.text()).toContain('Файл пуст. Выберите другое изображение.');
  });

  it('rejects files larger than 20 MB', async () => {
    const wrapper = mountUpload();
    const largeFile = { name: 'big.jpg', size: 20 * 1024 * 1024 + 1 };

    await selectFile(wrapper, largeFile);
    expect(wrapper.text()).toContain('Размер файла превышает 20 МБ.');
  });

  it('uploads valid image and redirects to CertificateInfo', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 77 } });
    const wrapper = mountUpload();
    const file = new File(['image-bytes'], 'gramota.jpg', { type: 'image/jpeg' });

    await selectFile(wrapper, file);
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(api.post).toHaveBeenCalledWith(
      '/cossak/add',
      expect.any(FormData),
      expect.objectContaining({
        signal: expect.any(AbortSignal),
        onUploadProgress: expect.any(Function),
      })
    );
    expect(push).toHaveBeenCalledWith({ name: 'CertificateInfo', params: { imageId: 77 } });
  });

  it('supports drag-and-drop file selection and shows file preview info', async () => {
    const wrapper = mountUpload();
    const file = new File(['abc'], 'dropped.png', { type: 'image/png' });

    await wrapper.find('.file-panel').trigger('dragover');
    expect(wrapper.find('.file-panel').classes()).toContain('dragging');

    await wrapper.find('.file-panel').trigger('drop', {
      dataTransfer: { files: [file] },
    });

    expect(wrapper.find('.file-panel').classes()).not.toContain('dragging');
    expect(wrapper.text()).toContain('dropped.png');
    expect(wrapper.text()).toContain('1 КБ');
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeUndefined();
  });
});
