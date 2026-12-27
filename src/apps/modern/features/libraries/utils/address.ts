import { ItemFilter } from '@jellyfin/sdk/lib/generated-client/models/item-filter';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { PersonKind } from '@jellyfin/sdk/lib/generated-client/models/person-kind';
import { SeriesStatus } from '@jellyfin/sdk/lib/generated-client/models/series-status';
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order';
import { VideoType } from '@jellyfin/sdk/lib/generated-client/models/video-type';

import { EpisodeFilter, FeatureFilters, type Filters, type LibraryViewSettings, VideoBasicFilter } from 'types/library';

/**
 * A library's sort order, filters, letter and page as they stand in the address, so that back, forward, reload and a
 * copied link show the same thing. Sort order is always there; another default is left out; anything that makes
 * no sense counts as the default.
 */

/** A check for one value of a filter, returning it, or undefined when it makes no sense */
type Read = (text: string) => string | number | undefined;

const oneOf = (values: Record<string, string>): Read => {
    const allowed: string[] = Object.values(values);
    return text => (allowed.includes(text) ? text : undefined);
};
const matching = (pattern: RegExp): Read => text => (pattern.test(text) ? text : undefined);
const anyText = matching(/^[^\n]{1,200}$/);
const year: Read = text => (/^(1[89]|2[01])\d\d$/.test(text) ? Number(text) : undefined);
const language = matching(/^[a-z]{2,3}$/i);

const FILTERS: [ param: string, key: keyof Filters, read: Read ][] = [
    [ 'features', 'Features', oneOf(FeatureFilters) ],
    [ 'genre', 'Genres', anyText ],
    [ 'rating', 'OfficialRatings', anyText ],
    [ 'episodes', 'EpisodeFilter', oneOf(EpisodeFilter) ],
    [ 'status', 'Status', oneOf(ItemFilter) ],
    [ 'episodeStatus', 'EpisodesStatus', matching(/^[A-Za-z]{1,40}$/) ],
    [ 'seriesStatus', 'SeriesStatus', oneOf(SeriesStatus) ],
    [ 'studio', 'StudioIds', matching(/^[0-9a-f-]{32,36}$/i) ],
    [ 'tag', 'Tags', anyText ],
    [ 'person', 'PersonKinds', oneOf(PersonKind) ],
    [ 'video', 'VideoBasicFilter', oneOf(VideoBasicFilter) ],
    [ 'videoType', 'VideoTypes', oneOf(VideoType) ],
    [ 'year', 'Years', year ],
    [ 'audio', 'AudioLanguages', language ],
    [ 'subtitles', 'SubtitleLanguages', language ]
];

export const VIEW_PARAMS = [ 'sort', 'order', 'letter', 'page', ...FILTERS.map(([ param ]) => param) ];

export const isLetter = (text: string | null): text is string => !!text && /^[#A-Z]$/.test(text);

export const hasViewParams = (params: URLSearchParams) => VIEW_PARAMS.some(param => params.has(param));

const getSort = (params: URLSearchParams) => {
    const sort = params.get('sort')?.split(',') ?? [];
    const known: string[] = Object.values(ItemSortBy);
    return sort.length && sort.every(s => known.includes(s)) ? sort as ItemSortBy[] : undefined;
};

const getFilters = (params: URLSearchParams) => {
    const filters: Record<string, (string | number)[]> = {};
    for (const [ param, key, read ] of FILTERS) {
        const values = params.getAll(param).map(read).filter(v => v !== undefined);
        if (values.length) filters[key] = [ ...new Set(values) ];
    }
    return Object.keys(filters).length ? filters as Filters : undefined;
};

const getPage = (params: URLSearchParams) => {
    const text = params.get('page') ?? '';
    return /^[1-9]\d{0,5}$/.test(text) ? Number(text) : 1;
};

/**
 * The view the address describes. `own` supplies what the address never holds (list or grid, pictures, titles),
 * `defaults` whatever the address leaves out.
 */
export const readViewSettings = (
    params: URLSearchParams,
    own: LibraryViewSettings,
    defaults: LibraryViewSettings,
    pageSize: number
): LibraryViewSettings => {
    const order = params.get('order');
    const letter = params.get('letter');
    return {
        ...own,
        SortBy: getSort(params) ?? defaults.SortBy,
        SortOrder: order === SortOrder.Ascending || order === SortOrder.Descending ? order : defaults.SortOrder,
        Filters: getFilters(params),
        Alphabet: isLetter(letter) ? letter : null,
        StartIndex: (getPage(params) - 1) * pageSize
    };
};

/** The present address with this view in it; everything else in the address stays. */
export const writeViewSettings = (params: URLSearchParams, settings: LibraryViewSettings, pageSize: number) => {
    const result = new URLSearchParams(params);
    for (const param of VIEW_PARAMS) result.delete(param);

    // Always written: an address without them means "my last choice", which may be another one later or elsewhere
    result.set('sort', settings.SortBy.join());
    result.set('order', settings.SortOrder);
    if (settings.Alphabet) result.set('letter', settings.Alphabet);
    for (const [ param, key ] of FILTERS) {
        for (const value of settings.Filters?.[key] ?? []) result.append(param, String(value));
    }
    const page = pageSize > 0 ? Math.floor(settings.StartIndex / pageSize) + 1 : 1;
    if (page > 1) result.set('page', String(page));

    return result;
};

/**
 * What a change of settings does to the history: a change of page alone adds an entry; anything else replaces the
 * present one, and starts at the first page again when what is listed changed.
 */
export const changeViewSettings = (
    params: URLSearchParams,
    before: LibraryViewSettings,
    after: LibraryViewSettings,
    pageSize: number
) => {
    const listed = (settings: LibraryViewSettings) => (
        writeViewSettings(new URLSearchParams(), { ...settings, StartIndex: 0 }, pageSize).toString()
    );
    const same = listed(before) === listed(after);
    const settings = same ? after : { ...after, StartIndex: 0 };
    return {
        params: writeViewSettings(params, settings, pageSize),
        replace: !same || before.StartIndex === after.StartIndex
    };
};
