import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { describe, expect, it } from 'vitest';

import { LibraryTab } from 'types/libraryTab';

import { readViewSettings } from './address';
import { getDefaultLibraryViewSettings, getDefaultSortBy } from './settings';

const byName = [ ItemSortBy.SortName ];
const foldersFirst = [ ItemSortBy.IsFolder, ItemSortBy.SortName ];

describe('the default order of a library tab', () => {
    it('puts folders first on the Folders tab of home video and music video libraries', () => {
        expect(getDefaultSortBy(LibraryTab.Folders, CollectionType.Homevideos)).toEqual(foldersFirst);
        expect(getDefaultSortBy(LibraryTab.Folders, CollectionType.Musicvideos)).toEqual(foldersFirst);
        expect(getDefaultLibraryViewSettings(LibraryTab.Folders, CollectionType.Homevideos).SortBy).toEqual(foldersFirst);
    });

    it('stays by name on the Folders tab of mixed and book libraries', () => {
        expect(getDefaultSortBy(LibraryTab.Folders, CollectionType.Unknown)).toEqual(byName);
        expect(getDefaultSortBy(LibraryTab.Folders, CollectionType.Books)).toEqual(byName);
        expect(getDefaultSortBy(LibraryTab.Folders)).toEqual(byName);
    });

    it('is not changed on tabs without folders', () => {
        expect(getDefaultSortBy(LibraryTab.Videos, CollectionType.Homevideos)).toEqual(byName);
        expect(getDefaultSortBy(LibraryTab.MusicVideos, CollectionType.Musicvideos)).toEqual(byName);
        expect(getDefaultSortBy(LibraryTab.Movies, CollectionType.Movies)).toEqual(byName);
        expect(getDefaultSortBy(LibraryTab.Episodes, CollectionType.Tvshows)).toEqual([ ItemSortBy.SeriesSortName ]);
    });

    it('gives way to the order that is chosen or in the address', () => {
        const defaults = getDefaultLibraryViewSettings(LibraryTab.Folders, CollectionType.Homevideos);
        const chosen = { ...defaults, SortBy: byName };
        const read = (query: string) => readViewSettings(new URLSearchParams(query), chosen, defaults, 100).SortBy;

        expect(read('sort=SortName')).toEqual(byName);
        expect(read('sort=IsFolder,SortName')).toEqual(foldersFirst);
    });
});
