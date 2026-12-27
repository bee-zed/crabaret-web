import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { ItemFilter } from '@jellyfin/sdk/lib/generated-client/models/item-filter';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getPersonApi } from '@jellyfin/sdk/lib/utils/api/person-api';
import { useQueries } from '@tanstack/react-query';
import React, { type FC } from 'react';

import MediaRow from 'apps/modern/components/media/MediaRow';
import type { CardShape } from 'apps/modern/components/media/MediaCard';
import { useApi } from 'hooks/useApi';
import globalize from 'lib/globalize';

interface FavoriteGroup {
    title: string
    types: BaseItemKind[]
    shape: CardShape
    people?: boolean
}

const GROUPS: FavoriteGroup[] = [
    { title: 'Movies', types: [ BaseItemKind.Movie ], shape: 'poster' },
    { title: 'Shows', types: [ BaseItemKind.Series ], shape: 'poster' },
    { title: 'Episodes', types: [ BaseItemKind.Episode ], shape: 'landscape' },
    { title: 'Videos', types: [ BaseItemKind.Video, BaseItemKind.MusicVideo ], shape: 'landscape' },
    { title: 'Collections', types: [ BaseItemKind.BoxSet ], shape: 'poster' },
    { title: 'Playlists', types: [ BaseItemKind.Playlist ], shape: 'square' },
    { title: 'People', types: [ BaseItemKind.Person ], shape: 'person', people: true },
    { title: 'Artists', types: [ BaseItemKind.MusicArtist ], shape: 'square' },
    { title: 'Albums', types: [ BaseItemKind.MusicAlbum ], shape: 'square' },
    { title: 'Songs', types: [ BaseItemKind.Audio ], shape: 'square' },
    { title: 'Books', types: [ BaseItemKind.Book ], shape: 'poster' }
];

/** Everything the person marked as a favourite, one row per kind; kinds with none are left out. */
const FavoritesView: FC = () => {
    const { api, user } = useApi();

    const results = useQueries({
        queries: GROUPS.map(group => ({
            queryKey: [ 'ui', 'User', user?.Id, 'Favorites', group.title ],
            enabled: !!api && !!user?.Id,
            queryFn: async ({ signal }: { signal: AbortSignal }) => {
                if (group.people) {
                    const res = await getPersonApi(api!).getPersons({
                        userId: user!.Id!, isFavorite: true, limit: 30, enableImageTypes: [ ImageType.Primary ]
                    }, { signal });
                    return res.data.Items ?? [];
                }
                const res = await getLibraryApi(api!).getItems({
                    userId: user!.Id!,
                    includeItemTypes: group.types,
                    filters: [ ItemFilter.IsFavorite ],
                    recursive: true,
                    sortBy: [ ItemSortBy.SortName ],
                    limit: 30,
                    fields: [ ItemFields.PrimaryImageAspectRatio ],
                    imageTypeLimit: 1,
                    enableImageTypes: [ ImageType.Primary, ImageType.Thumb, ImageType.Backdrop ]
                }, { signal });
                return res.data.Items ?? [];
            }
        }))
    });

    const isPending = results.some(r => r.isPending);
    const isEmpty = !isPending && results.every(r => !r.data?.length);

    return (
        <div className='uiPage uiFavorites'>
            <h1 className='uiPage-title uiPage-body'>{globalize.translate('Favorites')}</h1>
            {isEmpty && <p className='uiEmpty'>{globalize.translate('MessageNoFavoritesAvailable')}</p>}
            {GROUPS.map((group, i) => (
                <MediaRow
                    key={group.title}
                    title={globalize.translate(group.title)}
                    items={results[i].data}
                    isLoading={results[i].isPending && i < 2}
                    shape={group.shape}
                />
            ))}
        </div>
    );
};

export default FavoritesView;
