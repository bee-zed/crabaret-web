import { ImageType } from '@jellyfin/sdk/lib/generated-client/models/image-type';
import { ItemFields } from '@jellyfin/sdk/lib/generated-client/models/item-fields';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { useApi } from 'hooks/useApi';

import { readRows } from './serverRows';

/**
 * The rows the server proposes for Home. A server without them (Jellyfin, or an older Crabaret) gives none.
 * `isAnswered` stays false only until the first answer or failure, so that nothing is drawn in place of these rows
 * and then taken away.
 */
export const useServerRows = () => {
    const { api, user } = useApi();

    const { data, errorUpdateCount } = useQuery({
        // Under 'Items': asked again when something is watched or marked
        queryKey: [ 'User', user?.Id, 'Items', 'HomeServerRows' ],
        enabled: !!api && !!user?.Id,
        staleTime: 5 * 60 * 1000,
        // The next visit asks again; meanwhile Home shows its own genre rows
        retry: false,
        queryFn: async ({ signal }) => {
            try {
                const response = await api!.axiosInstance.get<unknown>(api!.getUri('/Crabaret/Home/Rows'), {
                    params: {
                        userId: user!.Id,
                        fields: ItemFields.PrimaryImageAspectRatio,
                        imageTypeLimit: 1,
                        enableImageTypes: [ ImageType.Primary, ImageType.Backdrop, ImageType.Thumb ].join()
                    },
                    headers: { Authorization: api!.authorizationHeader },
                    signal
                });
                return readRows(response.data);
            } catch (e) {
                // Thrown otherwise: rows that are there stay when asking again fails
                if (isAxiosError(e) && e.response?.status === 404) return [];
                throw e;
            }
        }
    });

    return {
        rows: data ?? [],
        // Not `isError`: a failed query without data is "pending" again each time it is retried
        isAnswered: data !== undefined || errorUpdateCount > 0
    };
};
