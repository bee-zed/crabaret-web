import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order';
import { describe, expect, it } from 'vitest';

import { type LibraryViewSettings, ViewMode } from 'types/library';
import { LibraryTab } from 'types/libraryTab';

import { changeViewSettings, hasViewParams, readViewSettings, writeViewSettings } from './address';
import { getDefaultLibraryViewSettings } from './settings';

const defaults = getDefaultLibraryViewSettings(LibraryTab.Movies);
const chosen: LibraryViewSettings = {
    ...defaults,
    SortBy: [ ItemSortBy.PremiereDate, ItemSortBy.SortName ],
    SortOrder: SortOrder.Descending,
    Filters: { Genres: [ 'Drama', 'Science, Fiction' ], Years: [ 1999, 2001 ] },
    Alphabet: '#',
    StartIndex: 200
};
const params = (text: string) => new URLSearchParams(text);

describe('a library view in the address', () => {
    it('comes back as it was written, keeping what else the address holds', () => {
        const written = writeViewSettings(params('topParentId=abc&tab=0'), chosen, 100);
        expect(written.get('topParentId')).toBe('abc');
        expect(written.get('page')).toBe('3');
        expect(readViewSettings(written, defaults, defaults, 100)).toEqual(chosen);
    });

    it('writes the sort order even when it is the default, so that the address stands by itself', () => {
        const written = writeViewSettings(params('tab=0'), defaults, 100);
        expect(written.toString()).toBe('tab=0&sort=SortName&order=Ascending');
        expect(hasViewParams(written)).toBe(true);
        expect(hasViewParams(params('tab=0'))).toBe(false);
        expect(readViewSettings(written, chosen, defaults, 100).SortOrder).toBe(SortOrder.Ascending);
    });

    it('takes what the address leaves out from the defaults, not from what was chosen before', () => {
        const read = readViewSettings(params('page=2'), { ...chosen, ViewMode: ViewMode.ListView }, defaults, 100);
        expect(read).toEqual({ ...defaults, ViewMode: ViewMode.ListView, Alphabet: null, Filters: undefined, StartIndex: 100 });
    });

    it('takes nonsense for the default', () => {
        const nonsense = 'sort=Nothing,SortName&order=Sideways&letter=ab&page=-3&year=soon&year=99&features=Flying&studio=..&audio=12';
        expect(readViewSettings(params(nonsense), defaults, defaults, 100)).toEqual({ ...defaults, Alphabet: null, Filters: undefined });
        for (const page of [ '0', '1.5', 'two', '', '9999999999' ]) {
            expect(readViewSettings(params('page=' + page), defaults, defaults, 100).StartIndex).toBe(0);
        }
    });
});

describe('a change in the library', () => {
    const at = { ...defaults, StartIndex: 100 };

    it('of page adds a history entry', () => {
        const change = changeViewSettings(params('page=2'), at, { ...at, StartIndex: 200 }, 100);
        expect(change.replace).toBe(false);
        expect(change.params.get('page')).toBe('3');
    });

    it('of a filter replaces it and goes back to the first page', () => {
        const change = changeViewSettings(params('page=2'), at, { ...at, Alphabet: 'B' }, 100);
        expect(change.replace).toBe(true);
        expect(change.params.toString()).toBe('sort=SortName&order=Ascending&letter=B');
    });

    it('of list or grid keeps the page', () => {
        const change = changeViewSettings(params('page=2'), at, { ...at, ViewMode: ViewMode.ListView }, 100);
        expect(change.replace).toBe(true);
        expect(change.params.get('page')).toBe('2');
    });
});
