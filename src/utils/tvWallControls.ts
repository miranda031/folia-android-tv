// The mounted wall owns its UI state. TV navigation addresses the current
// stage by root, including while two stages coexist during a handoff.
interface TvWallControls {
    level: () => 'hidden' | 'spine' | 'full';
    hasPanel: () => boolean;
    open: () => void;
}

const controls = new WeakMap<HTMLElement, TvWallControls>();

export function bindTvWallControls(root: HTMLElement, actions: TvWallControls) {
    controls.set(root, actions);
    return () => {
        if (controls.get(root) === actions) controls.delete(root);
    };
}

export const tvWallControls = (root: HTMLElement) => controls.get(root);
