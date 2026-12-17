import type { MotionValue } from 'framer-motion';
import type { Line } from '../../../types';
import type { PreparedState } from './cadenzaTypes';
import { getClassicLineEnvelope, getWordStatus, resolveLineRenderTiming } from './cadenzaEnvelopes';

// The TV Lite tier uses the same word placements and clock as full Cadenza.
// Only the word changing state needs a style update. CSS interpolates between states.
export function mountLiteLine({ line, prepared, currentTime, lineLayer, overlay, context, primary, motion }: {
    line: Line;
    prepared: PreparedState;
    currentTime: MotionValue<number>;
    lineLayer: HTMLElement;
    overlay: HTMLElement;
    context: Pick<CanvasRenderingContext2D, 'font' | 'measureText'>;
    primary: string;
    motion: number;
}) {
    const timing = resolveLineRenderTiming(line);
    const instant = timing.wordRevealMode === 'instant';
    // Limit compositor hints to a single short line. Long, densely timed lyrics
    // keep the line-level layer without allocating a texture per word.
    const promoteWords = motion > 0 && timing.wordRevealMode === 'normal' && prepared.placements.length <= 24;
    const fragment = document.createDocumentFragment();
    const entries = prepared.placements.map(placement => {
        const node = document.createElement('span');
        node.setAttribute('aria-hidden', 'true');
        node.textContent = placement.text;
        const style = node.style;
        style.position = 'absolute';
        if (promoteWords) style.willChange = 'transform, opacity';
        style.whiteSpace = 'pre';
        style.font = prepared.font;
        style.lineHeight = '1';
        style.left = `calc(50% + ${placement.x}px)`;
        if (motion > 0 && timing.wordRevealMode === 'normal') style.transition = 'transform 120ms ease-out';
        fragment.appendChild(node);
        return { placement, node, status: '' };
    });
    const measure = () => {
        context.font = prepared.font;
        for (const { node, placement } of entries) {
            const ascent = context.measureText(placement.text).actualBoundingBoxAscent || prepared.fontPx * 0.78;
            node.style.top = `calc(42% + ${placement.y - ascent}px)`;
            node.style.transformOrigin = `${placement.width / 2}px ${ascent - placement.height * 0.42}px`;
        }
    };
    measure();
    let opacity = -1;
    const update = (time: number) => {
        const next = getClassicLineEnvelope(time, line, timing).opacity;
        if (next !== opacity) {
            lineLayer.style.opacity = String(next);
            opacity = next;
        }
        for (const entry of entries) {
            const { placement, node } = entry;
            const status = getWordStatus(time, timing, placement.word);
            if (entry.status === status) continue;
            entry.status = status;
            const active = status === 'active';
            node.style.opacity = active ? '1' : status === 'passed' && !instant ? '0.82' : '0';
            node.style.color = active ? placement.color : primary;
            node.style.zIndex = active ? '1' : '0';
            const scale = placement.scale * (active && !instant && motion > 0 ? 1.16 : 1);
            node.style.transform = `rotate(${placement.rotate}deg) scale(${scale})`;
        }
    };
    update(currentTime.get());
    overlay.appendChild(fragment);
    const stop = currentTime.on('change', update);
    document.fonts?.addEventListener('loadingdone', measure);
    return () => {
        stop();
        document.fonts?.removeEventListener('loadingdone', measure);
        for (const { node } of entries) node.remove();
    };
}
