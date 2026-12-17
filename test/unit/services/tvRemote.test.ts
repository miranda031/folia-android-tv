// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { dispatchTvKeyCapture } from '../../../src/services/tvNavigationEngine';
import { useSearchNavigationStore } from '../../../src/stores/useSearchNavigationStore';

// TV login layouts and text editing under the capture listener.
beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        return new DOMRect(0, this.tagName === 'BUTTON' ? 100 : 0, 100, 40);
    });
});
afterEach(() => {
    document.body.replaceChildren();
    useSearchNavigationStore.setState({ isSearchOpen: false });
    vi.restoreAllMocks();
});

function press(key: string, isComposing = false) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true, isComposing });
    dispatchTvKeyCapture(event);
    return event.defaultPrevented;
}

it('lets a compact platform row handle left/right and exits down to the action', () => {
    document.body.innerHTML = '<div data-folia-sheet="true"><div tabindex="0" role="listbox" aria-orientation="horizontal"></div><button>Retry</button></div>';
    document.querySelector<HTMLElement>('[role=listbox]')!.focus();
    expect(press('ArrowRight')).toBe(false);
    expect(press('ArrowLeft')).toBe(false);
    expect(press('ArrowDown')).toBe(true);
    expect(document.activeElement).toBe(document.querySelector('button'));
});

it('keeps focus at the text field boundary and leaves composition alone', () => {
    document.body.innerHTML = '<div data-folia-sheet="true"><input></div>';
    const field = document.querySelector('input')!;
    field.focus();
    expect(press('ArrowDown', true)).toBe(false);
    expect(press('ArrowUp')).toBe(true);
    expect(document.activeElement).toBe(field);
});

it('moves to close only at the end of the search query', () => {
    useSearchNavigationStore.setState({ isSearchOpen: true });
    document.body.innerHTML = '<div data-folia-search-workspace="true"><header><input value="abc"><button data-tv-nav="search-close"></button></header></div>';
    const field = document.querySelector('input')!;
    field.focus();
    field.setSelectionRange(1, 3);
    expect(press('ArrowRight')).toBe(false);
    field.setSelectionRange(3, 3);
    expect(press('ArrowRight')).toBe(true);
    expect(document.activeElement).toBe(document.querySelector('button'));
});
