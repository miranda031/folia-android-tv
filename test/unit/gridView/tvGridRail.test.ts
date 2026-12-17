// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { Grid3DSlider } from '../../../src/library/suites/grid/home/Grid3DSlider';
import { focusTvElement } from '../../../src/utils/tvSpatialFocus';

// TV focus should trigger just the rail's centering scroll and one selection per press.
afterEach(() => {
    delete document.documentElement.dataset.tvPerfTier;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it('keeps the focus ring inside the rail and ignores repeated OK events', () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android FoliaTV');
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(260);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const onSelect = vi.fn();
    try {
        act(() => root.render(createElement(Grid3DSlider, {
            items: [{ id: 1, name: 'First' }, { id: 2, name: 'Second' }],
            focusedIndex: 0, onFocusedIndexChange: vi.fn(), onSelect, isDaylight: false,
        })));
        const rail = host.querySelector<HTMLElement>('[data-grid3d-slider]')!;
        const card = host.querySelector<HTMLElement>('[data-grid3d-index="1"]')!;
        expect(rail.style.getPropertyValue('--tv-card-scale')).toBe('0.8');
        rail.scrollTo = vi.fn();
        card.scrollIntoView = vi.fn();
        const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
        act(() => focusTvElement(card));
        expect(rail.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'smooth' }));
        expect(rail.scrollTo).toHaveBeenCalledOnce();
        expect(card.scrollIntoView).not.toHaveBeenCalled();
        const first = host.querySelector<HTMLElement>('[data-grid3d-index="0"]')!;
        clock.mockReturnValue(1239);
        act(() => focusTvElement(first));
        expect(rail.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'instant' }));
        clock.mockReturnValue(1479);
        act(() => focusTvElement(card));
        expect(rail.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'smooth' }));
        for (const tier of ['lite', 'compat']) {
            document.documentElement.dataset.tvPerfTier = tier;
            clock.mockReturnValue(performance.now() + 600);
            act(() => focusTvElement(tier === 'lite' ? first : card));
            expect(rail.scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'instant' }));
        }
        for (const repeat of [false, true]) {
            card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, cancelable: true }));
        }
        expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 2 }), 1);
        expect(rail.getAttribute('aria-busy')).toBe('false');
        act(() => root.render(createElement(Grid3DSlider, {
            items: [], isLoading: true, focusedIndex: 0, onFocusedIndexChange: vi.fn(), onSelect, isDaylight: false,
        })));
        expect(host.querySelector('[data-grid3d-slider]')?.getAttribute('aria-busy')).toBe('true');
    } finally {
        act(() => root.unmount());
        host.remove();
    }
});
