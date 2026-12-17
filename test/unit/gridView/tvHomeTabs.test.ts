// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useTvHomeNavigation } from '../../../src/library/suites/grid/home/useTvHomeNavigation';

// Remote tab navigation must not build intermediate pages or steal focus after loading.
vi.mock('../../../src/services/tvNavigationEngine', () => ({
    hasActiveTvOverlayOrHigherView: () => false,
    handleSettingsTvNavigation: vi.fn(),
}));

it('passes over tabs without mounting them and enters only the committed selection', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const frames = new Map<number, FrameRequestCallback>();
    let serial = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
        frames.set(++serial, callback);
        return serial;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(id => { frames.delete(id); });
    const paint = () => {
        const batch = Array.from(frames.values());
        frames.clear();
        batch.forEach(callback => callback(0));
    };
    const host = document.createElement('div');
    const tabs = ['a', 'b', 'c'].map(id => ({ id, button: document.createElement('button'), selectTab: vi.fn() }));
    const surface = document.createElement('div');
    surface.dataset.tvContent = 'true';
    const content = document.createElement('div');
    content.dataset.foliaHomeContent = 'true';
    surface.append(host, ...tabs.map(tab => tab.button), content);
    document.body.append(surface);
    const root = createRoot(host);
    const focusContent = vi.fn();
    function Probe({ selected }: { selected: string }) {
        useTvHomeNavigation({
            isActive: true, focusContent, resolveEnterItemId: () => selected,
            items: tabs.map(tab => ({ ...tab, getElement: () => tab.button })),
        });
        return null;
    }
    const key = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    try {
        act(() => root.render(createElement(Probe, { selected: 'a' })));
        tabs[0].button.focus();
        key('ArrowRight');
        key('ArrowRight');
        expect(document.activeElement).toBe(tabs[2].button);
        expect(tabs[1].selectTab).not.toHaveBeenCalled();
        expect(tabs[2].selectTab).not.toHaveBeenCalled();
        key('ArrowDown');
        expect(tabs[2].selectTab).toHaveBeenCalledOnce();
        expect(focusContent).not.toHaveBeenCalled();
        content.innerHTML = '<button></button>';
        act(() => root.render(createElement(Probe, { selected: 'c' })));
        expect(focusContent).not.toHaveBeenCalled();
        content.innerHTML = '<div aria-busy="true"></div>';
        paint();
        expect(focusContent).not.toHaveBeenCalled();
        key('ArrowDown');
        expect(focusContent).not.toHaveBeenCalled();
        content.innerHTML = '<button data-explore-card></button>';
        await Promise.resolve();
        paint();
        expect(focusContent).toHaveBeenCalledOnce();
        key('ArrowLeft');
        key('ArrowDown');
        key('ArrowLeft');
        act(() => root.render(createElement(Probe, { selected: 'b' })));
        paint();
        expect(focusContent).toHaveBeenCalledOnce();
    } finally {
        act(() => root.unmount());
        surface.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    }
});
