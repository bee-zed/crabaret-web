import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';

/**
 * The rows of the home screen as a Crabaret server proposes them. The server chooses and words them, so that every
 * app shows the same; here is only what the app has to decide about them.
 */

export interface ServerRow {
    id: string
    kind: string
    title: string
    items: BaseItemDto[]
    /** The query for the list that shows the whole row; null when there is none */
    more: Record<string, string> | null
}

const isObject = (value: unknown): value is Record<string, unknown> => (
    !!value && typeof value === 'object' && !Array.isArray(value)
);

const readMore = (more: unknown) => (
    isObject(more) && Object.keys(more).length && Object.values(more).every(v => typeof v === 'string') ?
        more as Record<string, string> :
        null
);

/** The server's answer. What cannot be read is left out, so an answer of another shape gives no rows. */
export const readRows = (answer: unknown): ServerRow[] => {
    if (!isObject(answer) || !Array.isArray(answer.Rows)) return [];
    return answer.Rows.flatMap((row: unknown) => {
        if (!isObject(row) || typeof row.Id !== 'string' || typeof row.Title !== 'string' || !Array.isArray(row.Items)) return [];
        const items = row.Items.filter((item: unknown) => isObject(item) && typeof item.Id === 'string') as BaseItemDto[];
        if (!items.length) return [];
        return [ { id: row.Id, kind: String(row.Kind), title: row.Title, items, more: readMore(row.More) } ];
    });
};

/** The server's rows that Home draws, `because` being the "Because you watched" rows above them */
export const chooseRows = (rows: ServerRow[], because: { items: BaseItemDto[] }[] = []) => {
    const above = new Set(because.flatMap(row => row.items.map(item => item.Id)));
    return rows.filter(row => (
        // Home has its own row of favourites, higher up
        row.kind !== 'Favourites'
        // A row with nothing new to the screen
        && !row.items.every(item => above.has(item.Id))
    ));
};

/** Nothing yet, the app's own genre rows, or the server's rows */
export type Placed = { state: 'wait' | 'genres' } | { state: 'rows', rows: ServerRow[] };

/**
 * What stands where the server's rows go: nothing yet, the app's own genre rows because the server proposes none,
 * or the server's. `because` are the "Because you watched" rows above them.
 */
export const placeRows = (
    server: { rows: ServerRow[], isAnswered: boolean },
    because: { rows?: { items: BaseItemDto[] }[], isAnswered: boolean }
): Placed => {
    if (!server.isAnswered) return { state: 'wait' };
    if (!server.rows.length) return { state: 'genres' };
    // A row must not be drawn and then turn out to repeat one that arrives after it
    if (!because.isAnswered) return { state: 'wait' };
    return { state: 'rows', rows: chooseRows(server.rows, because.rows) };
};

/** The page that lists a row's query: routes/homerow.tsx */
const MORE_PATH = '/homerow';

/** What the page sets itself, or what an address must not choose: whose list is read, and with what key */
const OWN_PARAMS = [ 'title', 'page', 'userid', 'apikey', 'api_key', 'startindex', 'limit', 'fields', 'imagetypelimit', 'enableimagetypes' ];

/** Where the heading of a row leads: the list that holds the query, so that reload and a copied address show it */
export const getMoreAddress = ({ title, more }: ServerRow) => (
    more ? `${MORE_PATH}?${new URLSearchParams({ ...more, title }).toString()}` : undefined
);

/** The other way round. An address that asks for nothing gives no query. */
export const readMoreAddress = (params: URLSearchParams) => {
    const query: Record<string, string> = {};
    params.forEach((value, key) => {
        if (!OWN_PARAMS.includes(key.toLowerCase())) query[key] = value;
    });
    const page = params.get('page') ?? '';
    return {
        title: params.get('title') ?? '',
        query: Object.keys(query).length ? query : null,
        page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1
    };
};
