import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { SortOrder } from '@jellyfin/sdk/lib/generated-client/models/sort-order';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getShowApi } from '@jellyfin/sdk/lib/utils/api/show-api';
import { getUserDataApi } from '@jellyfin/sdk/lib/utils/api/user-data-api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { playbackManager } from 'components/playback/playbackmanager';
import { useApi } from 'hooks/useApi';
import Events from 'utils/events';

import { orderEpisodes, orderSeasons } from './seasons';

const CARD_IMAGES = [ ImageType.Primary, ImageType.Backdrop, ImageType.Thumb ];

export const detailsKey = (userId?: string | null, ...rest: unknown[]) => [ 'ui', 'User', userId, 'Details', ...rest ];

/** What was just watched has another place to go on: ask again once playback reports and is over. */
const useRefreshAfterPlaying = (queryKey: unknown[]) => {
    const queryClient = useQueryClient();
    const key = JSON.stringify(queryKey);
    useEffect(() => {
        const refresh = () => {
            if (!playbackManager.isPlaying()) void queryClient.invalidateQueries({ queryKey: JSON.parse(key), exact: true });
        };
        Events.on(playbackManager, 'reportplayback', refresh);
        return () => Events.off(playbackManager, 'reportplayback', refresh);
    }, [ queryClient, key ]);
};

/** The item with everything the details screen shows (people, streams, chapters, trailers). */
export const useDetailsItem = (itemId?: string | null) => {
    const { api, user } = useApi();
    // Also the audio and subtitles of the film may be others now
    useRefreshAfterPlaying(detailsKey(user?.Id, itemId));

    return useQuery({
        queryKey: detailsKey(user?.Id, itemId),
        enabled: !!api && !!user?.Id && !!itemId,
        staleTime: 0,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getItem({ userId: user!.Id!, itemId: itemId! }, { signal })).data as BaseItemDto
    });
};

export const useSeasons = (series?: BaseItemDto) => {
    const { api, user } = useApi();
    const seriesId = series?.Type === BaseItemKind.Series ? series.Id : series?.SeriesId;
    return useQuery({
        queryKey: detailsKey(user?.Id, seriesId, 'Seasons'),
        enabled: !!api && !!user?.Id && !!seriesId,
        // What was watched elsewhere counts at once, as for the item itself
        staleTime: 0,
        queryFn: async ({ signal }) => (await getShowApi(api!).getSeasons({
            seriesId: seriesId!,
            userId: user!.Id!,
            fields: [ ItemFields.PrimaryImageAspectRatio, ItemFields.Overview ]
        }, { signal })).data.Items ?? [],
        select: orderSeasons
    });
};

/** Every episode of a series, in order: what the season list, the season page and previous and next are made from. */
export const useSeriesEpisodes = (seriesId?: string | null) => {
    const { api, user } = useApi();
    useRefreshAfterPlaying(detailsKey(user?.Id, seriesId, 'Episodes'));
    return useQuery({
        queryKey: detailsKey(user?.Id, seriesId, 'Episodes'),
        enabled: !!api && !!user?.Id && !!seriesId,
        staleTime: 0,
        queryFn: async ({ signal }) => orderEpisodes((await getShowApi(api!).getEpisodes({
            seriesId: seriesId!,
            userId: user!.Id!,
            fields: [ ItemFields.Overview, ItemFields.PrimaryImageAspectRatio, ItemFields.MediaSourceCount ],
            enableImageTypes: CARD_IMAGES,
            imageTypeLimit: 1
        }, { signal })).data.Items ?? [])
    });
};

export const useSimilarItems = (item?: BaseItemDto) => {
    const { api, user } = useApi();
    return useQuery({
        queryKey: detailsKey(user?.Id, item?.Id, 'Similar'),
        enabled: !!api && !!user?.Id && !!item?.Id,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getSimilarItems({
            itemId: item!.Id!,
            userId: user!.Id!,
            limit: 16,
            fields: [ ItemFields.PrimaryImageAspectRatio ]
        }, { signal })).data.Items ?? []
    });
};

