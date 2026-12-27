import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { describe, expect, it, vi } from 'vitest';

import { setWatched, type WatchedServer } from './watched';

type Data = { Played?: boolean, PlaybackPositionTicks?: number, PlayCount?: number, LastPlayedDate?: string };

/** A server that keeps watched states the way the real one does */
const fake = (initial: Record<string, Data>, groups: Record<string, string[]> = {}, broken: string[] = []) => {
    const data = JSON.parse(JSON.stringify(initial)) as Record<string, Data>;
    const under = (id: string) => groups[id] ?? [ id ];
    const check = (id: string) => {
        if (broken.includes(id)) throw new Error('no');
    };
    const item = (id: string): BaseItemDto => ({ Id: id, UserData: { ...data[id] } as BaseItemDto['UserData'] });
    const server: WatchedServer = {
        getItem: async i => item(i.Id!),
        getChildren: async i => under(i.Id!).map(item),
        markPlayed: async id => {
            check(id);
            for (const i of under(id)) data[i] = { Played: true, PlaybackPositionTicks: 0, PlayCount: data[i].PlayCount || 1, LastPlayedDate: 'now' };
        },
        markUnplayed: async id => {
            check(id);
            for (const i of under(id)) data[i] = { Played: false, PlaybackPositionTicks: 0, PlayCount: 0 };
        },
        setUserData: async (id, d) => {
            data[id] = { ...data[id], ...JSON.parse(JSON.stringify(d)) };
        }
    };
    return { server, data };
};

const film = (id: string): BaseItemDto => ({ Id: id, Type: BaseItemKind.Movie });
const nothing = { Played: false, PlaybackPositionTicks: 0, PlayCount: 0 };

describe('marking as watched, and undo', () => {
    it('brings back the place where a film was stopped', async () => {
        const start = { a: { Played: false, PlaybackPositionTicks: 500, PlayCount: 1, LastPlayedDate: 'then' } };
        const { server, data } = fake(start);
        const done = await setWatched(server, [ film('a') ], true);
        expect(data.a.PlaybackPositionTicks).toBe(0);
        expect(await done.undo()).toBe(0);
        expect(data).toEqual(start);
    });

    it('brings back each episode of a mixed season, not the season as a whole', async () => {
        const start = {
            e1: { Played: true, PlaybackPositionTicks: 0, PlayCount: 2, LastPlayedDate: 'then' },
            e2: nothing,
            e3: { ...nothing, PlaybackPositionTicks: 9, LastPlayedDate: 'later' }
        };
        const { server, data } = fake(start, { s: [ 'e1', 'e2', 'e3' ] });
        const done = await setWatched(server, [ { Id: 's', Type: BaseItemKind.Season } ], true);
        expect(Object.values(data).every(d => d.Played)).toBe(true);
        await done.undo();
        expect(data).toEqual(start);
    });

    it('counts what could not be marked, and undoes only what was', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { server, data } = fake({ a: nothing, b: nothing }, {}, [ 'b' ]);
        const done = await setWatched(server, [ film('a'), film('b') ], true);
        expect(done.marked.map(i => i.Id)).toEqual([ 'a' ]);
        expect(done.failed.map(i => i.Id)).toEqual([ 'b' ]);
        await done.undo();
        expect(data).toEqual({ a: nothing, b: nothing });
    });
});
