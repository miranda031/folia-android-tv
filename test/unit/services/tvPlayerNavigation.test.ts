// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { dispatchTvKeyCapture } from '../../../src/services/tvNavigationEngine';
import { useAppViewStore } from '../../../src/stores/useAppViewStore';

// The seek bar sits closer to Previous than the mode button, but belongs to another row.
it('reserves seeking for explicit vertical entry and returns to playback controls', () => {
    const initial = useAppViewStore.getState();
    const bar = document.createElement('div');
    bar.dataset.ponder = 'player-bar';
    bar.innerHTML = '<button data-folia-player-bar-play="true"></button><button></button>'
        + '<input type="range" data-tv-nav="player-progress" step="5" value="10"><button></button>';
    const [play, prev, progress, mode] = Array.from(bar.children) as HTMLElement[];
    [play, prev, progress, mode].forEach((el, i) => {
        el.getBoundingClientRect = () => new DOMRect([0, 50, 120, 300][i], i === 2 ? 35 : 0, 30, 30);
    });
    const seek = vi.fn();
    progress.addEventListener('input', seek);
    const press = (key: string) => dispatchTvKeyCapture(new KeyboardEvent('keydown', { key, cancelable: true }));
    document.body.append(bar);
    try {
        useAppViewStore.setState({ view: 'player', isPanelOpen: false });
        play.focus();
        press('ArrowRight');
        expect(document.activeElement).toBe(prev);
        press('ArrowRight');
        expect(document.activeElement).toBe(mode);
        press('ArrowLeft');
        expect(document.activeElement).toBe(prev);
        expect(seek).not.toHaveBeenCalled();
        press('ArrowDown');
        expect(document.activeElement).toBe(progress);
        press('ArrowRight');
        expect(seek).toHaveBeenCalledOnce();
        expect((progress as HTMLInputElement).value).toBe('15');
        press('ArrowUp');
        expect(document.activeElement).toBe(play);
        (progress as HTMLInputElement).disabled = true;
        press('ArrowDown');
        expect(document.activeElement).not.toBe(progress);
    } finally {
        bar.remove();
        useAppViewStore.setState(initial);
    }
});
