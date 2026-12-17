// @vitest-environment jsdom
import { motionValue } from 'framer-motion';
import { it, expect, vi } from 'vitest';
import { mountLiteLine } from '@/components/visualizer/cadenza/cadenzaLite';
import type { PreparedState } from '@/components/visualizer/cadenza/cadenzaTypes';
import type { Line } from '@/types';

// Verify TV lyric visibility and timing independently of the canvas renderer.
function mount(mode: 'normal' | 'instant' | 'fast' = 'normal', repeats = 1) {
    const currentTime = motionValue(0);
    const overlay = document.createElement('div');
    const lineLayer = document.createElement('div');
    const words = mode === 'fast'
        ? [{ text: 'a', startTime: 0, endTime: 0.09 }, { text: 'b', startTime: 0.09, endTime: 0.12 }]
        : [{ text: 'test', startTime: 1, endTime: 2 }];
    const line = {
        startTime: 0, endTime: mode === 'fast' ? 0.12 : 4, words, fullText: words.map(w => w.text).join(''),
        renderHints: { wordRevealMode: mode, lineTransitionMode: 'none' },
    } as Line;
    const prepared = {
        font: '600 50px sans-serif', fontPx: 50,
        placements: Array.from({ length: repeats }, () => words).flat().map(word => ({ text: word.text, word, width: 100, height: 50, x: -50, y: 0,
            rotate: 0, scale: 1, color: 'red' })),
    } as unknown as PreparedState;
    const measureText = vi.fn(() => ({ actualBoundingBoxAscent: 38 } as TextMetrics));
    const stop = mountLiteLine({
        line, prepared, currentTime, overlay, lineLayer, context: { font: '', measureText },
        primary: 'white', motion: 1,
    });
    return { currentTime, overlay, lineLayer, measureText, stop, node: overlay.firstElementChild as HTMLElement };
}

it('updates only on word boundaries, including backward seeks, and stops on disposal', () => {
    const { node, currentTime, overlay, measureText, stop } = mount();
    expect(node.style.opacity).toBe('0');
    currentTime.set(1.2);
    expect(node.style.opacity).toBe('1');
    expect(node.style.color).toBe('red');
    const observer = new MutationObserver(() => {});
    observer.observe(node, { attributes: true });
    currentTime.set(1.4);
    expect(observer.takeRecords()).toHaveLength(0);
    observer.disconnect();
    currentTime.set(2.5);
    expect(node.style.color).toBe('white');
    currentTime.set(0.2);
    expect(node.style.opacity).toBe('0');
    expect(measureText).toHaveBeenCalledOnce();
    stop();
    currentTime.set(1.1);
    expect(node.style.opacity).toBe('0');
    expect(overlay.childElementCount).toBe(0);
});

it('limits per-word compositor hints to short animated lines', () => {
    const short = mount('normal', 24);
    const long = mount('normal', 25);
    expect(short.node.style.willChange).toBe('transform, opacity');
    expect(long.node.style.willChange).toBe('');
    short.stop();
    long.stop();
    expect(short.overlay.childElementCount).toBe(0);
});

it('holds instant words until the line ends and hides them on a seek past it', () => {
    const { node, currentTime, stop } = mount('instant');
    expect(node.style.willChange).toBe('');
    currentTime.set(3);
    expect(node.style.opacity).toBe('1');
    expect(node.style.transition).toBe('');
    currentTime.set(4.5);
    expect(node.style.opacity).toBe('0');
    stop();
});

it('reveals the final word of a 120 ms line without a delayed fade', () => {
    const { currentTime, overlay, stop } = mount('fast');
    const last = overlay.lastElementChild as HTMLElement;
    expect(last.style.opacity).toBe('0');
    currentTime.set(0.095);
    expect(last.style.opacity).toBe('1');
    expect(last.style.transition).toBe('');
    stop();
});
