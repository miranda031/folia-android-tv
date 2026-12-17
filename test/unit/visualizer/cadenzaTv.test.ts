// @vitest-environment jsdom
import { act, createElement, type ComponentProps } from 'react';
import { createRoot } from 'react-dom/client';
import VisualizerCadenza from '@/components/visualizer/cadenza/VisualizerCadenza';
import { buildPreparedState } from '@/components/visualizer/cadenza/cadenzaPreparedState';
import { afterEach, expect, it, vi } from 'vitest';
import { scheduleTvLineLayout, tvWordTransform } from '@/components/visualizer/cadenza/cadenzaTv';

vi.mock('@/components/visualizer/VisualizerShell', () => ({ default: () => null }));
vi.mock('@/components/visualizer/VisualizerSubtitleOverlay', () => ({ default: () => null }));
vi.mock('@/components/visualizer/cadenza/cadenzaPreparedState', () => ({ buildPreparedState: vi.fn(() => ({})) }));
vi.mock('@/components/visualizer/runtime', () => ({
    useVisualizerRuntime: ({ lines }: { lines: unknown[] }) => ({ activeLine: lines[0] }),
}));
vi.mock('@/services/tvPerformanceProfile', () => ({ useTvShaderBudget: () => ({ visualizerDpr: 1 }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

it('isolates equal text with different timings and invalidates layout after a font change', () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Android FoliaTV');
    const root = createRoot(document.createElement('div'));
    const line = (startTime: number) => ({ fullText: 'hello', startTime: 0, endTime: 2, words: [{ startTime }] });
    const show = (active: ReturnType<typeof line>, fontWeight = 400) => {
        const props = { lines: [active], theme: { fontWeight } } as unknown as ComponentProps<typeof VisualizerCadenza>;
        act(() => root.render(createElement(VisualizerCadenza, props)));
    };
    try {
        const first = line(0);
        const second = line(0.4);
        show(first);
        show(first);
        expect(buildPreparedState).toHaveBeenCalledTimes(1);
        show(second);
        expect(buildPreparedState).toHaveBeenCalledTimes(2);
        expect(vi.mocked(buildPreparedState).mock.calls[1][0]).toBe(second);
        show(second, 700);
        expect(buildPreparedState).toHaveBeenCalledTimes(3);
    } finally {
        act(() => root.unmount());
    }
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

it('coalesces tiny changes without hiding a visible movement', () => {
    const start = tvWordTransform(10, 20, 0, 1);
    expect(tvWordTransform(10.1, 19.92, 0.02, 1.0001)).toBe(start);
    expect(tvWordTransform(10.3, 20, 0, 1)).not.toBe(start);
});

it('defers layout, cancels on a song change and skips hidden pages', () => {
    const prepare = vi.fn();
    const cancel = vi.fn();
    const request = vi.fn((_callback: () => void) => 7);
    vi.stubGlobal('requestIdleCallback', request);
    vi.stubGlobal('cancelIdleCallback', cancel);
    const stop = scheduleTvLineLayout(prepare);
    expect(prepare).not.toHaveBeenCalled();
    stop?.();
    expect(cancel).toHaveBeenCalledWith(7);
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    scheduleTvLineLayout(prepare);
    request.mock.calls[1][0]();
    expect(prepare).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    scheduleTvLineLayout(prepare);
    request.mock.calls[2][0]();
    expect(prepare).toHaveBeenCalledOnce();
});
