import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto';
import { BaseItemKind } from '@jellyfin/sdk/lib/generated-client/models/base-item-kind';
import { getLibraryApi } from '@jellyfin/sdk/lib/utils/api/library-api';
import { getShowApi } from '@jellyfin/sdk/lib/utils/api/show-api';
import { getUserDataApi } from '@jellyfin/sdk/lib/utils/api/user-data-api';

import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { queryClient } from 'utils/query/queryClient';

import { showNote } from './notes';
import { setWatched, type WatchedServer } from './watched';

const getClient = (serverId?: string | null) => (
    serverId ? ServerConnections.getApiClient(serverId) : ServerConnections.currentApiClient()
);

const getServer = (serverId?: string | null): WatchedServer => {
    const apiClient = getClient(serverId);
    const api = ServerConnections.getApi(apiClient!.serverId());
    const userId = apiClient!.getCurrentUserId();
    const userData = getUserDataApi(api!);

    return {
        getItem: async item => (await getLibraryApi(api!).getItem({ userId, itemId: item.Id! })).data,
        getChildren: async item => {
            if (item.Type === BaseItemKind.Series) {
                return (await getShowApi(api!).getEpisodes({ userId, seriesId: item.Id! })).data.Items ?? [];
            }
            if (item.Type === BaseItemKind.Season) {
                const seriesId = item.SeriesId ?? (await getLibraryApi(api!).getItem({ userId, itemId: item.Id! })).data.SeriesId!;
                return (await getShowApi(api!).getEpisodes({ userId, seriesId, seasonId: item.Id! })).data.Items ?? [];
            }
            return (await getLibraryApi(api!).getItems({ userId, parentId: item.Id!, recursive: true })).data.Items?.filter(i => !i.IsFolder) ?? [];
        },
        markPlayed: id => userData.markPlayedItem({ userId, itemId: id }),
        markUnplayed: id => userData.markUnplayedItem({ userId, itemId: id }),
        setUserData: (id, data) => userData.updateItemUserData({ userId, itemId: id, updateUserItemDataDto: data })
    };
};

/** Everything that shows a watched state asks again */
const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: [ 'ui' ] }),
    queryClient.invalidateQueries({ queryKey: [ 'User' ] })
]);

const getText = (marked: number, failed: number, played: boolean) => {
    const done = played ? 'ValueMarkedWatched' : 'ValueMarkedNotWatched';
    return [
        marked ? globalize.translate(done, marked) : undefined,
        failed ? globalize.translate('ValueNotMarked', failed) : undefined
    ].filter(Boolean).join('. ');
};

/**
 * The one way of marking as watched: from the button, a menu and a selection alike. Afterwards a note offers Undo.
 * Returns the items that could not be marked.
 */
export const markWatched = async (items: BaseItemDto[], played: boolean) => {
    if (!items.length) return [];
    const done = await setWatched(getServer(items[0].ServerId), items, played);
    await refresh();

    showNote(getText(done.marked.length, done.failed.length, played), done.marked.length ? () => {
        done.undo()
            .then(async notRestored => {
                await refresh();
                if (notRestored) showNote(globalize.translate('ValueNotRestored', notRestored));
            })
            .catch(err => console.error('[watched] undo failed', err));
    } : undefined);

    return done.failed;
};
