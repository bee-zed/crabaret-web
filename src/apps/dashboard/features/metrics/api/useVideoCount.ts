import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { useQuery } from '@tanstack/react-query';

import { useApi } from 'hooks/useApi';

/** How many home videos there are. The item counts have no number for them, so the list is asked for its length. */
export const useVideoCount = (isEnabled: boolean) => {
    const { api, user } = useApi();

    return useQuery({
        queryKey: [ 'ItemCounts', 'Videos', user?.Id ],
        enabled: isEnabled && !!api && !!user?.Id,
        refetchOnWindowFocus: false,
        queryFn: async ({ signal }) => (await getLibraryApi(api!).getItems({
            userId: user!.Id!,
            includeItemTypes: [ BaseItemKind.Video ],
            recursive: true,
            // One item, not none: a limit of 0 means no limit
            limit: 1
        }, { signal })).data.TotalRecordCount ?? 0
    });
};
