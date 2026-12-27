import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

/** Where a season or episode stands: by number, specials (season 0) last, one without a number just before them. */
const seasonRank = (number?: number | null) => {
    if (number === 0) return Number.MAX_SAFE_INTEGER;
    return number ?? Number.MAX_SAFE_INTEGER - 1;
};

export const orderSeasons = (seasons: BaseItemDto[]) => (
    [ ...seasons ].sort((a, b) => seasonRank(a.IndexNumber) - seasonRank(b.IndexNumber))
);

export const orderEpisodes = (episodes: BaseItemDto[]) => (
    [ ...episodes ].sort((a, b) => (
        seasonRank(a.ParentIndexNumber) - seasonRank(b.ParentIndexNumber)
        || (a.IndexNumber ?? 0) - (b.IndexNumber ?? 0)
    ))
);

/** How many seasons there are; specials are not one. */
export const countSeasons = (seasons: BaseItemDto[]) => seasons.filter(s => s.IndexNumber !== 0).length;

/** The items before and after one in a list; neither at the ends, or when it is not in the list. */
export const getAdjacent = (items: BaseItemDto[], id?: string | null) => {
    const at = items.findIndex(i => i.Id === id);
    if (at < 0) return { previous: undefined, next: undefined };
    return { previous: items[at - 1] as BaseItemDto | undefined, next: items[at + 1] as BaseItemDto | undefined };
};

const playedAt = (item: BaseItemDto) => Date.parse(item.UserData?.LastPlayedDate ?? '') || 0;

const latest = (items: BaseItemDto[]) => items.reduce<BaseItemDto | undefined>(
    (found, item) => (!found || playedAt(item) > playedAt(found) ? item : found), undefined
);

/**
 * The episode the main button starts, from a series' or a season's episodes: the one stopped in most recently,
 * unless something was watched to the end since; else the first unwatched after the last watched one; else the first.
 * Specials only count when there is nothing else.
 */
export const getNextEpisode = (episodes: BaseItemDto[]) => {
    const ordered = orderEpisodes(episodes);
    const partly = latest(ordered.filter(e => !!e.UserData?.PlaybackPositionTicks));
    const finished = latest(ordered.filter(e => e.UserData?.Played && !e.UserData.PlaybackPositionTicks));
    if (partly && (!finished || playedAt(partly) >= playedAt(finished))) return partly;

    const regular = ordered.filter(e => e.ParentIndexNumber !== 0);
    const pool = regular.length ? regular : ordered;
    const lastWatched = pool.map(e => !!e.UserData?.Played).lastIndexOf(true);
    return pool.slice(lastWatched + 1).find(e => !e.UserData?.Played)
        ?? pool.find(e => !e.UserData?.Played)
        ?? pool[0];
};

export const getSeasonEpisodes = (episodes: BaseItemDto[], seasonId?: string | null) => (
    orderEpisodes(episodes.filter(e => e.SeasonId === seasonId))
);

export const getWatchedCount = (episodes: BaseItemDto[]) => episodes.filter(e => e.UserData?.Played).length;

export const getTotalTicks = (episodes: BaseItemDto[]) => episodes.reduce((sum, e) => sum + (e.RunTimeTicks ?? 0), 0);
