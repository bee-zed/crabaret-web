import { describe, expect, it } from 'vitest';

import en from 'strings/en-us.json';

import type { CachedGroup, CacheReport } from '../useServerSettings';
import { type CacheText, formatSize, getCacheView } from './cacheView';

const GB = 1024 ** 3;

const GROUP: CachedGroup = {
    Id: 'a',
    Kind: 'transcode',
    Owner: 'film',
    Name: 'Big Buck Bunny',
    Width: 1280,
    Height: 720,
    BitRate: 2_500_000,
    HasSound: true,
    Bytes: GB / 2,
    Pieces: 8,
    LastUsed: 1_800_000_000,
    Pinned: false,
    Open: false
};

function report(groups: Partial<CachedGroup>[], limit = 5 * GB): CacheReport {
    const all = groups.map(group => ({ ...GROUP, ...group }));
    const bytes = all.reduce((sum, group) => sum + group.Bytes, 0);

    return {
        Limits: { TotalBytes: limit, Days: 30, SpareBytes: 2 * GB },
        Bytes: bytes,
        FreeBytes: 12.5 * GB,
        Kinds: [ { Kind: 'transcode', Bytes: bytes, LimitBytes: limit } ],
        Groups: all,
        FilledBy: 'phone'
    };
}

const words = ({ key, values }: CacheText) => (
    (en as Record<string, string>)[key].replace(/\{(\d)\}/g, (_, n) => String(values[n]))
);

/** The list as it reads, one line a film */
const list = (groups: Partial<CachedGroup>[]) => getCacheView(report(groups), true).films.map(film => [
    film.name ?? '-',
    film.quality ? words(film.quality) : '-',
    film.size,
    film.watched ?? 'now',
    ...(film.isKept ? [ 'kept' ] : [])
].join(' | '));

describe('getCacheView', () => {
    it('says that nothing is cached', () => {
        const view = getCacheView(report([]), true);

        expect(words(view.usage)).toBe('0 MB of 5 GB used, 0 films.');
        expect(words(view.free)).toBe('12.5 GB free on the storage.');
        expect(view.films).toEqual([]);
        expect(view.percent).toBe(0);
        expect(view.canEmpty).toBe(false);
    });

    it('lists films with their quality, size and last watching', () => {
        const groups = [ {}, { Id: 'b', Owner: 'other', Name: 'Sintel', Width: 854, Height: 480, BitRate: 1_000_000, HasSound: false, Bytes: 3 * 1024 ** 2 } ];

        expect(list(groups)).toEqual([
            'Big Buck Bunny | 1280x720, 2.5 Mbit/s | 512 MB | 1800000000000',
            'Sintel | 854x480, 1 Mbit/s, no sound | 3 MB | 1800000000000'
        ]);
        const view = getCacheView(report(groups), true);
        expect(words(view.usage)).toBe('515 MB of 5 GB used, 2 films.');
        expect(view.canEmpty).toBe(true);
    });

    it('counts one film in two qualities once', () => {
        const view = getCacheView(report([ {}, { Id: 'b', BitRate: 1_000_000 } ]), true);

        expect(words(view.usage)).toBe('1 GB of 5 GB used, 1 film.');
        expect(view.films).toHaveLength(2);
    });

    it('says that a film is being watched, and that one is kept', () => {
        expect(list([ { Open: true }, { Id: 'b', Pinned: true } ])).toEqual([
            'Big Buck Bunny | 1280x720, 2.5 Mbit/s | 512 MB | now',
            'Big Buck Bunny | 1280x720, 2.5 Mbit/s | 512 MB | 1800000000000 | kept'
        ]);
    });

    it('leaves the name out for a film that is gone, and a quality the server cannot tell', () => {
        expect(list([ { Name: null, Width: null } ])).toEqual([ '- | - | 512 MB | 1800000000000' ]);
    });

    it('does not list a watched film of which nothing is stored', () => {
        const view = getCacheView(report([ { Open: true, Pieces: 0, Bytes: 0 } ]), true);

        expect(view.films).toEqual([]);
        expect(view.canEmpty).toBe(false);
    });

    it('says that the cache is turned off', () => {
        const empty = getCacheView(report([], 0), true);
        expect(words(empty.usage)).toBe('The cache is turned off.');
        expect(empty.percent).toBeNull();

        // A kept film stays also then
        expect(words(getCacheView(report([ { Pinned: true } ], 0), true).usage))
            .toBe('The cache is turned off. 512 MB is still used.');
    });

    it('goes by the limit of converted films where that is lower', () => {
        const lower = report([]);
        lower.Kinds[0].LimitBytes = 3 * GB;

        expect(words(getCacheView(lower, true).usage)).toBe('0 MB of 3 GB used, 0 films.');
    });

    it('says what fills it on this server', () => {
        const nothing: CacheReport = { ...report([]), FilledBy: null };

        expect(getCacheView(report([]), true).filler).toBe('CacheFilledPhone');
        expect(getCacheView(report([]), false).filler).toBe('CacheFilledPhoneOff');
        const ffmpeg: CacheReport = { ...report([]), FilledBy: 'ffmpeg' };
        expect(getCacheView(ffmpeg, true).filler).toBe('CacheFilledFfmpeg');
        expect(getCacheView(ffmpeg, false).filler).toBe('CacheFilledFfmpegOff');
        expect(getCacheView(nothing, true).filler).toBe('CacheFilledNothing');
    });
});

describe('formatSize', () => {
    it('counts 1024 MB to a GB, as the limits do', () => {
        expect(formatSize(0)).toBe('0 MB');
        expect(formatSize(700)).toBe('1 MB');
        expect(formatSize(5 * GB)).toBe('5 GB');
        expect(formatSize(1.25 * GB)).toBe('1.3 GB');
    });
});
