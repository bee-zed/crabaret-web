import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { ItemSortBy } from '@jellyfin/sdk/lib/generated-client/models/item-sort-by';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { useQuery } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';

const SPOTLIGHT_SIZE = 6;

/**
 * Films and series to feature at the top of Home: ones with artwork, unwatched first, in a new order on each visit.
 * Only items with a backdrop are chosen, so the spotlight never shows an empty frame.
 */
export const useSpotlightItems = () => {
    const { api, user } = useApi();

    return useQuery({
        queryKey: [ 'ui', 'User', user?.Id, 'Spotlight' ],
        enabled: !!api && !!user?.Id,
        staleTime: 5 * 60 * 1000,
        queryFn: async ({ signal }) => {
            const query = {
                userId: user!.Id!,
                includeItemTypes: [ BaseItemKind.Movie, BaseItemKind.Series ],
                recursive: true,
                sortBy: [ ItemSortBy.Random ],
                imageTypes: [ ImageType.Backdrop ],
                fields: [ ItemFields.Overview, ItemFields.Genres, ItemFields.PrimaryImageAspectRatio ],
                imageTypeLimit: 1,
                enableImageTypes: [ ImageType.Backdrop, ImageType.Logo, ImageType.Primary ],
                limit: SPOTLIGHT_SIZE
            };
            const unplayed = await getLibraryApi(api!).getItems({ ...query, isPlayed: false }, { signal });
            const items = unplayed.data.Items ?? [];
            if (items.length >= 3) return items;
            const any = await getLibraryApi(api!).getItems(query, { signal });
            return any.data.Items ?? [];
        }
    });
};
