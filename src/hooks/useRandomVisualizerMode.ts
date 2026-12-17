import { isAndroidTv } from '../platform/runtime';
import { isTvSafeVisualizerMode, DEFAULT_VISUALIZER_MODE } from '../types/visualizerModes';
import { useEffect, useMemo, useRef } from 'react';
import type { SongResult, VisualizerMode } from '../types';
import { pickRandomVisualizerMode } from '../utils/randomVisualizerModes';
import type { SetVisualizerModeOptions } from '../stores/useVisualizerSettingsStore';
import { getPlaybackSongKey } from '../utils/appPlaybackGuards';

// Applies a different registered lyric animation mode when the active track changes.
export function useRandomVisualizerMode({
    currentSong,
    enabled,
    visualizerMode,
    modes: savedModes,
    setVisualizerMode,
}: {
    currentSong: SongResult | null;
    enabled: boolean;
    visualizerMode: VisualizerMode;
    modes: readonly VisualizerMode[];
    setVisualizerMode: (mode: VisualizerMode, options?: SetVisualizerModeOptions) => void;
}) {
    // Keep the saved pool intact for desktop sync. Only draw styles the TV can render.
    const modes = useMemo(() => {
        if (!isAndroidTv()) return savedModes;
        const eligible = savedModes.filter(isTvSafeVisualizerMode);
        return eligible.length ? eligible : [DEFAULT_VISUALIZER_MODE];
    }, [savedModes]);
    const observedSongIdRef = useRef<string | null>(null);
    const pendingChoiceRef = useRef<{ songId: string | null; from: VisualizerMode; modes: readonly VisualizerMode[] } | null>(null);

    useEffect(() => {
        const songId = currentSong ? getPlaybackSongKey(currentSong) : null;
        if (!enabled) {
            observedSongIdRef.current = songId;
            pendingChoiceRef.current = null;
            return;
        }
        const songChanged = songId !== null && observedSongIdRef.current !== null && observedSongIdRef.current !== songId;
        if (songId !== null) observedSongIdRef.current = songId;

        // Keep one choice for the whole song. Enabling random or editing its pool only replaces a
        // style that is outside the selection; StrictMode and refreshed song metadata do not reroll.
        if (!songChanged && modes.includes(visualizerMode)) {
            pendingChoiceRef.current = null;
            return;
        }
        // StrictMode can replay this effect before the selected mode reaches the next render.
        const pending = pendingChoiceRef.current;
        if (pending?.songId === songId && pending.from === visualizerMode && pending.modes === modes) return;
        pendingChoiceRef.current = { songId, from: visualizerMode, modes };

        const nextMode = pickRandomVisualizerMode(modes, visualizerMode);
        if (nextMode !== visualizerMode) {
            setVisualizerMode(nextMode, { notify: false, preserveRandom: true });
        }
    }, [currentSong, enabled, modes, setVisualizerMode, visualizerMode]);
}
