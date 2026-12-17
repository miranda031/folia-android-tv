// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { bindTvWallControls, tvWallControls } from '../../../src/utils/tvWallControls';

// Old stages must not remove the new wall controls on teardown.
it('isolates wall roots and only unbinds the current registration', () => {
    const root = document.createElement('div');
    const actions = { level: () => 'hidden' as const, hasPanel: () => false, open: vi.fn() };
    const leave = bindTvWallControls(root, actions);
    const replacement = { ...actions, open: vi.fn() };
    const dispose = bindTvWallControls(root, replacement);
    leave();
    expect(tvWallControls(document.createElement('div'))).toBeUndefined();
    tvWallControls(root)?.open();
    expect(replacement.open).toHaveBeenCalledOnce();
    expect(actions.open).not.toHaveBeenCalled();
    dispose();
    expect(tvWallControls(root)).toBeUndefined();
});
