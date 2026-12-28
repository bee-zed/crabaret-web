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
