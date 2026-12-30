import { CollectionType } from '@jellyfin/sdk/lib/generated-client/models/collection-type';

import type { CardShape } from 'apps/modern/components/media/MediaCard';

/**
 * The cards of a library's row of new titles. Home and music videos have wide pictures; a mixed library, which has no
 * collection type, holds films and series and keeps their posters.
 */
export const getLatestShape = (collectionType?: string | null): CardShape => {
    switch (collectionType) {
        case CollectionType.Music:
            return 'square';
        case CollectionType.Homevideos:
        case CollectionType.Musicvideos:
            return 'landscape';
        default:
            return 'poster';
    }
};
