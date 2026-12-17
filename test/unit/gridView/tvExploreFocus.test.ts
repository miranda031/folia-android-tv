// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { findTvFocusTarget } from '@/utils/tvSpatialFocus';

it('enters the visible lead column at its first enabled row and measures candidates once', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-explore-lead><button data-explore-feature></button><div data-explore-row></div></div>';
    const feature = root.querySelector('button')!;
    const row = root.querySelector<HTMLElement>('[data-explore-row]')!;
    feature.getBoundingClientRect = () => new DOMRect(0, 0, 200, 250);
    row.getBoundingClientRect = () => new DOMRect(224, 0, 420, 250);
    const add = (x: number, y: number) => {
        const item = document.createElement('button');
        item.dataset.exploreCard = 'song';
        item.getBoundingClientRect = vi.fn(() => new DOMRect(x, y, 410, 50));
        row.append(item);
        return item;
    };
    add(-220, 0);
    add(228, 0).disabled = true;
    const first = add(228, 50);
    const middle = add(228, 100);
    expect(findTvFocusTarget(root, feature, 'right')).toBe(first);
    expect(findTvFocusTarget(root, first, 'down')).toBe(middle);
    expect(middle.getBoundingClientRect).toHaveBeenCalledOnce();
    expect(findTvFocusTarget(root, middle, 'left')).toBe(feature);
});

it('moves by grid position without measuring other shelves and falls back at the boundary', () => {
    const root = document.createElement('div');
    root.innerHTML = '<div data-explore-lead><div data-explore-row></div></div><button></button>';
    const row = root.querySelector('[data-explore-row]')!;
    const feature = document.createElement('button');
    feature.dataset.exploreFeature = '';
    feature.getBoundingClientRect = () => new DOMRect(-240, 0, 200, 250);
    row.before(feature);
    const below = root.querySelector(':scope > button')!;
    below.getBoundingClientRect = vi.fn(() => new DOMRect(0, 140, 400, 50));
    const cell = (x: number, y: number) => {
        const item = document.createElement('button');
        item.dataset.exploreCard = 'song';
        item.style.gridRowStart = String(y);
        item.style.gridColumnStart = String(x);
        item.getBoundingClientRect = () => new DOMRect((x - 1) * 410, (y - 1) * 50, 400, 50);
        row.append(item);
        return item;
    };
    const first = cell(1, 1);
    const second = cell(1, 2);
    const third = cell(2, 1);
    expect(findTvFocusTarget(root, first, 'down')).toBe(second);
    expect(findTvFocusTarget(root, second, 'up')).toBe(first);
    expect(findTvFocusTarget(root, first, 'right')).toBe(third);
    expect(findTvFocusTarget(root, third, 'left')).toBe(first);
    expect(below.getBoundingClientRect).not.toHaveBeenCalled();
    expect(findTvFocusTarget(root, second, 'down')).toBe(below);
    below.getBoundingClientRect = () => new DOMRect(-15, 135, 200, 50);
    expect(findTvFocusTarget(root, second, 'left')).toBe(feature);
});

it('moves between TV shelf buttons without reading distant cards, even before artwork loads', () => {
    const row = document.createElement('div');
    const buttons = [0, 1, 2, 3].map(index => {
        const button = document.createElement('button');
        button.dataset.tvPlace = String(index);
        button.getBoundingClientRect = vi.fn(() => new DOMRect(index * 180, 0, 162, 234));
        row.append(button);
        return button;
    });
    expect(findTvFocusTarget(row, buttons[0], 'right')).toBe(buttons[1]);
    expect(findTvFocusTarget(row, buttons[1], 'left')).toBe(buttons[0]);
    expect(buttons[3].getBoundingClientRect).not.toHaveBeenCalled();
    buttons[1].disabled = true;
    expect(findTvFocusTarget(row, buttons[0], 'right')).toBe(buttons[2]);
});
