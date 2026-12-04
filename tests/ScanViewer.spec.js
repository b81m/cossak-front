import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import ScanViewer from '@/components/ScanViewer.vue';

describe('ScanViewer.vue', () => {
  const mountViewer = (props = {}) =>
    mount(ScanViewer, {
      props: {
        originalSrc: 'data:image/png;base64,AAA',
        processedSrc: 'data:image/png;base64,BBB',
        ...props,
      },
    });

  it('zooms in, zooms out, and supports Ctrl+wheel zooming', async () => {
    const wrapper = mountViewer();

    expect(wrapper.text()).toContain('100%');
    await wrapper.find('button[aria-label="Увеличить"]').trigger('click');
    expect(wrapper.text()).toContain('150%');

    await wrapper.find('.scan-viewport').trigger('wheel', { ctrlKey: true, deltaY: -100 });
    expect(wrapper.text()).toContain('200%');

    await wrapper.find('.scan-viewport').trigger('wheel', { ctrlKey: true, deltaY: 100 });
    expect(wrapper.text()).toContain('150%');
  });

  it('rotates scan left and right and toggles expanded viewport', async () => {
    const wrapper = mountViewer();

    await wrapper.find('button[aria-label="Повернуть вправо"]').trigger('click');
    expect(wrapper.find('img').attributes('style')).toContain('rotate(90deg)');

    await wrapper.find('button[aria-label="Повернуть влево"]').trigger('click');
    expect(wrapper.find('img').attributes('style')).not.toContain('rotate(');

    const expandBtn = wrapper.findAll('button').find((b) => b.text() === 'Развернуть');
    await expandBtn.trigger('click');
    expect(wrapper.find('.scan-viewport').classes()).toContain('expanded');
    expect(expandBtn.text()).toBe('Свернуть');
  });
});
