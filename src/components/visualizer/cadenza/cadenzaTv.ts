// Keep tiny changes in settled words from invalidating their compositor transforms.
export const tvWordTransform = (x: number, y: number, rotation: number, scale: number) =>
    'translate3d(' + Math.round(x * 4) / 4 + 'px, ' + Math.round(y * 4) / 4 + 'px, 0) rotate('
    + Math.round(rotation * 10) / 10 + 'deg) scale(' + Math.round(scale * 1000) / 1000 + ')';

// Current lyrics always have a synchronous path. Speculative layout can wait for idle time.
export function scheduleTvLineLayout(prepare: () => void) {
    if (typeof window.requestIdleCallback !== 'function' || typeof window.cancelIdleCallback !== 'function') {
        return undefined;
    }
    const id = window.requestIdleCallback(() => {
        if (!document.hidden) prepare();
    });
    return () => window.cancelIdleCallback(id);
}
