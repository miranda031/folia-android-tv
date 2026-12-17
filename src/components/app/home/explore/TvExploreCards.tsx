import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlayerState } from '../../../../types';
import { selectDisplayPlayerState, selectDisplaySong, usePlaybackStore } from '../../../../stores/usePlaybackStore';
import { isSamePlaybackSong } from '../../../../utils/appPlaybackGuards';
import { DurationChip, formatDuration, MORPH_TITLE, Picture, morphSourceOf, type RowBodyProps } from './ExploreParts';
import { LEVELS_CHIP, Levels } from './ExplorePlaying';
import { faceOf } from './exploreFace';

// Keep the snap positions and remote targets alive. Only nearby targets need
// images, badges and captions. The feed clips vertically and each row clips horizontally.
type Props = Pick<RowBodyProps, 'items' | 'onSelect'> & {
    row: React.RefObject<HTMLDivElement | null>;
    names: string[];
};

function useTvWindow(row: Props['row'], names: string[], items: Props['items'], step: number) {
    const [near, setNear] = useState<Set<number> | null>(() =>
        typeof IntersectionObserver === 'undefined' ? null : new Set<number>(step > 1 ? Array.from({ length: step * 2 }, (_, i) => i) : []));
    // Keep unrelated shelves subscribed to a stable null across song and pause changes.
    const song = usePlaybackStore(state => {
        const current = selectDisplaySong(state);
        return current && items.some(item => item.kind === 'song' && isSamePlaybackSong(current, item.song))
            ? current : null;
    });
    const sounding = usePlaybackStore(state => !!song && selectDisplayPlayerState(state) === PlayerState.PLAYING);

    useEffect(() => {
        const element = row.current;
        if (!element || typeof IntersectionObserver === 'undefined') return;
        const visible = new Set<number>();
        let active = true;
        const observer = new IntersectionObserver(entries => {
            if (!active) return;
            for (const entry of entries) {
                const index = Number(entry.target.getAttribute('data-tv-index'));
                if (entry.isIntersecting) visible.add(index);
                else visible.delete(index);
            }
            // Keep one extra cover on either side ready for the next arrow press.
            const next = new Set<number>();
            for (const index of visible) {
                next.add(index - step);
                next.add(index);
                next.add(index + step);
            }
            setNear(previous => previous && previous.size === next.size
                && [...next].every(index => previous.has(index)) ? previous : next);
        }, { root: element.closest('[data-explore-surface]'), rootMargin: '360px 0px' });
        element.querySelectorAll('[data-tv-index]').forEach(button => observer.observe(button));
        return () => {
            active = false;
            observer.disconnect();
        };
    }, [row, names, step]);

    return { near, song, sounding };
}

export const TvExploreCards: React.FC<Props> = ({ row, items, names, onSelect }) => {
    const { t } = useTranslation();
    const { near, song, sounding } = useTvWindow(row, names, items, 1);

    return <>{items.map((item, index) => {
        const face = faceOf(item, t);
        const current = !!song && item.kind === 'song' && isSamePlaybackSong(song, item.song);
        const playing = current ? (sounding ? 'sounding' : 'held') : undefined;
        const wide = face.shape === 'wide';
        const round = face.shape === 'round';
        return (
            <button
                key={names[index]}
                type="button"
                {...morphSourceOf(item)}
                data-explore-place
                data-tv-place={index}
                data-tv-index={index}
                data-explore-card={face.kind}
                data-explore-playing={playing}
                aria-current={current || undefined}
                aria-label={[face.title, face.subtitle].filter(Boolean).join(' · ')}
                title={face.title}
                onClick={() => onSelect(item)}
                className={`block h-[234px] shrink-0 snap-start overflow-hidden text-left outline-none ${wide ? 'w-[288px]' : 'w-[162px]'}`}
            >
                {(!near || near.has(index)) && (
                    <span data-tv-tile className="block h-full p-1">
                        <span className={`relative block h-[162px] overflow-hidden bg-[var(--ex-tint)] ${round ? 'rounded-full' : 'rounded-2xl'}`}>
                            <Picture url={face.pictureUrl} size={wide ? 576 : 324} className="h-full w-full" />
                            {playing ? <Levels className={`bottom-2 right-2 ${LEVELS_CHIP}`} />
                                : <DurationChip durationMs={face.durationMs} className="bottom-2 right-2" />}
                        </span>
                        <span className={`mt-2 block px-1 ${round ? 'text-center' : ''}`}>
                            <span {...MORPH_TITLE} className="line-clamp-2 text-sm font-medium leading-snug">{face.title}</span>
                            {face.subtitle && <span className="mt-1 block truncate text-xs text-[color:var(--ex-soft)]">{face.subtitle}</span>}
                        </span>
                    </span>
                )}
            </button>
        );
    })}</>;
};

// The feature occupies names[0]. Each subsequent column starts one columnSize later.
export const TvLeadLines: React.FC<Props & {
    cellOf: (index: number) => React.CSSProperties;
    columnSize: number;
    hasWideSlot: boolean;
}> = ({ row, items, names, onSelect, cellOf, columnSize, hasWideSlot }) => {
    const { t } = useTranslation();
    const { near, song, sounding } = useTvWindow(row, names, items, columnSize);
    return <>{items.map((item, index) => {
        const face = faceOf(item, t);
        const current = !!song && item.kind === 'song' && isSamePlaybackSong(song, item.song);
        return (
            <button
                key={names[index + 1]}
                type="button"
                {...morphSourceOf(item)}
                data-tv-index={index}
                data-explore-card={face.kind}
                data-explore-playing={current ? (sounding ? 'sounding' : 'held') : undefined}
                aria-current={current || undefined}
                aria-label={[face.title, face.subtitle].filter(Boolean).join(' · ')}
                title={face.title}
                onClick={() => onSelect(item)}
                style={cellOf(index)}
                className="flex h-[70px] w-full min-w-0 items-center gap-4 rounded-2xl px-2.5 py-2 text-left"
            >
                {(!near || near.has(index)) && <>
                    <span data-explore-thumb={hasWideSlot ? 'wide' : 'square'} className={`flex shrink-0 justify-center ${hasWideSlot ? 'w-24' : 'w-[54px]'}`}>
                        <span data-explore-beat data-explore-shape={face.shape}
                            className={`block h-[54px] overflow-hidden bg-[var(--ex-tint)] ${face.shape === 'wide' ? 'w-24 rounded-xl' : face.shape === 'round' ? 'w-[54px] rounded-full' : 'w-[54px] rounded-xl'}`}>
                            <Picture url={face.pictureUrl} size={200} className="h-full w-full" />
                        </span>
                    </span>
                    <span className="block min-w-0 flex-1">
                        <span {...MORPH_TITLE} className="block truncate text-sm font-medium">{face.title}</span>
                        {face.subtitle && <span className="block truncate text-xs text-[color:var(--ex-soft)]">{face.subtitle}</span>}
                    </span>
                    {current ? <Levels className="shrink-0" /> : face.durationMs > 0 &&
                        <span className="shrink-0 font-mono text-[11px] text-[color:var(--ex-faint)]">{formatDuration(face.durationMs)}</span>}
                </>}
            </button>
        );
    })}</>;
};
