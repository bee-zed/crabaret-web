import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { useMemo } from 'react';

import type { Crumb } from 'apps/modern/components/shell/ShellContext';
import { getEpisodeLabel } from 'apps/modern/utils/media';
import { appRouter } from 'components/router/appRouter';

import { useItemLibrary } from './useDetailsData';

/** Breadcrumbs: the library, the series and season, then the item (house rule R57). */
const useDetailsCrumbs = (item: BaseItemDto) => {
    const { data: library } = useItemLibrary(item);
    return useMemo(() => {
        const crumbs: Crumb[] = [];
        if (library?.Name) {
            crumbs.push({
                label: library.Name,
                to: appRouter.getRouteUrl(library, { context: library.CollectionType }).substring(1)
            });
        }
        if ((item.Type === BaseItemKind.Episode || item.Type === BaseItemKind.Season) && item.SeriesId) {
            crumbs.push({ label: item.SeriesName ?? '', to: `/details?id=${item.SeriesId}&serverId=${item.ServerId}` });
        }
        if (item.Type === BaseItemKind.Episode && item.SeasonId && item.SeasonName) {
            crumbs.push({ label: item.SeasonName, to: `/details?id=${item.SeasonId}&serverId=${item.ServerId}` });
        }
        crumbs.push({ label: item.Type === BaseItemKind.Episode ? [ getEpisodeLabel(item), item.Name ].filter(Boolean).join(' · ') : item.Name ?? '' });
        return crumbs;
    }, [ library, item ]);
};

export default useDetailsCrumbs;
