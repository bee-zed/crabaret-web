import { LogLevel } from '@jellyfin/sdk/lib/generated-client/models/log-level';
import type { MRT_ColumnFiltersState, MRT_SortingState } from 'material-react-table';

/** The activity table's sorting, column filters and page as they stand in the address; nonsense is left out. */
export interface ActivityAddress {
    sorting: MRT_SortingState
    filters: MRT_ColumnFiltersState
    pageIndex: number
}

export const DEFAULT_SORTING: MRT_SortingState = [ { id: 'Date', desc: true } ];

const SORTABLE = [ 'Date', 'Severity', 'User', 'Name', 'Overview', 'Type' ];
/** Columns filtered by one value, with the parameter each has */
const FILTERS: [ column: string, param: string ][] = [
    [ 'Severity', 'level' ],
    [ 'User', 'user' ],
    [ 'Name', 'name' ],
    [ 'Overview', 'overview' ],
    [ 'Type', 'type' ]
];

const getSorting = (text: string | null) => {
    if (text === 'none') return [];
    const sorting = (text?.split(',') ?? []).map(part => {
        const [ id, order ] = part.split('.');
        return SORTABLE.includes(id) && (order === 'asc' || order === 'desc') ? { id, desc: order === 'desc' } : undefined;
    });
    const isGood = sorting.length && sorting.every(Boolean) && new Set(sorting.map(s => s!.id)).size === sorting.length;
    return isGood ? sorting as MRT_SortingState : DEFAULT_SORTING;
};

const getDate = (text: string | null) => {
    const date = text ? new Date(text) : undefined;
    return date && !Number.isNaN(date.getTime()) ? date : undefined;
};

export const readActivityAddress = (params: URLSearchParams): ActivityAddress => {
    const filters: MRT_ColumnFiltersState = [];
    for (const [ id, param ] of FILTERS) {
        const value = params.get(param)?.slice(0, 200);
        const isKnown = id !== 'Severity' || (Object.values(LogLevel) as string[]).includes(value ?? '');
        if (value && isKnown) filters.push({ id, value });
    }
    const from = getDate(params.get('from'));
    const to = getDate(params.get('to'));
    if (from || to) filters.push({ id: 'Date', value: [ from, to ] });

    const page = params.get('page') ?? '';
    return {
        sorting: getSorting(params.get('sort')),
        filters,
        pageIndex: /^[1-9]\d{0,5}$/.test(page) ? Number(page) - 1 : 0
    };
};

export const writeActivityAddress = (params: URLSearchParams, { sorting, filters, pageIndex }: ActivityAddress) => {
    const result = new URLSearchParams(params);
    for (const param of [ 'sort', 'from', 'to', 'page', ...FILTERS.map(([ , name ]) => name) ]) result.delete(param);

    const sort = sorting.map(s => `${s.id}.${s.desc ? 'desc' : 'asc'}`).join() || 'none';
    if (sort !== 'Date.desc') result.set('sort', sort);

    for (const [ id, param ] of FILTERS) {
        const value = filters.find(f => f.id === id)?.value;
        if (typeof value === 'string' && value) result.set(param, value);
    }
    const range = filters.find(f => f.id === 'Date')?.value as (Date | string | undefined)[] | undefined;
    [ 'from', 'to' ].forEach((param, i) => {
        const end = range?.[i];
        const date = getDate(end instanceof Date ? end.toJSON() : end ?? null);
        if (date) result.set(param, date.toISOString());
    });
    if (pageIndex > 0) result.set('page', String(pageIndex + 1));

    return result;
};