export const useSpecialFeatures = (item?: BaseItemDto) => {
    const { api, user } = useApi();
    const hasExtras = !!item?.SpecialFeatureCount;
    return useQuery({
        queryKey: detailsKey(user?.Id, item?.Id, 'Extras'),
        enabled: !!api && !!user?.Id && !!item?.Id && hasExtras,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getSpecialFeatures({
            itemId: item!.Id!,
            userId: user!.Id!
        }, { signal })).data
    });
};

export const useCollectionItems = (item?: BaseItemDto) => {
    const { api, user } = useApi();
    const isFolder = item?.Type === BaseItemKind.BoxSet;
    return useQuery({
        queryKey: detailsKey(user?.Id, item?.Id, 'Children'),
        enabled: !!api && !!user?.Id && !!item?.Id && isFolder,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getItems({
            parentId: item!.Id!,
            userId: user!.Id!,
            sortBy: [ ItemSortBy.ProductionYear, ItemSortBy.SortName ],
            fields: [ ItemFields.PrimaryImageAspectRatio ],
            enableImageTypes: CARD_IMAGES,
            imageTypeLimit: 1
        }, { signal })).data.Items ?? []
    });
};

/** The library the item belongs to, for the breadcrumbs. */
export const useItemLibrary = (item?: BaseItemDto) => {
    const { api, user } = useApi();
    return useQuery({
        queryKey: detailsKey(user?.Id, item?.Id, 'Library'),
        enabled: !!api && !!user?.Id && !!item?.Id,
        staleTime: Infinity,
        queryFn: async ({ signal }) => {
            const ancestors = (await getLibraryApi(api!).getAncestors({ itemId: item!.Id!, userId: user!.Id! }, { signal })).data;
            return ancestors.find(a => a.Type === BaseItemKind.CollectionFolder || a.Type === BaseItemKind.UserView) ?? null;
        }
    });
};

/** Favourite, changed in place and then refreshed everywhere it shows. Watched: see components/marking. */
export const useUserDataToggles = (item?: BaseItemDto) => {
    const { api, user } = useApi();
    const queryClient = useQueryClient();

    const refresh = () => Promise.all([
        queryClient.invalidateQueries({ queryKey: [ 'ui' ] }),
        queryClient.invalidateQueries({ queryKey: [ 'User', user?.Id ] })
    ]);

    const favorite = useMutation({
        mutationFn: async (isFavorite: boolean) => {
            if (!api || !user?.Id || !item?.Id) return;
            const userDataApi = getUserDataApi(api);
            if (isFavorite) await userDataApi.unmarkFavoriteItem({ userId: user.Id, itemId: item.Id });
            else await userDataApi.markFavoriteItem({ userId: user.Id, itemId: item.Id });
        },
        onSettled: refresh
    });

    return { favorite };
};

/** What a person appears in, newest first, for the person screen. */
export const usePersonCredits = (person?: BaseItemDto) => {
    const { api, user } = useApi();
    return useQuery({
        queryKey: detailsKey(user?.Id, person?.Id, 'Credits'),
        enabled: !!api && !!user?.Id && !!person?.Id,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getItems({
            userId: user!.Id!,
            personIds: [ person!.Id! ],
            recursive: true,
            includeItemTypes: [ BaseItemKind.Movie, BaseItemKind.Series, BaseItemKind.Episode, BaseItemKind.MusicVideo ],
            sortBy: [ ItemSortBy.PremiereDate, ItemSortBy.ProductionYear, ItemSortBy.SortName ],
            sortOrder: [ SortOrder.Descending ],
            fields: [ ItemFields.PrimaryImageAspectRatio ],
            enableImageTypes: CARD_IMAGES,
            imageTypeLimit: 1,
            limit: 300
        }, { signal })).data.Items ?? []
    });
};
