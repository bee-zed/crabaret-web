import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import type { UpdateUserItemDataDto } from '@jellyfin/sdk/lib/generated-client/models/update-user-item-data-dto';

/** What marking needs from the server. */
export interface WatchedServer {
    getItem: (item: BaseItemDto) => Promise<BaseItemDto>
    /** Everything under a series, season or folder that has a watched state of its own */
    getChildren: (item: BaseItemDto) => Promise<BaseItemDto[]>
    markPlayed: (id: string) => Promise<unknown>
    markUnplayed: (id: string) => Promise<unknown>
    setUserData: (id: string, data: UpdateUserItemDataDto) => Promise<unknown>
}

const AT_ONCE = 4;

/** Runs a task for each entry, a few at a time, and returns those it failed for. */
export const forEachFew = async <T>(entries: T[], task: (entry: T) => Promise<unknown>) => {
    const failed: T[] = [];
    let at = 0;
    const work = async () => {
        while (at < entries.length) {
            const entry = entries[at++];
            try {
                await task(entry);
            } catch (err) {
                console.error('[watched] failed', err);
                failed.push(entry);
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, entries.length) }, work));
    return failed;
};

const isGroup = (item: BaseItemDto) => (
    item.Type === BaseItemKind.Series || item.Type === BaseItemKind.Season || !!item.IsFolder
);

/** Puts an item's watched state and place back as it was. */
const restore = async (server: WatchedServer, before: BaseItemDto) => {
    const data = before.UserData;
    // Never played: only marking as not watched can take the date away again
    if (!data?.LastPlayedDate) await server.markUnplayed(before.Id!);
    await server.setUserData(before.Id!, {
        Played: !!data?.Played,
        PlaybackPositionTicks: data?.PlaybackPositionTicks ?? 0,
        PlayCount: data?.PlayCount ?? 0,
        LastPlayedDate: data?.LastPlayedDate
    });
};

/**
 * Marks the items as watched or not watched. What was there before is noted first, so that `undo` brings back every
 * episode as it was, and the place where a film was stopped.
 */
export const setWatched = async (server: WatchedServer, items: BaseItemDto[], played: boolean) => {
    const before: BaseItemDto[] = [];
    const failed = await forEachFew(items, async item => {
        const was = isGroup(item) ? await server.getChildren(item) : [ await server.getItem(item) ];
        await (played ? server.markPlayed(item.Id!) : server.markUnplayed(item.Id!));
        before.push(...was);
    });

    return {
        marked: items.filter(item => !failed.includes(item)),
        failed,
        /** Returns how many could not be put back */
        undo: async () => (await forEachFew(before, was => restore(server, was))).length
    };
};
