import type { Api } from '@jellyfin/sdk';
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { ItemFilter } from '@jellyfin/sdk/lib/generated-client/models/item-filter';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';

/** A film, or the series of an episode, that was watched to the end */
interface Watched {
    id: string
    name: string
    isSeries: boolean
}

export interface BecauseRow {
    watched: Watched
    items: BaseItemDto[]
}

const ROW_SIZE = 20;
const ROW_LEAST = 3;
/** How many of the last watched titles to try before giving up on two rows */
const TRIES = 8;
/** Many episodes of one series may come before the title watched before it */
const LOOK_BACK = 100;

/** The last watched titles, newest first, each series once */
const getWatched = async (api: Api, userId: string, signal: AbortSignal): Promise<Watched[]> => {
    const { data } = await getLibraryApi(api).getItems({
        userId,
        includeItemTypes: [ BaseItemKind.Movie, BaseItemKind.Episode ],
        filters: [ ItemFilter.IsPlayed ],
        recursive: true,
        sortBy: [ ItemSortBy.DatePlayed ],
        sortOrder: [ SortOrder.Descending ],
        limit: LOOK_BACK,
        enableImages: false,
        enableTotalRecordCount: false
    }, { signal });
    const titles = new Map<string, Watched>();
    for (const item of data.Items ?? []) {
        const isSeries = item.Type === BaseItemKind.Episode;
        const id = isSeries ? item.SeriesId : item.Id;
        if (id && !titles.has(id)) titles.set(id, { id, name: (isSeries ? item.SeriesName : item.Name) ?? '', isSeries });
    }
    return [ ...titles.values() ].slice(0, TRIES);
};

const getSimilar = async (api: Api, userId: string, watched: Watched, leaveOut: Set<string>, signal: AbortSignal) => {
    const library = getLibraryApi(api);
    if (watched.isSeries) {
        // For a series without genres and tags Jellyfin answers with any series at all
        const { data: series } = await library.getItem({ userId, itemId: watched.id }, { signal });
        if (!series.Genres?.length && !series.Tags?.length) return [];
    }
    const { data } = await library.getSimilarItems({
        userId,
        itemId: watched.id,
        // Watched titles may be among them
        limit: 50,
        fields: [ ItemFields.PrimaryImageAspectRatio ]
    }, { signal });
    return (data.Items ?? []).filter(item => (
        !!item.Id && !leaveOut.has(item.Id) && !item.UserData?.Played
        && (item.Type === BaseItemKind.Movie || item.Type === BaseItemKind.Series)
    ));
};

/** Two rows without a title in common: they take turns, so that the first does not use up what both could show */
const share = (a: BaseItemDto[], b: BaseItemDto[]) => {
    const used = new Set<string | undefined>();
    const rows: [BaseItemDto[], BaseItemDto[]] = [ [], [] ];
    for (let i = 0; i < ROW_SIZE; i++) {
        [ a, b ].forEach((from, n) => {
            const next = from.find(item => !used.has(item.Id));
            if (!next) return;
            used.add(next.Id);
            rows[n].push(next);
        });
    }
    return rows;
};

const getRows = async (api: Api, userId: string, titles: Watched[], signal: AbortSignal): Promise<BecauseRow[]> => {
    const leaveOut = new Set(titles.map(title => title.id));
    let first: BecauseRow | undefined;
    let problem: unknown;

    for (const watched of titles) {
        let items: BaseItemDto[];
        try {
            items = await getSimilar(api, userId, watched, leaveOut, signal);
        } catch (err) {
            if (signal.aborted) throw err;
            problem = err;
            continue;
        }
        if (items.length < ROW_LEAST) continue;
        if (!first) {
            first = { watched, items };
            continue;
        }
        const [ a, b ] = share(first.items, items);
        if (a.length >= ROW_LEAST && b.length >= ROW_LEAST) {
            return [ { watched: first.watched, items: a }, { watched, items: b } ];
        }
    }

    if (first) return [ { watched: first.watched, items: first.items.slice(0, ROW_SIZE) } ];
    if (problem) throw problem;
    return [];
};

/**
 * Up to two rows of titles like the ones watched last. Nothing for titles too little is known about.
 * `isAnswered` says that it is known which rows there are, or that there will be none.
 */
export const useBecauseYouWatched = () => {
    const { api, user } = useApi();
    // Asked again whenever something was watched; the rows below only when that changes the list
    const watched = useQuery({
        queryKey: [ 'User', user?.Id, 'Items', 'HomeWatched' ],
        enabled: !!api && !!user?.Id,
        queryFn: ({ signal }) => getWatched(api!, user!.Id!, signal)
    });
    const titles = watched.data;
    const rows = useQuery({
        queryKey: [ 'ui', 'User', user?.Id, 'HomeBecause', titles?.map(title => title.id) ],
        enabled: !!api && !!user?.Id && !!titles,
        staleTime: 5 * 60 * 1000,
        placeholderData: keepPreviousData,
        queryFn: ({ signal }) => getRows(api!, user!.Id!, titles!, signal)
    });
    // Without the watched titles the rows are never asked for. The counts stay when a failed query is retried.
    const isAnswered = titles ?
        rows.data !== undefined || rows.errorUpdateCount > 0 :
        watched.errorUpdateCount > 0;
    return { rows: rows.data, isAnswered };
};
