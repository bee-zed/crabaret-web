import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { describe, expect, it } from 'vitest';

import { countSeasons, getAdjacent, getNextEpisode, getSeasonEpisodes, getTotalTicks, getWatchedCount, orderEpisodes, orderSeasons } from './seasons';

const ep = (season: number, number: number, data: object = {}): BaseItemDto => ({
    Id: `${season}-${number}`, SeasonId: `s${season}`, ParentIndexNumber: season, IndexNumber: number, RunTimeTicks: 10, UserData: data as BaseItemDto['UserData']
});
const ids = (list: BaseItemDto[]) => list.map(i => i.Id);
const watched = (day: number) => ({ Played: true, LastPlayedDate: `2026-01-0${day}T00:00:00Z` });
const stopped = (day: number) => ({ PlaybackPositionTicks: 5, LastPlayedDate: `2026-01-0${day}T00:00:00Z` });

describe('order of seasons', () => {
    it('is by number, with specials last', () => {
        const seasons = [ 0, 10, 2, 1 ].map(n => ({ Id: String(n), IndexNumber: n }));
        expect(ids(orderSeasons(seasons))).toEqual([ '1', '2', '10', '0' ]);
    });

    it('puts one without a number before the specials', () => {
        expect(ids(orderSeasons([ { Id: 'x' }, { Id: '0', IndexNumber: 0 }, { Id: '3', IndexNumber: 3 } ]))).toEqual([ '3', 'x', '0' ]);
    });
});

describe('previous and next across seasons', () => {
    const all = orderEpisodes([ ep(2, 1), ep(0, 1), ep(1, 2), ep(1, 1) ]);

    it('goes from the last of a season to the first of the next, specials at the end', () => {
        expect(ids(all)).toEqual([ '1-1', '1-2', '2-1', '0-1' ]);
        expect(getAdjacent(all, '1-2').next?.Id).toBe('2-1');
        expect(getAdjacent(all, '2-1').previous?.Id).toBe('1-2');
        expect(getAdjacent(all, '2-1').next?.Id).toBe('0-1');
    });

    it('has nothing beyond the ends, nor for an unknown item', () => {
        expect(getAdjacent(all, '1-1').previous).toBeUndefined();
        expect(getAdjacent(all, '0-1').next).toBeUndefined();
        expect(getAdjacent(all, 'no')).toEqual({ previous: undefined, next: undefined });
    });
});

describe('the next episode', () => {
    it('is the first when nothing was watched', () => {
        expect(getNextEpisode([ ep(0, 1), ep(1, 2), ep(1, 1) ])?.Id).toBe('1-1');
    });

    it('follows the last watched one', () => {
        expect(getNextEpisode([ ep(1, 1), ep(1, 2, watched(1)), ep(1, 3) ])?.Id).toBe('1-3');
    });

    it('is the one stopped in, unless something was finished since', () => {
        expect(getNextEpisode([ ep(1, 1), ep(1, 2, stopped(2)) ])?.Id).toBe('1-2');
        expect(getNextEpisode([ ep(1, 1, stopped(1)), ep(1, 2, watched(2)), ep(1, 3) ])?.Id).toBe('1-3');
    });

    it('starts again when all was watched', () => {
        expect(getNextEpisode([ ep(1, 1, watched(1)), ep(1, 2, watched(2)), ep(0, 1) ])?.Id).toBe('1-1');
    });

    it('counts specials only when there is nothing else', () => {
        expect(getNextEpisode([ ep(0, 1, watched(1)), ep(0, 2) ])?.Id).toBe('0-2');
        expect(getNextEpisode([])).toBeUndefined();
    });
});

describe('a season\'s figures', () => {
    const all = [ ep(1, 2, watched(1)), ep(1, 1), ep(2, 1) ];

    it('lists its own episodes in order, with watched and total length', () => {
        const season = getSeasonEpisodes(all, 's1');
        expect(ids(season)).toEqual([ '1-1', '1-2' ]);
        expect(getWatchedCount(season)).toBe(1);
        expect(getTotalTicks(season)).toBe(20);
    });
});

describe('the number of seasons', () => {
    it('leaves out specials', () => {
        expect(countSeasons([ { IndexNumber: 1 }, { IndexNumber: 2 }, { IndexNumber: 0 } ])).toBe(2);
    });
});
