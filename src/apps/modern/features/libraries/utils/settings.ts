
import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order';

import { type ParentId, ViewMode, type LibraryViewSettings } from 'types/library';
import { LibraryTab } from 'types/libraryTab';

/** The kinds of library whose Folders tab puts folders before the videos beside them */
const FOLDERS_FIRST: CollectionType[] = [ CollectionType.Homevideos, CollectionType.Musicvideos ];

export const getDefaultSortBy = (viewType: LibraryTab, collectionType?: CollectionType): ItemSortBy[] => {
    if (viewType === LibraryTab.Folders && collectionType && FOLDERS_FIRST.includes(collectionType)) {
        return [ItemSortBy.IsFolder, ItemSortBy.SortName];
    }

    if (viewType === LibraryTab.Episodes) {
        return [ItemSortBy.SeriesSortName];
    }

    return [ItemSortBy.SortName];
};

export const getDefaultLibraryViewSettings = (
    viewType: LibraryTab,
    collectionType?: CollectionType
): LibraryViewSettings => {
    return {
        ShowTitle: true,
        ShowYear: true,
        ViewMode: viewType === LibraryTab.Songs ? ViewMode.ListView : ViewMode.GridView,
        ImageType: viewType === LibraryTab.Studios ? ImageType.Thumb : ImageType.Primary,
        CardLayout: false,
        SortBy: getDefaultSortBy(viewType, collectionType),
        SortOrder: SortOrder.Ascending,
        StartIndex: 0
    };
};

export const getSettingsKey = (viewType: LibraryTab, parentId: ParentId) => {
    return `${viewType} - ${parentId}`;
};
