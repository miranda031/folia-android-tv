// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { hasWebGl2Support, startTvPerformanceWatchdog } from '../../../src/services/tvPerformanceProfile';

// Measure only active foreground samples and release temporary probe resources.
const tv = vi.hoisted(() => ({ enabled: false }));
vi.mock('../../../src/platform/runtime', async original => ({
    ...await original<typeof import('../../../src/platform/runtime')>(),
    isAndroidTv: () => tv.enabled,
}));

afterEach(() => {
    tv.enabled = false;
    vi.restoreAllMocks();
    vi.useRealTimers();
});

it('uses one WebGL probe and releases its context', () => {
    const loseContext = vi.fn();
    const prototype: { getContext(type: 'webgl2'): Pick<WebGL2RenderingContext, 'getExtension'> | null } = HTMLCanvasElement.prototype;
    const probe = vi.spyOn(prototype, 'getContext').mockReturnValue({
        getExtension: vi.fn().mockReturnValue({ loseContext }),
    });
    expect(hasWebGl2Support()).toBe(true);
    expect(hasWebGl2Support()).toBe(true);
    expect(probe).toHaveBeenCalledTimes(1);
    expect(loseContext).toHaveBeenCalledOnce();
});

it('prevents overlapping samples and cancels frames on hide and disposal', () => {
    vi.useFakeTimers();
    tv.enabled = true;
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const request = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const stop = startTvPerformanceWatchdog();
    vi.advanceTimersByTime(20000);
    expect(request).toHaveBeenCalledTimes(1);
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancel).toHaveBeenCalledWith(7);
    vi.advanceTimersByTime(10000);
    expect(request).toHaveBeenCalledTimes(1);
    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(10000);
    stop();
    vi.advanceTimersByTime(10000);
    expect(request).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenCalledTimes(2);
});
